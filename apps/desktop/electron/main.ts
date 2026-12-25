import { app, BrowserWindow, dialog, ipcMain, Menu } from 'electron';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

interface NativeStudioInstance {
  resetBlank(name: string): string;
  resetStarter(): string;
  openFile(filePath: string): string;
  saveFile(filePath: string | null): string;
  writeRecovery(recoveryPath: string): boolean;
  getStateJson(): string;
  dispatchJson(commandJson: string): string;
  pushCheckpoint(): boolean;
  undo(): string | null;
  redo(): string | null;
  renderSceneJson(x: number, y: number, width: number, height: number, zoom: number): string;
  hitTest(wx: number, wy: number): string | null;
  hitTestBox(x: number, y: number, width: number, height: number): string[];
  computeSnapJson(nodeId: string, x: number, y: number): string;
  inspectNodeJson(nodeId: string): string | null;
  exportSvg(pageId: string | null): string;
  exportTokensJson(): string;
  validatePluginManifestJson(raw: string): string;
}

const require = createRequire(__filename);

function loadNativeStudio(): NativeStudioInstance {
  const candidates = [
    path.resolve(__dirname, '..', 'native', 'minfigma.node'),
    path.resolve(process.resourcesPath || '', 'native', 'minfigma.node'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const mod = require(candidate) as { NativeStudio: new () => NativeStudioInstance };
      return new mod.NativeStudio();
    }
  }
  throw new Error(`Native addon minfigma.node not found in: ${candidates.join(', ')}`);
}

const studio = loadNativeStudio();
let mainWindow: BrowserWindow | null = null;
let autosaveTimer: NodeJS.Timeout | null = null;

function parseOpenArg(argv: string[]): string | null {
  for (const arg of argv) {
    if (arg.startsWith('--open=')) {
      return arg.slice('--open='.length);
    }
    if (arg.endsWith('.minfigma') && fs.existsSync(arg)) {
      return arg;
    }
  }
  return null;
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#080705',
    title: 'MIN-FIGMA',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function sendMenuAction(action: string): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('studio:menuAction', action);
  }
}

function buildMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [
        { label: 'New Blank Project', accelerator: 'CmdOrCtrl+N', click: () => sendMenuAction('new-blank') },
        { label: 'New Starter Showcase', click: () => sendMenuAction('new-starter') },
        { type: 'separator' },
        { label: 'Open...', accelerator: 'CmdOrCtrl+O', click: () => sendMenuAction('open') },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => sendMenuAction('save') },
        { label: 'Save As...', accelerator: 'CmdOrCtrl+Shift+S', click: () => sendMenuAction('save-as') },
        { type: 'separator' },
        { label: 'Export SVG...', click: () => sendMenuAction('export-svg') },
        { label: 'Export Design Tokens (JSON)...', click: () => sendMenuAction('export-tokens') },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', click: () => sendMenuAction('undo') },
        { label: 'Redo', accelerator: 'CmdOrCtrl+Shift+Z', click: () => sendMenuAction('redo') },
        { type: 'separator' },
        { label: 'Duplicate', accelerator: 'CmdOrCtrl+D', click: () => sendMenuAction('duplicate') },
        { label: 'Group Selection', accelerator: 'CmdOrCtrl+G', click: () => sendMenuAction('group') },
        { label: 'Ungroup', accelerator: 'CmdOrCtrl+Shift+G', click: () => sendMenuAction('ungroup') },
        { label: 'Delete Selected', accelerator: 'Delete', click: () => sendMenuAction('delete') },
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: () => sendMenuAction('zoom-in') },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => sendMenuAction('zoom-out') },
        { label: 'Zoom to 100%', accelerator: 'CmdOrCtrl+0', click: () => sendMenuAction('zoom-100') },
        { type: 'separator' },
        { label: 'Toggle Theme (Dark/Light)', click: () => sendMenuAction('toggle-theme') },
        { label: 'Play Prototype', accelerator: 'CmdOrCtrl+Enter', click: () => sendMenuAction('play-prototype') },
        { type: 'separator' },
        { role: 'toggleDevTools' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerIpc(): void {
  ipcMain.handle('studio:getState', () => JSON.parse(studio.getStateJson()));

  ipcMain.handle('studio:newBlank', (_e, name: string) =>
    JSON.parse(studio.resetBlank(name || 'Untitled Project')),
  );

  ipcMain.handle('studio:newStarter', () => JSON.parse(studio.resetStarter()));

  ipcMain.handle('studio:dispatch', (_e, command: unknown) =>
    JSON.parse(studio.dispatchJson(JSON.stringify(command))),
  );

  ipcMain.handle('studio:pushCheckpoint', () => studio.pushCheckpoint());

  ipcMain.handle('studio:undo', () => {
    const res = studio.undo();
    return res ? JSON.parse(res) : null;
  });

  ipcMain.handle('studio:redo', () => {
    const res = studio.redo();
    return res ? JSON.parse(res) : null;
  });

  ipcMain.handle(
    'studio:renderScene',
    (_e, x: number, y: number, width: number, height: number, zoom: number) =>
      JSON.parse(studio.renderSceneJson(x, y, width, height, zoom)),
  );

  ipcMain.handle('studio:hitTest', (_e, wx: number, wy: number) => studio.hitTest(wx, wy));

  ipcMain.handle('studio:hitTestBox', (_e, x: number, y: number, w: number, h: number) =>
    studio.hitTestBox(x, y, w, h),
  );

  ipcMain.handle('studio:computeSnap', (_e, nodeId: string, x: number, y: number) =>
    JSON.parse(studio.computeSnapJson(nodeId, x, y)),
  );

  ipcMain.handle('studio:inspectNode', (_e, nodeId: string) => {
    const res = studio.inspectNodeJson(nodeId);
    return res ? JSON.parse(res) : null;
  });

  ipcMain.handle('studio:exportSvg', (_e, pageId: string | null) => studio.exportSvg(pageId));
  ipcMain.handle('studio:exportTokens', () => studio.exportTokensJson());

  ipcMain.handle('studio:openDialog', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Open MIN-FIGMA Project',
      filters: [{ name: 'MIN-FIGMA Document', extensions: ['minfigma', 'json'] }],
      properties: ['openFile'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return JSON.parse(studio.openFile(res.filePaths[0]));
  });

  ipcMain.handle('studio:save', async (_e, forceSaveAs: boolean) => {
    const state = JSON.parse(studio.getStateJson()) as { filePath: string | null };
    let target = forceSaveAs ? null : state.filePath;
    if (!target) {
      const res = await dialog.showSaveDialog({
        title: 'Save MIN-FIGMA Project',
        defaultPath: 'project.minfigma',
        filters: [{ name: 'MIN-FIGMA Document', extensions: ['minfigma'] }],
      });
      if (res.canceled || !res.filePath) return null;
      target = res.filePath;
    }
    return JSON.parse(studio.saveFile(target));
  });

  ipcMain.handle('studio:exportSvgDialog', async () => {
    const res = await dialog.showSaveDialog({
      title: 'Export SVG',
      defaultPath: 'design.svg',
      filters: [{ name: 'SVG Vector Image', extensions: ['svg'] }],
    });
    if (res.canceled || !res.filePath) return null;
    const svg = studio.exportSvg(null);
    fs.writeFileSync(res.filePath, svg, 'utf8');
    return res.filePath;
  });

  ipcMain.handle('studio:exportTokensDialog', async () => {
    const res = await dialog.showSaveDialog({
      title: 'Export Design Tokens',
      defaultPath: 'tokens.json',
      filters: [{ name: 'JSON Tokens', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) return null;
    const tokens = studio.exportTokensJson();
    fs.writeFileSync(res.filePath, tokens, 'utf8');
    return res.filePath;
  });

  ipcMain.handle('studio:validatePluginManifest', (_e, raw: string) =>
    JSON.parse(studio.validatePluginManifestJson(raw)),
  );

  ipcMain.handle('studio:metrics', () => {
    const mem = process.memoryUsage();
    return {
      rssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
      heapUsedMb: Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10,
    };
  });
}

void app.whenReady().then(() => {
  const initialFile = parseOpenArg(process.argv);
  if (initialFile) {
    try {
      studio.openFile(initialFile);
    } catch (err) {
      console.error('Failed to open initial file:', err);
    }
  }

  registerIpc();
  buildMenu();
  createWindow();

  const recoveryFile = path.join(app.getPath('userData'), 'recovery.minfigma');
  autosaveTimer = setInterval(() => {
    try {
      const state = JSON.parse(studio.getStateJson()) as { dirty: boolean };
      if (state.dirty) {
        studio.writeRecovery(recoveryFile);
      }
    } catch {
      // ignore autosave errors when idle
    }
  }, 30_000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (autosaveTimer) clearInterval(autosaveTimer);
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

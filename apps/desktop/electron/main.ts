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
  getLightStateJson(): string;
  getAssetsJson(): string;
  dispatchJson(commandJson: string): string;
  pushCheckpoint(): boolean;
  undo(): string | null;
  redo(): string | null;
  renderSceneJson(x: number, y: number, width: number, height: number, zoom: number): string;
  hitTest(wx: number, wy: number): string | null;
  hitTestEx(wx: number, wy: number, deepSelect: boolean, scopeId: string | null): string | null;
  hitTestBox(x: number, y: number, width: number, height: number): string[];
  findDropContainer(wx: number, wy: number, excludeIds: string[]): string | null;
  serializeNodesBundle(nodeIds: string[]): string;
  pasteNodesBundle(bundleJson: string, offsetX: number, offsetY: number): string;
  computeSnapJson(nodeId: string, x: number, y: number): string;
  inspectNodeJson(nodeId: string): string | null;
  exportSvg(pageId: string | null): string;
  exportNodeSvg(nodeId: string): string | null;
  renderNodeSceneJson(nodeId: string): string | null;
  exportTokensJson(): string;
  validatePluginManifestJson(raw: string): string;
}

interface RecentFileEntry {
  path: string;
  name: string;
  updatedAt: string;
  byteSize: number;
  nodeCount: number;
  pageCount: number;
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

interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
  isMaximized?: boolean;
}

function getWindowStatePath(): string {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowState(): WindowState {
  try {
    const raw = fs.readFileSync(getWindowStatePath(), 'utf8');
    const parsed = JSON.parse(raw) as Partial<WindowState>;
    return {
      width: typeof parsed.width === 'number' && parsed.width >= 820 ? parsed.width : 1440,
      height: typeof parsed.height === 'number' && parsed.height >= 600 ? parsed.height : 900,
      x: typeof parsed.x === 'number' ? parsed.x : undefined,
      y: typeof parsed.y === 'number' ? parsed.y : undefined,
      isMaximized: Boolean(parsed.isMaximized),
    };
  } catch {
    return { width: 1440, height: 900 };
  }
}

function saveWindowState(win: BrowserWindow): void {
  try {
    const bounds = win.getBounds();
    const state: WindowState = {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      isMaximized: win.isMaximized(),
    };
    fs.writeFileSync(getWindowStatePath(), JSON.stringify(state), 'utf8');
  } catch {
    // ignore state persistence errors
  }
}

function getRecoveryPath(): string {
  return path.join(app.getPath('userData'), 'recovery.minfigma');
}

function getRecentFilesPath(): string {
  return path.join(app.getPath('userData'), 'recent-files.json');
}

function loadRecentFiles(): RecentFileEntry[] {
  try {
    const raw = fs.readFileSync(getRecentFilesPath(), 'utf8');
    const parsed = JSON.parse(raw) as RecentFileEntry[];
    return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e.path === 'string' && fs.existsSync(e.path)) : [];
  } catch {
    return [];
  }
}

function recordRecentFile(filePath: string, parsedState: { document?: { name?: string; pages?: unknown[] }; stats?: { total_nodes?: number; page_count?: number; estimated_bytes?: number } }): void {
  try {
    const list = loadRecentFiles().filter((e) => e.path !== filePath);
    const stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
    list.unshift({
      path: filePath,
      name: parsedState.document?.name || path.basename(filePath, '.minfigma'),
      updatedAt: new Date().toISOString(),
      byteSize: stat ? stat.size : (parsedState.stats?.estimated_bytes ?? 0),
      nodeCount: parsedState.stats?.total_nodes ?? 0,
      pageCount: parsedState.stats?.page_count ?? (parsedState.document?.pages?.length ?? 1),
    });
    fs.writeFileSync(getRecentFilesPath(), JSON.stringify(list.slice(0, 20), null, 2), 'utf8');
  } catch {
    // ignore recent file persistence errors
  }
}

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
  const winState = loadWindowState();
  mainWindow = new BrowserWindow({
    width: winState.width,
    height: winState.height,
    x: winState.x,
    y: winState.y,
    minWidth: 820,
    minHeight: 580,
    backgroundColor: '#1E1E1E',
    title: 'MIN-FIGMA',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (winState.isMaximized) {
    mainWindow.maximize();
  }

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('close', () => {
    if (mainWindow) saveWindowState(mainWindow);
  });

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
        { label: 'Import Image...', click: () => sendMenuAction('import-image') },
        { label: 'Export SVG...', click: () => sendMenuAction('export-svg') },
        { label: 'Export PNG...', click: () => sendMenuAction('export-png') },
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
        { label: 'Copy', accelerator: 'CmdOrCtrl+C', click: () => sendMenuAction('copy') },
        { label: 'Paste', accelerator: 'CmdOrCtrl+V', click: () => sendMenuAction('paste') },
        { label: 'Duplicate', accelerator: 'CmdOrCtrl+D', click: () => sendMenuAction('duplicate') },
        { label: 'Select All', accelerator: 'CmdOrCtrl+A', click: () => sendMenuAction('select-all') },
        { type: 'separator' },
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
        { label: 'Fit Canvas to Screen', accelerator: 'Shift+1', click: () => sendMenuAction('zoom-fit') },
        { type: 'separator' },
        { label: 'Toggle Theme (Dark/Light)', click: () => sendMenuAction('toggle-theme') },
        { label: 'Play Prototype', accelerator: 'CmdOrCtrl+Enter', click: () => sendMenuAction('play-prototype') },
        { label: 'Keyboard Shortcuts', accelerator: 'Shift+/', click: () => sendMenuAction('shortcuts') },
        { type: 'separator' },
        { role: 'toggleDevTools' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function clearRecoveryFile(): void {
  try {
    const p = getRecoveryPath();
    if (fs.existsSync(p)) fs.unlinkSync(p);
  } catch {
    // ignore
  }
}

function registerIpc(): void {
  ipcMain.handle('studio:getState', () => JSON.parse(studio.getStateJson()));
  ipcMain.handle('studio:getLightState', () => JSON.parse(studio.getLightStateJson()));
  ipcMain.handle('studio:getAssets', () => JSON.parse(studio.getAssetsJson()));

  ipcMain.handle('studio:getRecentFiles', () => loadRecentFiles());
  ipcMain.handle('studio:openPath', (_e, filePath: string) => {
    clearRecoveryFile();
    const state = JSON.parse(studio.openFile(filePath));
    recordRecentFile(filePath, state);
    return state;
  });

  ipcMain.handle('studio:newBlank', (_e, name: string) => {
    clearRecoveryFile();
    return JSON.parse(studio.resetBlank(name || 'Untitled'));
  });

  ipcMain.handle('studio:newStarter', () => {
    clearRecoveryFile();
    return JSON.parse(studio.resetStarter());
  });

  ipcMain.handle('studio:hasRecovery', () => fs.existsSync(getRecoveryPath()));

  ipcMain.handle('studio:restoreRecovery', () => {
    const p = getRecoveryPath();
    if (!fs.existsSync(p)) return null;
    return JSON.parse(studio.openFile(p));
  });

  ipcMain.handle('studio:discardRecovery', () => {
    clearRecoveryFile();
    return true;
  });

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

  ipcMain.handle(
    'studio:hitTestEx',
    (_e, wx: number, wy: number, deepSelect: boolean, scopeId: string | null) =>
      studio.hitTestEx(wx, wy, deepSelect, scopeId),
  );

  ipcMain.handle('studio:hitTestBox', (_e, x: number, y: number, w: number, h: number) =>
    studio.hitTestBox(x, y, w, h),
  );

  ipcMain.handle(
    'studio:findDropContainer',
    (_e, wx: number, wy: number, excludeIds: string[]) =>
      studio.findDropContainer(wx, wy, excludeIds),
  );

  ipcMain.handle('studio:serializeNodesBundle', (_e, nodeIds: string[]) =>
    studio.serializeNodesBundle(nodeIds),
  );

  ipcMain.handle(
    'studio:pasteNodesBundle',
    (_e, bundleJson: string, offsetX: number, offsetY: number) =>
      JSON.parse(studio.pasteNodesBundle(bundleJson, offsetX, offsetY)),
  );

  ipcMain.handle('studio:computeSnap', (_e, nodeId: string, x: number, y: number) =>
    JSON.parse(studio.computeSnapJson(nodeId, x, y)),
  );

  ipcMain.handle('studio:inspectNode', (_e, nodeId: string) => {
    const res = studio.inspectNodeJson(nodeId);
    return res ? JSON.parse(res) : null;
  });

  ipcMain.handle('studio:exportSvg', (_e, pageId: string | null) => studio.exportSvg(pageId));
  ipcMain.handle('studio:renderNodeScene', (_e, nodeId: string) => {
    const res = studio.renderNodeSceneJson(nodeId);
    return res ? JSON.parse(res) : null;
  });
  ipcMain.handle('studio:exportTokens', () => studio.exportTokensJson());

  ipcMain.handle('studio:openDialog', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Open MIN-FIGMA Project',
      filters: [{ name: 'MIN-FIGMA Document', extensions: ['minfigma', 'json'] }],
      properties: ['openFile'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    clearRecoveryFile();
    const opened = JSON.parse(studio.openFile(res.filePaths[0]));
    recordRecentFile(res.filePaths[0], opened);
    return opened;
  });

  ipcMain.handle('studio:openImageDialog', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Insert Image Asset',
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg'] }],
      properties: ['openFile'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const filePath = res.filePaths[0];
    const ext = path.extname(filePath).toLowerCase().slice(1);
    const mime =
      ext === 'png'
        ? 'image/png'
        : ext === 'jpg' || ext === 'jpeg'
          ? 'image/jpeg'
          : ext === 'webp'
            ? 'image/webp'
            : 'image/svg+xml';
    const dataBase64 = fs.readFileSync(filePath).toString('base64');
    return {
      name: path.basename(filePath, path.extname(filePath)),
      mimeType: mime,
      dataBase64,
    };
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
    const out = JSON.parse(studio.saveFile(target)) as { savedPath: string; dirty: boolean };
    clearRecoveryFile();
    const light = JSON.parse(studio.getLightStateJson());
    recordRecentFile(out.savedPath, light);
    return out;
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

  ipcMain.handle('studio:exportNodeSvgDialog', async (_e, nodeId: string, defaultName: string) => {
    const svg = studio.exportNodeSvg(nodeId);
    if (!svg) return null;
    const res = await dialog.showSaveDialog({
      title: 'Export Layer SVG',
      defaultPath: `${defaultName || 'layer'}.svg`,
      filters: [{ name: 'SVG Vector Image', extensions: ['svg'] }],
    });
    if (res.canceled || !res.filePath) return null;
    fs.writeFileSync(res.filePath, svg, 'utf8');
    return res.filePath;
  });

  ipcMain.handle('studio:exportPngDialog', async (_e, dataUrl: string) => {
    const res = await dialog.showSaveDialog({
      title: 'Export PNG Snapshot',
      defaultPath: 'canvas.png',
      filters: [{ name: 'PNG Image', extensions: ['png'] }],
    });
    if (res.canceled || !res.filePath) return null;
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(res.filePath, Buffer.from(base64, 'base64'));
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

  const recoveryFile = getRecoveryPath();
  autosaveTimer = setInterval(() => {
    try {
      const state = JSON.parse(studio.getStateJson()) as { dirty: boolean };
      if (state.dirty) {
        studio.writeRecovery(recoveryFile);
      }
    } catch {
      // ignore autosave errors when idle
    }
  }, 20_000);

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

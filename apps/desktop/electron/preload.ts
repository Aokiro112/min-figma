import { contextBridge, ipcRenderer } from 'electron';

export const studioBridge = {
  getState: () => ipcRenderer.invoke('studio:getState'),
  getLightState: () => ipcRenderer.invoke('studio:getLightState'),
  getAssets: () => ipcRenderer.invoke('studio:getAssets'),
  getRecentFiles: () => ipcRenderer.invoke('studio:getRecentFiles'),
  openPath: (filePath: string) => ipcRenderer.invoke('studio:openPath', filePath),
  newBlank: (name: string) => ipcRenderer.invoke('studio:newBlank', name),
  newStarter: () => ipcRenderer.invoke('studio:newStarter'),
  hasRecovery: () => ipcRenderer.invoke('studio:hasRecovery'),
  restoreRecovery: () => ipcRenderer.invoke('studio:restoreRecovery'),
  discardRecovery: () => ipcRenderer.invoke('studio:discardRecovery'),
  dispatch: (command: unknown) => ipcRenderer.invoke('studio:dispatch', command),
  pushCheckpoint: () => ipcRenderer.invoke('studio:pushCheckpoint'),
  undo: () => ipcRenderer.invoke('studio:undo'),
  redo: () => ipcRenderer.invoke('studio:redo'),
  renderScene: (x: number, y: number, width: number, height: number, zoom: number) =>
    ipcRenderer.invoke('studio:renderScene', x, y, width, height, zoom),
  hitTest: (wx: number, wy: number) => ipcRenderer.invoke('studio:hitTest', wx, wy),
  hitTestEx: (wx: number, wy: number, deepSelect: boolean, scopeId: string | null) =>
    ipcRenderer.invoke('studio:hitTestEx', wx, wy, deepSelect, scopeId),
  hitTestBox: (x: number, y: number, w: number, h: number) =>
    ipcRenderer.invoke('studio:hitTestBox', x, y, w, h),
  findDropContainer: (wx: number, wy: number, excludeIds: string[]) =>
    ipcRenderer.invoke('studio:findDropContainer', wx, wy, excludeIds),
  serializeNodesBundle: (nodeIds: string[]) =>
    ipcRenderer.invoke('studio:serializeNodesBundle', nodeIds),
  pasteNodesBundle: (bundleJson: string, offsetX: number, offsetY: number) =>
    ipcRenderer.invoke('studio:pasteNodesBundle', bundleJson, offsetX, offsetY),
  computeSnap: (nodeId: string, x: number, y: number) =>
    ipcRenderer.invoke('studio:computeSnap', nodeId, x, y),
  inspectNode: (nodeId: string) => ipcRenderer.invoke('studio:inspectNode', nodeId),
  exportSvg: (pageId: string | null) => ipcRenderer.invoke('studio:exportSvg', pageId),
  renderNodeScene: (nodeId: string) => ipcRenderer.invoke('studio:renderNodeScene', nodeId),
  exportTokens: () => ipcRenderer.invoke('studio:exportTokens'),
  openDialog: () => ipcRenderer.invoke('studio:openDialog'),
  openImageDialog: () => ipcRenderer.invoke('studio:openImageDialog'),
  save: (forceSaveAs = false) => ipcRenderer.invoke('studio:save', forceSaveAs),
  exportSvgDialog: () => ipcRenderer.invoke('studio:exportSvgDialog'),
  exportNodeSvgDialog: (nodeId: string, defaultName: string) =>
    ipcRenderer.invoke('studio:exportNodeSvgDialog', nodeId, defaultName),
  exportPngDialog: (dataUrl: string) => ipcRenderer.invoke('studio:exportPngDialog', dataUrl),
  exportTokensDialog: () => ipcRenderer.invoke('studio:exportTokensDialog'),
  validatePluginManifest: (raw: string) => ipcRenderer.invoke('studio:validatePluginManifest', raw),
  getMetrics: () => ipcRenderer.invoke('studio:metrics'),
  onMenuAction: (cb: (action: string) => void) => {
    const handler = (_evt: unknown, action: string) => cb(action);
    ipcRenderer.on('studio:menuAction', handler);
    return () => ipcRenderer.removeListener('studio:menuAction', handler);
  },
};

contextBridge.exposeInMainWorld('minFigma', studioBridge);

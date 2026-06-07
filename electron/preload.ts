import { contextBridge, ipcRenderer, webUtils } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  openFile: () => ipcRenderer.invoke('file:open'),
  saveFile: (path: string | null, content: string) =>
    ipcRenderer.invoke('file:save', path, content),
  readFile: (path: string) => ipcRenderer.invoke('file:read', path),
  listDir: (path: string) => ipcRenderer.invoke('file:listDir', path),
  selectFolder: () => ipcRenderer.invoke('file:selectFolder'),
  newWindow: () => ipcRenderer.send('window:new'),

  // File tree operations
  renameFile: (oldPath: string, newName: string) =>
    ipcRenderer.invoke('file:rename', oldPath, newName),
  deleteFile: (path: string, isDir: boolean) =>
    ipcRenderer.invoke('file:delete', path, isDir),
  createFile: (dirPath: string, name: string) =>
    ipcRenderer.invoke('file:createFile', dirPath, name),
  createFolder: (parentPath: string, name: string) =>
    ipcRenderer.invoke('file:createFolder', parentPath, name),
  revealInExplorer: (path: string) =>
    ipcRenderer.invoke('file:revealInExplorer', path),

  exportHtml: (bodyHtml: string, styles?: string) =>
    ipcRenderer.invoke('export:html', bodyHtml, styles),
  exportImage: () => ipcRenderer.invoke('export:image'),
  exportWord: (bodyHtml: string, styles?: string) =>
    ipcRenderer.invoke('export:word', bodyHtml, styles),
  exportPdf: () => ipcRenderer.invoke('export:pdf'),

  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),

  onMenuOpenFile: (callback: () => void) =>
    ipcRenderer.on('menu:open-file', callback),
  onMenuSaveFile: (callback: () => void) =>
    ipcRenderer.on('menu:save-file', callback),
  onPrintTrigger: (callback: () => void) =>
    ipcRenderer.on('trigger:print', callback),
  removeMenuListeners: () => {
    ipcRenderer.removeAllListeners('menu:open-file')
    ipcRenderer.removeAllListeners('menu:save-file')
    ipcRenderer.removeAllListeners('trigger:print')
  },

  onWindowFocused: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('window:focused', handler);
    return () => ipcRenderer.removeListener('window:focused', handler);
  },
  getPathForFile: (file: File) => webUtils.getPathForFile(file),

  onFileDrop: (callback: (filePath: string) => void) =>
    ipcRenderer.on('file:dropped', (_event, filePath: string) => callback(filePath)),
  removeFileDropListener: () =>
    ipcRenderer.removeAllListeners('file:dropped'),

  saveImage: (sourcePath: string, base64: string) =>
    ipcRenderer.invoke('image:save', sourcePath, base64),
  getImageFolder: () => ipcRenderer.invoke('image:getFolder'),

  setSpellCheck: (enabled: boolean) =>
    ipcRenderer.send('spell:set', enabled),
  openExternal: (url: string) => ipcRenderer.invoke('open:external', url),
  setCrashUid: (uid: string) => ipcRenderer.invoke('crash:setUid', uid),
})

import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  openFile: () => ipcRenderer.invoke('file:open'),
  saveFile: (path: string | null, content: string) =>
    ipcRenderer.invoke('file:save', path, content),
  readFile: (path: string) => ipcRenderer.invoke('file:read', path),
  listDir: (path: string) => ipcRenderer.invoke('file:listDir', path),
  selectFolder: () => ipcRenderer.invoke('file:selectFolder'),
  newWindow: () => ipcRenderer.send('window:new'),
  exportHtml: (bodyHtml: string, styles?: string) => ipcRenderer.invoke('export:html', bodyHtml, styles),
  exportImage: () => ipcRenderer.invoke('export:image'),
  exportWord: (bodyHtml: string, styles?: string) => ipcRenderer.invoke('export:word', bodyHtml, styles),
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
  }
})

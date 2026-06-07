"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electronAPI", {
  openFile: () => electron.ipcRenderer.invoke("file:open"),
  saveFile: (path, content) => electron.ipcRenderer.invoke("file:save", path, content),
  readFile: (path) => electron.ipcRenderer.invoke("file:read", path),
  listDir: (path) => electron.ipcRenderer.invoke("file:listDir", path),
  selectFolder: () => electron.ipcRenderer.invoke("file:selectFolder"),
  newWindow: () => electron.ipcRenderer.send("window:new"),
  // File tree operations
  renameFile: (oldPath, newName) => electron.ipcRenderer.invoke("file:rename", oldPath, newName),
  deleteFile: (path, isDir) => electron.ipcRenderer.invoke("file:delete", path, isDir),
  createFile: (dirPath, name) => electron.ipcRenderer.invoke("file:createFile", dirPath, name),
  createFolder: (parentPath, name) => electron.ipcRenderer.invoke("file:createFolder", parentPath, name),
  revealInExplorer: (path) => electron.ipcRenderer.invoke("file:revealInExplorer", path),
  exportHtml: (bodyHtml, styles) => electron.ipcRenderer.invoke("export:html", bodyHtml, styles),
  exportImage: () => electron.ipcRenderer.invoke("export:image"),
  exportWord: (bodyHtml, styles) => electron.ipcRenderer.invoke("export:word", bodyHtml, styles),
  exportPdf: () => electron.ipcRenderer.invoke("export:pdf"),
  minimizeWindow: () => electron.ipcRenderer.send("window:minimize"),
  maximizeWindow: () => electron.ipcRenderer.send("window:maximize"),
  closeWindow: () => electron.ipcRenderer.send("window:close"),
  onMenuOpenFile: (callback) => electron.ipcRenderer.on("menu:open-file", callback),
  onMenuSaveFile: (callback) => electron.ipcRenderer.on("menu:save-file", callback),
  onPrintTrigger: (callback) => electron.ipcRenderer.on("trigger:print", callback),
  removeMenuListeners: () => {
    electron.ipcRenderer.removeAllListeners("menu:open-file");
    electron.ipcRenderer.removeAllListeners("menu:save-file");
    electron.ipcRenderer.removeAllListeners("trigger:print");
  },
  onWindowFocused: (callback) => {
    const handler = () => callback();
    electron.ipcRenderer.on("window:focused", handler);
    return () => electron.ipcRenderer.removeListener("window:focused", handler);
  },
  getPathForFile: (file) => electron.webUtils.getPathForFile(file),
  onFileDrop: (callback) => electron.ipcRenderer.on("file:dropped", (_event, filePath) => callback(filePath)),
  removeFileDropListener: () => electron.ipcRenderer.removeAllListeners("file:dropped"),
  saveImage: (sourcePath, base64) => electron.ipcRenderer.invoke("image:save", sourcePath, base64),
  getImageFolder: () => electron.ipcRenderer.invoke("image:getFolder"),
  setSpellCheck: (enabled) => electron.ipcRenderer.send("spell:set", enabled),
  openExternal: (url) => electron.ipcRenderer.invoke("open:external", url),
  setCrashUid: (uid) => electron.ipcRenderer.invoke("crash:setUid", uid)
});

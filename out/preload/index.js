"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electronAPI", {
  openFile: () => electron.ipcRenderer.invoke("file:open"),
  saveFile: (path, content) => electron.ipcRenderer.invoke("file:save", path, content),
  readFile: (path) => electron.ipcRenderer.invoke("file:read", path),
  listDir: (path) => electron.ipcRenderer.invoke("file:listDir", path),
  selectFolder: () => electron.ipcRenderer.invoke("file:selectFolder"),
  newWindow: () => electron.ipcRenderer.send("window:new"),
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
  }
});

"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
const electron = require("electron");
const path = require("path");
const promises = require("fs/promises");
const electronUpdater = require("electron-updater");
const APP_NAME = "墨写";
const APP_VERSION = "1.1.0";
const APP_COMPANY = "墨写";
const STATS_URL = "https://your-stats-server.example.com/stats-api.php";
function createMenu(mainWindow2) {
  const isMac = process.platform === "darwin";
  const template = [
    ...isMac ? [
      {
        label: APP_NAME,
        submenu: [
          { role: "about" },
          { type: "separator" },
          { role: "quit" }
        ]
      }
    ] : [],
    {
      label: "文件",
      submenu: [
        {
          label: "打开",
          accelerator: "CmdOrCtrl+O",
          click: () => mainWindow2.webContents.send("menu:open-file")
        },
        {
          label: "保存",
          accelerator: "CmdOrCtrl+S",
          click: () => mainWindow2.webContents.send("menu:save-file")
        },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" }
      ]
    },
    {
      label: "编辑",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" }
      ]
    },
    {
      label: "视图",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { role: "toggleDevTools" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" }
      ]
    },
    {
      label: "帮助",
      submenu: [
        {
          label: "关于",
          click: () => {
            electron.dialog.showMessageBox(mainWindow2, {
              type: "info",
              title: "关于 " + APP_NAME,
              message: "所见即所得 Markdown 编辑器",
              detail: "基于 Electron + React + Milkdown 构建"
            });
          }
        }
      ]
    }
  ];
  return electron.Menu.buildFromTemplate(template);
}
let mainWindow = null;
const DEFAULT_EXPORT_CSS = `
  body.export-body {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    max-width: 850px;
    margin: 40px auto;
    padding: 0 20px;
    line-height: 1.8;
    color: #333;
    background: #fff;
  }
  .export-body h1, .export-body h2, .export-body h3,
  .export-body h4, .export-body h5, .export-body h6 {
    font-weight: 600;
    margin-top: 1.2em;
    margin-bottom: 0.5em;
  }
  .export-body h1 { font-size: 2.2em; border-bottom: 1px solid #e5e5e5; padding-bottom: 0.3em; }
  .export-body h2 { font-size: 1.8em; }
  .export-body h3 { font-size: 1.5em; }
  .export-body p { margin-bottom: 1em; }
  .export-body code {
    background: rgba(0,0,0,0.05);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: Consolas, "Courier New", monospace;
    font-size: 0.9em;
  }
  .export-body pre {
    background: rgba(0,0,0,0.05);
    border-radius: 8px;
    padding: 16px;
    overflow-x: auto;
    font-family: Consolas, "Courier New", monospace;
    font-size: 0.9em;
    margin: 1em 0;
  }
  .export-body pre code { background: none; padding: 0; font-size: inherit; }
  .export-body table {
    border-collapse: collapse;
    width: 100%;
    margin: 1em 0;
  }
  .export-body th, .export-body td {
    border: 1px solid #e5e5e5;
    padding: 8px 12px;
    text-align: left;
  }
  .export-body th { background: rgba(0,0,0,0.03); font-weight: 600; }
  .export-body blockquote {
    border-left: 3px solid #e5e5e5;
    padding-left: 1em;
    margin-left: 0;
    color: #888;
  }
  .export-body img { max-width: 100%; border-radius: 6px; }
  .export-body a { color: #0969da; text-decoration: none; }
  .export-body a:hover { text-decoration: underline; }
  .export-body ul, .export-body ol { padding-left: 1.5em; margin-bottom: 0.5em; }
  .export-body li { margin-bottom: 0.25em; }
  .export-body li[data-checked="true"] { text-decoration: line-through; color: #888; }
  .export-body hr { border: none; border-top: 1px solid #e5e5e5; margin: 2em 0; }
  .export-body del { color: #888; }
`;
function createWindow() {
  mainWindow = new electron.BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: "hidden",
    backgroundColor: "#ebebeb",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  const menu = createMenu(mainWindow);
  electron.Menu.setApplicationMenu(menu);
  mainWindow.on("focus", () => {
    mainWindow?.webContents.send("window:focused");
  });
  if (process.env.NODE_ENV === "development" || process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
    mainWindow.webContents.setDevToolsWebContents(null);
    mainWindow.webContents.on("before-input-event", (_e, input) => {
      if (input.type === "keyDown") {
        const key = input.key.toLowerCase();
        if (input.control && input.shift && (key === "i" || key === "j" || key === "c") || key === "f12") {
          input.preventDefault();
        }
      }
    });
    mainWindow.webContents.on("devtools-opened", () => {
      mainWindow?.webContents.closeDevTools();
    });
  }
}
const uidFile = path.join(electron.app.getPath("userData"), "uid.txt");
let _crashUid = "";
function getCrashUid() {
  if (_crashUid) return _crashUid;
  try {
    const fs = require("fs");
    if (fs.existsSync(uidFile)) {
      _crashUid = fs.readFileSync(uidFile, "utf-8").trim();
    }
  } catch {
  }
  return _crashUid;
}
async function sendCrashReport(type, extra = {}) {
  const uid = getCrashUid() || "crash-" + Date.now();
  try {
    await fetch(STATS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid,
        type,
        version: APP_VERSION,
        platform: process.platform,
        ...extra
      })
    });
  } catch {
  }
}
electron.crashReporter.start({
  productName: APP_NAME,
  companyName: APP_COMPANY,
  submitURL: STATS_URL,
  uploadToServer: false
});
electron.ipcMain.handle("crash:setUid", async (_event, uid) => {
  _crashUid = uid;
  try {
    await promises.writeFile(uidFile, uid, "utf-8");
  } catch {
  }
  return true;
});
electronUpdater.autoUpdater.autoDownload = false;
electronUpdater.autoUpdater.autoInstallOnAppQuit = true;
electronUpdater.autoUpdater.on("update-available", () => {
  electron.dialog.showMessageBox({
    type: "info",
    title: "发现新版本",
    message: "发现新版本，是否立即下载更新？",
    buttons: ["立即更新", "稍后提醒"]
  }).then(({ response }) => {
    if (response === 0) {
      electronUpdater.autoUpdater.downloadUpdate();
    }
  });
});
electronUpdater.autoUpdater.on("update-downloaded", () => {
  electron.dialog.showMessageBox({
    type: "info",
    title: "更新已下载",
    message: "更新已下载完成，重启应用以完成更新。",
    buttons: ["立即重启", "稍后"]
  }).then(({ response }) => {
    if (response === 0) {
      electronUpdater.autoUpdater.quitAndInstall();
    }
  });
});
electron.ipcMain.handle("file:open", async () => {
  if (!mainWindow) return null;
  const result = await electron.dialog.showOpenDialog(mainWindow, {
    title: "打开 Markdown 文件",
    filters: [
      { name: "Markdown", extensions: ["md"] },
      { name: "All Files", extensions: ["*"] }
    ],
    properties: ["openFile"]
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const filePath = result.filePaths[0];
  const content = await promises.readFile(filePath, "utf-8");
  return { path: filePath, content };
});
electron.ipcMain.handle("file:save", async (_event, filePath, content) => {
  if (!mainWindow) return null;
  let targetPath = filePath;
  if (!targetPath) {
    const result = await electron.dialog.showSaveDialog(mainWindow, {
      title: "保存 Markdown 文件",
      filters: [
        { name: "Markdown", extensions: ["md"] },
        { name: "All Files", extensions: ["*"] }
      ]
    });
    if (result.canceled || !result.filePath) return null;
    targetPath = result.filePath;
  }
  await promises.writeFile(targetPath, content, "utf-8");
  return targetPath;
});
electron.ipcMain.handle("file:read", async (_event, filePath) => {
  return await promises.readFile(filePath, "utf-8");
});
electron.ipcMain.handle("file:listDir", async (_event, dirPath) => {
  const entries = await promises.readdir(dirPath, { withFileTypes: true });
  const result = await Promise.all(
    entries.filter((e) => !e.name.startsWith(".")).map(async (entry) => {
      const fullPath = path.join(dirPath, entry.name);
      const st = await promises.stat(fullPath).catch(() => ({ mtimeMs: 0 }));
      const info = {
        name: entry.name,
        path: fullPath,
        isDirectory: entry.isDirectory(),
        mtime: st.mtimeMs
      };
      if (entry.isDirectory()) {
        try {
          const children = await promises.readdir(fullPath, { withFileTypes: true });
          if (children.some((c) => !c.name.startsWith("."))) {
            info.children = children.filter((c) => !c.name.startsWith(".")).map((c) => ({
              name: c.name,
              path: path.join(fullPath, c.name),
              isDirectory: c.isDirectory()
            }));
          }
        } catch {
        }
      }
      return info;
    })
  );
  return result;
});
electron.ipcMain.handle("file:selectFolder", async () => {
  if (!mainWindow) return null;
  const result = await electron.dialog.showOpenDialog(mainWindow, {
    title: "选择文件夹",
    properties: ["openDirectory"]
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});
electron.ipcMain.handle("file:rename", async (_event, oldPath, newName) => {
  const newPath = path.join(path.dirname(oldPath), newName);
  await promises.rename(oldPath, newPath);
  return newPath;
});
electron.ipcMain.handle("file:delete", async (_event, targetPath, isDir) => {
  if (isDir) {
    const { rm: rm2 } = await import("fs/promises");
    await rm2(targetPath, { recursive: true, force: true });
  } else {
    await promises.unlink(targetPath);
  }
  return true;
});
electron.ipcMain.handle("file:createFile", async (_event, dirPath, name) => {
  const filePath = path.join(dirPath, name.endsWith(".md") ? name : name + ".md");
  await promises.writeFile(filePath, "", "utf-8");
  return filePath;
});
electron.ipcMain.handle("file:createFolder", async (_event, parentPath, name) => {
  const folderPath = path.join(parentPath, name);
  await promises.mkdir(folderPath, { recursive: true });
  return folderPath;
});
electron.ipcMain.handle("file:revealInExplorer", async (_event, targetPath) => {
  electron.shell.showItemInFolder(targetPath);
  return true;
});
electron.ipcMain.on("window:minimize", (event) => electron.BrowserWindow.fromWebContents(event.sender)?.minimize());
electron.ipcMain.on("window:maximize", (event) => {
  const win = electron.BrowserWindow.fromWebContents(event.sender);
  if (win?.isMaximized()) {
    win.unmaximize();
  } else {
    win?.maximize();
  }
});
electron.ipcMain.on("window:close", (event) => electron.BrowserWindow.fromWebContents(event.sender)?.close());
electron.ipcMain.on("window:new", () => createWindow());
electron.ipcMain.handle("export:html", async (_event, bodyHtml, styles) => {
  if (!mainWindow) return null;
  const css = styles || DEFAULT_EXPORT_CSS;
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Exported Markdown</title>
<style>${css}</style>
</head>
<body class="export-body">${bodyHtml}</body>
</html>`;
  const result = await electron.dialog.showSaveDialog(mainWindow, {
    title: "导出 HTML",
    filters: [{ name: "HTML", extensions: ["html"] }]
  });
  if (result.canceled || !result.filePath) return null;
  await promises.writeFile(result.filePath, html, "utf-8");
  return result.filePath;
});
electron.ipcMain.handle("export:image", async () => {
  if (!mainWindow) return null;
  try {
    const image = await mainWindow.webContents.capturePage();
    const pngBuffer = image.toPNG();
    const result = await electron.dialog.showSaveDialog(mainWindow, {
      title: "导出图像",
      filters: [{ name: "PNG Image", extensions: ["png"] }]
    });
    if (result.canceled || !result.filePath) return null;
    await promises.writeFile(result.filePath, pngBuffer);
    return result.filePath;
  } catch (err) {
    console.error("Image export failed:", err);
    return null;
  }
});
electron.ipcMain.handle("export:word", async (_event, bodyHtml, styles) => {
  if (!mainWindow) return null;
  const css = styles || DEFAULT_EXPORT_CSS;
  const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:w="urn:schemas-microsoft-com:office:word"
  xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<style>@page { size: A4; margin: 2cm; } ${css}</style>
</head>
<body class="export-body">${bodyHtml}</body>
</html>`;
  const result = await electron.dialog.showSaveDialog(mainWindow, {
    title: "导出 Word",
    filters: [{ name: "Word Document", extensions: ["doc"] }]
  });
  if (result.canceled || !result.filePath) return null;
  await promises.writeFile(result.filePath, wordHtml, "utf-8");
  return result.filePath;
});
electron.ipcMain.handle("export:pdf", async () => {
  if (!mainWindow) return null;
  mainWindow.webContents.send("trigger:print");
  return true;
});
electron.ipcMain.handle("open:external", async (_event, url) => {
  if (!url.startsWith("http://") && !url.startsWith("https://")) return false;
  await electron.shell.openExternal(url);
  return true;
});
electron.app.whenReady().then(() => {
  createWindow();
  if (process.env.NODE_ENV !== "development" && !process.env["ELECTRON_RENDERER_URL"]) {
    electronUpdater.autoUpdater.checkForUpdates().catch(() => {
    });
  }
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
process.on("uncaughtException", (err) => {
  sendCrashReport("crash_js", { message: err.message, stack: (err.stack || "").substring(0, 800) });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") electron.app.quit();
});

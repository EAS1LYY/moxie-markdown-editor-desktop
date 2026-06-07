import { app, BrowserWindow, ipcMain, dialog, Menu, shell, crashReporter } from 'electron'
import { join, dirname } from 'path'
import { readFile, writeFile, readdir, rename, unlink, mkdir, rm, stat } from 'fs/promises'
import { autoUpdater } from 'electron-updater'
import { APP_NAME, APP_VERSION, APP_COMPANY, STATS_URL } from './config'

let mainWindow: BrowserWindow | null = null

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
`

import { createMenu } from './menu'

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#ebebeb',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  const menu = createMenu(mainWindow)
  Menu.setApplicationMenu(menu)


  // Refresh file tree when window regains focus
  mainWindow.on('focus', () => {
    mainWindow?.webContents.send('window:focused')
  })
  if (process.env.NODE_ENV === 'development' || process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']!)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))

    // 完全禁用 DevTools
    mainWindow.webContents.setDevToolsWebContents(null)
    mainWindow.webContents.on('before-input-event', (_e, input) => {
      if (input.type === 'keyDown') {
        const key = input.key.toLowerCase()
        if ((input.control && input.shift && (key === 'i' || key === 'j' || key === 'c')) || key === 'f12') {
          input.preventDefault()
        }
      }
    })
    mainWindow.webContents.on('devtools-opened', () => {
      mainWindow?.webContents.closeDevTools()
    })

  }
}

// --------------- Crash Reporter ---------------
// UID 文件（主进程和渲染进程共享，用于崩溃上报）
const uidFile = join(app.getPath('userData'), 'uid.txt')
let _crashUid = ''

function getCrashUid(): string {
  if (_crashUid) return _crashUid
  try {
    // 同步读取（启动阶段）
    const fs = require('fs')
    if (fs.existsSync(uidFile)) {
      _crashUid = fs.readFileSync(uidFile, 'utf-8').trim()
    }
  } catch {}
  return _crashUid
}

async function sendCrashReport(type: string, extra: Record<string, unknown> = {}) {
  const uid = getCrashUid() || 'crash-' + Date.now()
  try {
    await fetch(STATS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid, type,
        version: APP_VERSION,
        platform: process.platform,
        ...extra
      })
    })
  } catch {}
}

// 启动崩溃记录器
crashReporter.start({
  productName: APP_NAME,
  companyName: APP_COMPANY,
  submitURL: STATS_URL,
  uploadToServer: false
})

// 启动时检查上次是否有崩溃
async function checkPreviousCrashes() {
  try {
    const crashesDir = crashReporter.getCrashesDirectory()
    const files = await readdir(crashesDir).catch(() => [] as string[])
    const dumps = files.filter(f => f.endsWith('.dmp'))
    if (dumps.length > 0) {
      await sendCrashReport('crash_native', { count: dumps.length, files: dumps.slice(0, 5) })
      // 清理旧 dump
      for (const f of dumps) {
        await unlink(join(crashesDir, f)).catch(() => {})
      }
    }
  } catch {}
}

// IPC：渲染进程启动后同步 uid
ipcMain.handle('crash:setUid', async (_event, uid: string) => {
  _crashUid = uid
  try {
    await writeFile(uidFile, uid, 'utf-8')
  } catch {}
  return true
})

// --------------- Auto Updater ---------------
autoUpdater.autoDownload = false
autoUpdater.autoInstallOnAppQuit = true

autoUpdater.on('update-available', () => {
  dialog.showMessageBox({
    type: 'info',
    title: '发现新版本',
    message: '发现新版本，是否立即下载更新？',
    buttons: ['立即更新', '稍后提醒']
  }).then(({ response }) => {
    if (response === 0) {
      autoUpdater.downloadUpdate()
    }
  })
})

autoUpdater.on('update-downloaded', () => {
  dialog.showMessageBox({
    type: 'info',
    title: '更新已下载',
    message: '更新已下载完成，重启应用以完成更新。',
    buttons: ['立即重启', '稍后']
  }).then(({ response }) => {
    if (response === 0) {
      autoUpdater.quitAndInstall()
    }
  })
})

// --------------- IPC Handlers ---------------

ipcMain.handle('file:open', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '打开 Markdown 文件',
    filters: [
      { name: 'Markdown', extensions: ['md'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const filePath = result.filePaths[0]
  const content = await readFile(filePath, 'utf-8')
  return { path: filePath, content }
})

ipcMain.handle('file:save', async (_event, filePath: string | null, content: string) => {
  if (!mainWindow) return null
  let targetPath = filePath
  if (!targetPath) {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: '保存 Markdown 文件',
      filters: [
        { name: 'Markdown', extensions: ['md'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    })
    if (result.canceled || !result.filePath) return null
    targetPath = result.filePath
  }
  await writeFile(targetPath, content, 'utf-8')
  return targetPath
})

ipcMain.handle('file:read', async (_event, filePath: string) => {
  return await readFile(filePath, 'utf-8')
})

ipcMain.handle('file:listDir', async (_event, dirPath: string) => {
  const entries = await readdir(dirPath, { withFileTypes: true })
  const result = await Promise.all(
    entries
      .filter(e => !e.name.startsWith('.'))
      .map(async entry => {
        const fullPath = join(dirPath, entry.name)
          const st = await stat(fullPath).catch(() => ({ mtimeMs: 0 }))
        const info: {
          name: string; path: string; isDirectory: boolean; children?: unknown[]
        } = {
          name: entry.name, path: fullPath, isDirectory: entry.isDirectory(), mtime: st.mtimeMs
        }
        if (entry.isDirectory()) {
          try {
            const children = await readdir(fullPath, { withFileTypes: true })
            if (children.some(c => !c.name.startsWith('.'))) {
              info.children = children
                .filter(c => !c.name.startsWith('.'))
                .map(c => ({
                  name: c.name, path: join(fullPath, c.name), isDirectory: c.isDirectory()
                }))
            }
          } catch { /* skip */ }
        }
        return info
      })
  )
  return result
})

ipcMain.handle('file:selectFolder', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择文件夹',
    properties: ['openDirectory']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

// File tree operations
ipcMain.handle('file:rename', async (_event, oldPath: string, newName: string) => {
  const newPath = join(dirname(oldPath), newName)
  await rename(oldPath, newPath)
  return newPath
})

ipcMain.handle('file:delete', async (_event, targetPath: string, isDir: boolean) => {
  if (isDir) {
    const { rm } = await import('fs/promises')
    await rm(targetPath, { recursive: true, force: true })
  } else {
    await unlink(targetPath)
  }
  return true
})

ipcMain.handle('file:createFile', async (_event, dirPath: string, name: string) => {
  const filePath = join(dirPath, name.endsWith('.md') ? name : name + '.md')
  await writeFile(filePath, '', 'utf-8')
  return filePath
})

ipcMain.handle('file:createFolder', async (_event, parentPath: string, name: string) => {
  const folderPath = join(parentPath, name)
  await mkdir(folderPath, { recursive: true })
  return folderPath
})

ipcMain.handle('file:revealInExplorer', async (_event, targetPath: string) => {
  shell.showItemInFolder(targetPath)
  return true
})


// Window controls
ipcMain.on('window:minimize', (event) => BrowserWindow.fromWebContents(event.sender)?.minimize())
ipcMain.on('window:maximize', (event) => { const win = BrowserWindow.fromWebContents(event.sender); if (win?.isMaximized()) { win.unmaximize() } else { win?.maximize() } })
ipcMain.on('window:close', (event) => BrowserWindow.fromWebContents(event.sender)?.close())
ipcMain.on('window:new', () => createWindow())

// Export handlers (unchanged)
ipcMain.handle('export:html', async (_event, bodyHtml: string, styles?: string) => {
  if (!mainWindow) return null
  const css = styles || DEFAULT_EXPORT_CSS
  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Exported Markdown</title>
<style>${css}</style>
</head>
<body class="export-body">${bodyHtml}</body>
</html>`
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出 HTML', filters: [{ name: 'HTML', extensions: ['html'] }]
  })
  if (result.canceled || !result.filePath) return null
  await writeFile(result.filePath, html, 'utf-8')
  return result.filePath
})

ipcMain.handle('export:image', async () => {
  if (!mainWindow) return null
  try {
    const image = await mainWindow.webContents.capturePage()
    const pngBuffer = image.toPNG()
    const result = await dialog.showSaveDialog(mainWindow, {
      title: '导出图像', filters: [{ name: 'PNG Image', extensions: ['png'] }]
    })
    if (result.canceled || !result.filePath) return null
    await writeFile(result.filePath, pngBuffer)
    return result.filePath
  } catch (err) { console.error('Image export failed:', err); return null }
})

ipcMain.handle('export:word', async (_event, bodyHtml: string, styles?: string) => {
  if (!mainWindow) return null
  const css = styles || DEFAULT_EXPORT_CSS
  const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:w="urn:schemas-microsoft-com:office:word"
  xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<style>@page { size: A4; margin: 2cm; } ${css}</style>
</head>
<body class="export-body">${bodyHtml}</body>
</html>`
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出 Word', filters: [{ name: 'Word Document', extensions: ['doc'] }]
  })
  if (result.canceled || !result.filePath) return null
  await writeFile(result.filePath, wordHtml, 'utf-8')
  return result.filePath
})

ipcMain.handle('export:pdf', async () => {
  if (!mainWindow) return null
  mainWindow.webContents.send('trigger:print')
  return true
})

ipcMain.handle('open:external', async (_event, url: string) => {
  if (!url.startsWith('http://') && !url.startsWith('https://')) return false
  await shell.openExternal(url)
  return true
})

// --------------- App Lifecycle ---------------
app.whenReady().then(() => {
  createWindow()
  // 检查更新（生产环境）
  if (process.env.NODE_ENV !== 'development' && !process.env['ELECTRON_RENDERER_URL']) {
    autoUpdater.checkForUpdates().catch(() => { /* 静默 */ })
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// 未捕获异常 — 静默上报
// 主进程未捕获异常
process.on('uncaughtException', (err) => {
  sendCrashReport('crash_js', { message: err.message, stack: (err.stack || '').substring(0, 800) })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})












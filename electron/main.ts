import { app, BrowserWindow, ipcMain, dialog, Menu, shell } from 'electron'
import { join } from 'path'
import { readFile, writeFile, readdir, stat, mkdir } from 'fs/promises'
import { createMenu } from './menu'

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

  if (process.env.NODE_ENV === 'development' || process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']!)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// --------------- IPC Handlers ---------------

// File: open dialog + read
ipcMain.handle('file:open', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '打开 Markdown 文件',
    filters: [
      { name: 'Markdown', extensions: ['md', 'markdown', 'txt'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const filePath = result.filePaths[0]
  const content = await readFile(filePath, 'utf-8')
  return { path: filePath, content }
})

// File: save content (with path or show save dialog)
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

// File: read file at path
ipcMain.handle('file:read', async (_event, filePath: string) => {
  return await readFile(filePath, 'utf-8')
})

// File: list directory
ipcMain.handle('file:listDir', async (_event, dirPath: string) => {
  const entries = await readdir(dirPath, { withFileTypes: true })
  const result = await Promise.all(
    entries
      .filter(e => !e.name.startsWith('.'))
      .map(async entry => {
        const fullPath = join(dirPath, entry.name)
        const info: {
          name: string
          path: string
          isDirectory: boolean
          children?: unknown[]
        } = {
          name: entry.name,
          path: fullPath,
          isDirectory: entry.isDirectory()
        }
        if (entry.isDirectory()) {
          try {
            const children = await readdir(fullPath, { withFileTypes: true })
            const hasSubDirs = children.some(c => c.isDirectory() && !c.name.startsWith('.'))
            if (hasSubDirs || children.some(c => c.isFile() && !c.name.startsWith('.'))) {
              info.children = children
                .filter(c => !c.name.startsWith('.'))
                .map(c => ({
                  name: c.name,
                  path: join(fullPath, c.name),
                  isDirectory: c.isDirectory()
                }))
            }
          } catch {
            // skip inaccessible directories
          }
        }
        return info
      })
  )
  return result
})

// File: select folder dialog
ipcMain.handle('file:selectFolder', async () => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择文件夹',
    properties: ['openDirectory']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

// Window controls
ipcMain.on('window:minimize', (event) => BrowserWindow.fromWebContents(event.sender)?.minimize())
ipcMain.on('window:maximize', (event) => { const win = BrowserWindow.fromWebContents(event.sender); if (win?.isMaximized()) { win.unmaximize() } else { win?.maximize() } })
ipcMain.on('window:close', (event) => BrowserWindow.fromWebContents(event.sender)?.close())
ipcMain.on('window:new', () => createWindow())

// Export: HTML (accepts pre-rendered HTML body from editor + optional CSS)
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
    title: '导出 HTML',
    filters: [{ name: 'HTML', extensions: ['html'] }]
  })
  if (result.canceled || !result.filePath) return null
  await writeFile(result.filePath, html, 'utf-8')
  return result.filePath
})

// Export: Image (capture editor area as PNG)
ipcMain.handle('export:image', async () => {
  if (!mainWindow) return null
  try {
    // Capture the editor area by sending a message to renderer to scroll to top
    // and capture the visible viewport
    const image = await mainWindow.webContents.capturePage()
    const pngBuffer = image.toPNG()
    const result = await dialog.showSaveDialog(mainWindow, {
      title: '导出图像',
      filters: [{ name: 'PNG Image', extensions: ['png'] }]
    })
    if (result.canceled || !result.filePath) return null
    await writeFile(result.filePath, pngBuffer)
    return result.filePath
  } catch (err) {
    console.error('Image export failed:', err)
    return null
  }
})

// Export: Word (.doc via HTML)
ipcMain.handle('export:word', async (_event, bodyHtml: string, styles?: string) => {
  if (!mainWindow) return null
  const css = styles || DEFAULT_EXPORT_CSS
  const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:w="urn:schemas-microsoft-com:office:word"
  xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>
@page { size: A4; margin: 2cm; }
${css}
</style>
</head>
<body class="export-body">${bodyHtml}</body>
</html>`
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出 Word',
    filters: [{ name: 'Word Document', extensions: ['doc'] }]
  })
  if (result.canceled || !result.filePath) return null
  await writeFile(result.filePath, wordHtml, 'utf-8')
  return result.filePath
})

// Export: PDF (via print dialog)
ipcMain.handle('export:pdf', async () => {
  if (!mainWindow) return null
  // Trigger print in renderer
  mainWindow.webContents.send('trigger:print')
  return true
})


// Open external URL
ipcMain.handle('open:external', async (_event, url: string) => {
  if (!url.startsWith('http://') && !url.startsWith('https://')) return false
  await shell.openExternal(url)
  return true
})
// --------------- App Lifecycle ---------------

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

import { useEffect, useCallback } from 'react'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import MarkdownEditor from './components/MarkdownEditor'
import SettingsDialog from './components/SettingsDialog'
import TableDialog from './components/TableDialog'
import ContextMenu from './components/ContextMenu'
import TabBar from './components/TabBar'
import GlobalSearch from './components/GlobalSearch'
import ImageViewer from './components/ImageViewer'
import WelcomePage from "./components/WelcomePage"
import CommandPalette from "./components/CommandPalette"
import { PromptDialog } from './components/PromptDialog'
import { useEditorStore } from './store/editorStore'
import { stats } from './utils/stats'
import { contextMenuBridge } from './editor-plugins/contextMenuBridge'

export default function App() {
  const openFile = useEditorStore((s) => s.openFile)
  const saveFile = useEditorStore((s) => s.saveFile)
  const activeFileName = useEditorStore((s) => s.activeFileName)
  const isDirty = useEditorStore((s) => s.isDirty)
  const showSettings = useEditorStore((s) => s.showSettings)
  const showTableDialog = useEditorStore((s) => s.showTableDialog)
  const closeTableDialog = useEditorStore((s) => s.closeTableDialog)
  const sidebarVisible = useEditorStore((s) => s.sidebarVisible)
  const activeFilePath = useEditorStore((s) => s.activeFilePath)
  const rootFolderPath = useEditorStore((s) => s.rootFolderPath)
  const tabs = useEditorStore((s) => s.tabs)
  const focusMode = useEditorStore((s) => s.focusMode)
  const bumpFileTree = useEditorStore((s) => s.bumpFileTree)
  // Stats on app start

  useEffect(() => {

    stats.onAppStart()

    return () => { stats.onAppQuit() }

  }, [])






  // Refresh file tree when window regains focus (catch external changes)
  useEffect(() => {
    const api = window.electronAPI
    if (!api) return
    const cleanup = api.onWindowFocused(() => {
      bumpFileTree()
    })
    return cleanup
  }, [bumpFileTree])

  // Native menu event listeners
  useEffect(() => {
    const api = window.electronAPI
    if (!api) return
    api.onMenuOpenFile(openFile)
    api.onMenuSaveFile(saveFile)
    api.onPrintTrigger(() => {
      window.print()
    })
    return () => {
      api.removeMenuListeners()
    }
  }, [openFile, saveFile])

  // Window title sync
  useEffect(() => {
    const suffix = isDirty ? ' *' : ''
    document.title = `${activeFileName}${suffix} - Markdown Editor`
  }, [activeFileName, isDirty])


  // Drag and drop file open — capture phase to intercept before ProseMirror
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      const dt = e.dataTransfer
      if (!dt) return
      // Only intercept OS file drops; internal drags (table etc) pass through
      if (dt.types.includes('Files')) {
        e.preventDefault()
        dt.dropEffect = "copy"
      }
    }
    const handleDrop = (e: DragEvent) => {
      const dt = e.dataTransfer
      if (!dt) return
      // Only handle OS file drops; internal drags have no files
      if (!dt.types.includes('Files') || dt.files.length === 0) return
      e.preventDefault()
      e.stopPropagation()
      const file = dt.files[0]
      if (!file) return
      const api = window.electronAPI
      if (!api) return
      const filePath = api.getPathForFile(file)
      if (!filePath) return
      if (!filePath.toLowerCase().endsWith('.md')) return
      const name = filePath.split(/[/\\]/).pop() || "Untitled"
      api.readFile(filePath).then((content) => {
        useEditorStore.getState().loadFileContent(filePath, name, content)
      }).catch((err) => {
        console.error('[DROP] Failed to read file:', err)
      })
    }
    // Capture phase fires BEFORE ProseMirror's own handlers
    window.addEventListener('dragover', handleDragOver, true)
    window.addEventListener('drop', handleDrop, true)
    return () => {
      window.removeEventListener('dragover', handleDragOver, true)
      window.removeEventListener('drop', handleDrop, true)
    }
  }, [])

  const handleTableInsert = (rows: number, cols: number) => {
    const header = '|' + Array(cols).fill(' Header ').join('|') + '|'
    const sep = '|' + Array(cols).fill(' ------ ').join('|') + '|'
    const bodyRow = '|' + Array(cols).fill(' Cell ').join('|') + '|'
    const tableMd = '\n' + header + '\n' + sep + '\n' + Array(Math.max(1, rows - 1)).fill(bodyRow).join('\n') + '\n'
    useEditorStore.getState().insertMarkdown(tableMd)
  }

  // Before unload (Alt+F4 / Cmd+Q)
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  return (
    <div className="app-window">
      <TitleBar />
      {!focusMode && <TabBar />}
      <div className="main-layout">
        {!focusMode && sidebarVisible && <Sidebar />}
        {tabs.length > 0 || activeFilePath ? <MarkdownEditor /> : <WelcomePage />}
      </div>
      {showSettings && <SettingsDialog />}
      {showTableDialog && <TableDialog onInsert={handleTableInsert} onClose={closeTableDialog} />}
      <ContextMenu />
      <PromptDialog />
      <CommandPalette />
      <GlobalSearch />
      <ImageViewer />
    </div>
  )
}





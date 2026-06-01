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
import { PromptDialog } from './components/PromptDialog'
import { useEditorStore } from './store/editorStore'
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
  const loadFileContent = useEditorStore((s) => s.loadFileContent)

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


  // Drag and drop file open
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer) { e.dataTransfer.dropEffect = "copy" }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer?.files?.[0]
    if (!file) return
    const filePath = (file as any).path
    if (!filePath) return
    const name = filePath.split(/[/\\]/).pop() || "Untitled"
    const api = window.electronAPI
    if (!api) return
    api.readFile(filePath).then((content) => {
      useEditorStore.getState().loadFileContent(filePath, name, content)
    })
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
    <div className="app-window" onDragOver={handleDragOver} onDrop={handleDrop}>
      <TitleBar />
      <TabBar />
      <div className="main-layout">
        {sidebarVisible && <Sidebar />}
        <MarkdownEditor />
      </div>
      {showSettings && <SettingsDialog />}
      {showTableDialog && <TableDialog onInsert={handleTableInsert} onClose={closeTableDialog} />}
      <ContextMenu />
      <PromptDialog />
      <GlobalSearch />
      <ImageViewer />
    </div>
  )
}

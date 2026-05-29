import { useEffect } from 'react'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import MarkdownEditor from './components/MarkdownEditor'
import SettingsDialog from './components/SettingsDialog'
import TableDialog from './components/TableDialog'
import ContextMenu from './components/ContextMenu'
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
      <div className="main-layout">
        <Sidebar />
        <MarkdownEditor />
      </div>
      {showSettings && <SettingsDialog />}
      {showTableDialog && <TableDialog onInsert={handleTableInsert} onClose={closeTableDialog} />}
      <ContextMenu />
      <PromptDialog />
    </div>
  )
}

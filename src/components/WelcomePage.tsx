import { useState } from "react"
import { APP_CONFIG } from "../config"
import { useEditorStore, getRecentFiles, removeRecentFile } from "../store/editorStore"
import { FileText, FolderOpen, Clock, BookOpen, Plus } from "lucide-react"

export default function WelcomePage() {
  const recent = getRecentFiles()
  const newFile = useEditorStore((s) => s.newFile)
  const openFile = useEditorStore((s) => s.openFile)
  const openFolder = useEditorStore((s) => s.openFolder)
  const loadFileContent = useEditorStore((s) => s.loadFileContent)

  const [toast, setToast] = useState<string | null>(null)

  const openRecent = async (path: string, name: string) => {
    try {
      const content = await window.electronAPI!.readFile(path)
      useEditorStore.setState({
        activeFilePath: path,
        activeFileName: name,
        _pendingContent: content,
        isDirty: false,
        sourceView: false,
      })
      useEditorStore.getState().openTab(path, name, content)
    } catch {
      removeRecentFile(path)
      setToast(`文件不存在，已从列表中移除：${name}`)
      setTimeout(() => setToast(null), 3000)
    }
  }

  return (
    <div className="welcome-page">
      <div className="welcome-content">
        <div className="welcome-logo">
          <img src="./icon.png" alt={APP_CONFIG.name} style={{ width: 80, height: 80, borderRadius: 18 }} />
        </div>
        <h1 className="welcome-title">{APP_CONFIG.name}</h1>
        <p className="welcome-subtitle">{APP_CONFIG.description}</p>

        <div className="welcome-actions">
          <button className="welcome-btn primary" onClick={newFile}>
            <Plus size={18} /> 新建文档
          </button>
          <button className="welcome-btn" onClick={openFile}>
            <FileText size={18} /> 打开文件
          </button>
          <button className="welcome-btn" onClick={openFolder}>
            <FolderOpen size={18} /> 打开文件夹
          </button>
        </div>

        {recent.length > 0 && (
          <div className="welcome-recent">
            <h3><Clock size={14} /> 最近打开</h3>
            <div className="welcome-recent-list">
              {recent.slice(0, 6).map((f) => (
                <button key={f.path} className="welcome-recent-item" title={f.path}
                  onClick={() => openRecent(f.path, f.name)}>
                  <FileText size={14} />
                  <span>{f.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="welcome-footer">
          <span>Ctrl+Shift+P 打开命令面板</span>
          <span>·</span>
          <span>拖拽 .md 文件快速打开</span>
        </div>
      </div>
      {toast && <div className="welcome-toast">{toast}</div>}
    </div>
  )
}





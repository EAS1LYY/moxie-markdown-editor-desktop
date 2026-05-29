import { useEffect, useState } from 'react'
import FileTree from './FileTree'
import { useEditorStore } from '../store/editorStore'
import { showConfirm } from './PromptDialog'
import type { FileInfo } from '../types/electron'

interface Props {
  hidden: boolean
  onToggle: () => void
}

export default function ExplorerPane({ hidden, onToggle }: Props) {
  const {
    rootFolderPath,
    activeFilePath,
    loadFileContent,
    isDirty,
    saveFile
  } = useEditorStore()

  const [files, setFiles] = useState<FileInfo[]>([])

  useEffect(() => {
    if (rootFolderPath) {
      window.electronAPI?.listDir(rootFolderPath).then(setFiles)
    }
  }, [rootFolderPath])

  const handleSelectFile = async (file: FileInfo) => {
    if (file.isDirectory) return
    // Skip if same file already open
    if (file.path === activeFilePath) return
    // Prompt save if current file is dirty
    if (isDirty) {
      const action = await showConfirm('当前文件有未保存的更改，是否保存后再打开新文件？')
      if (action) {
        await saveFile()
      }
    }
    try {
      const content = await window.electronAPI!.readFile(file.path)
      loadFileContent(file.path, file.name, content)
    } catch {
      // file read error
    }
  }

  const handleToggleFolder = async (folder: FileInfo) => {
    if (folder.children && folder.children.length > 0) return // already loaded
    try {
      const children = await window.electronAPI!.listDir(folder.path)
      setFiles((prev) => updateChildren(prev, folder.path, children))
    } catch {
      // can't read folder
    }
  }

  return (
    <div className={`sidebar-pane${hidden ? ' hidden' : ''}`}>
      <div className="pane-header">
        <span>Explorer</span>
        <button className="pane-toggle-btn" onClick={onToggle}>
          {hidden ? '+' : '−'}
        </button>
      </div>
      <div className="pane-content">
        {rootFolderPath ? (
          <FileTree
            items={files}
            level={0}
            activePath={activeFilePath}
            onSelectFile={handleSelectFile}
            onToggleFolder={handleToggleFolder}
          />
        ) : (
          <div
            style={{
              padding: 20,
              textAlign: 'center',
              color: 'var(--color-muted)',
              fontSize: 13
            }}
          >
            通过菜单 → 打开文件夹 浏览文件
          </div>
        )}
      </div>
    </div>
  )
}

function updateChildren(
  items: FileInfo[],
  targetPath: string,
  children: FileInfo[]
): FileInfo[] {
  return items.map((item) => {
    if (item.path === targetPath) {
      return { ...item, children }
    }
    if (item.children) {
      return { ...item, children: updateChildren(item.children, targetPath, children) }
    }
    return item
  })
}

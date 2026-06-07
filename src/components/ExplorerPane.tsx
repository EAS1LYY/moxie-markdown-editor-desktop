import { useEffect, useState, useCallback } from 'react'
import FileTree from './FileTree'
import { useEditorStore } from '../store/editorStore'
import { showConfirm, showPrompt as showPromptDialog } from './PromptDialog'
import type { FileInfo } from '../types/electron'
import { Star } from 'lucide-react'

interface Props {
  hidden: boolean
  onToggle: () => void
}

export default function ExplorerPane({ hidden, onToggle }: Props) {
  const {
    rootFolderPath,
    fileSort,
    favorites,
    fileTreeVersion,
    activeFilePath,
    toggleFavorite,
    loadFileContent,
    isDirty,
    saveFile
  } = useEditorStore()

  const [files, setFiles] = useState<FileInfo[]>([])
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; item: FileInfo } | null>(null)

  useEffect(() => {
    if (rootFolderPath) {
      window.electronAPI?.listDir(rootFolderPath).then(f => setFiles(sortFiles(f, fileSort)))
    }
  }, [rootFolderPath, fileTreeVersion])

  const refreshFiles = useCallback(() => {
    if (rootFolderPath) {
      window.electronAPI?.listDir(rootFolderPath).then(f => setFiles(sortFiles(f, fileSort)))
    }
  }, [rootFolderPath, fileSort])

  const handleSelectFile = async (file: FileInfo) => {
    if (file.isDirectory) return
    if (!file.name.toLowerCase().endsWith('.md')) return
    if (file.path === activeFilePath) return
    if (isDirty) {
      const action = await showConfirm('当前文件有未保存的更改，是否保存后再打开新文件？')
      if (action) await saveFile()
    }
    try {
      const content = await window.electronAPI!.readFile(file.path)
      loadFileContent(file.path, file.name, content)
    } catch { /* file read error */ }
  }

  const handleToggleFolder = async (folder: FileInfo) => {
    if (folder.children && folder.children.length > 0) return
    try {
      const children = await window.electronAPI!.listDir(folder.path)
      setFiles((prev) => updateChildren(prev, folder.path, children))
    } catch { /* can't read folder */ }
  }

  // --- Right-click context menu ---
  const handleContextMenu = (e: React.MouseEvent, item: FileInfo) => {
    setCtxMenu({ x: e.clientX, y: e.clientY, item })
  }

  useEffect(() => {
    if (!ctxMenu) return
    const close = () => setCtxMenu(null)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [ctxMenu])

  const ctxAction = async (action: string) => {
    if (!ctxMenu) return
    const { item } = ctxMenu
    setCtxMenu(null)
    const api = window.electronAPI
    if (!api) return

    switch (action) {
      case 'open':
        if (!item.isDirectory) handleSelectFile(item)
        break
      case 'newFile': {
        const name = await showPromptDialog('输入文件名（自动添加 .md）：')
        if (name) {
          const parentPath = item.isDirectory ? item.path : item.path.replace(/[/\\][^/\\]+$/, '')
          await api.createFile(parentPath, name)
          refreshFiles()
        }
        break
      }
      case 'newFolder': {
        const name = await showPromptDialog('输入文件夹名：')
        if (name) {
          const parentPath = item.isDirectory ? item.path : item.path.replace(/[/\\][^/\\]+$/, '')
          await api.createFolder(parentPath, name)
          refreshFiles()
        }
        break
      }
      case 'rename': {
        const isOpen = useEditorStore.getState().tabs.some(t => t.path === ctxMenu!.item.path)
        if (isOpen) { alert('该文件正在编辑中，无法重命名。请先关闭该标签页。'); break }
        const name = await showPromptDialog('输入新名称：')
        if (name) {
          const newPath = await api.renameFile(item.path, name)
          if (item.path === activeFilePath) {
            loadFileContent(newPath, name, '')
          }
          refreshFiles()
        }
        break
      }
      case 'delete': {
        const isOpen = useEditorStore.getState().tabs.some(t => t.path === ctxMenu!.item.path)
        if (isOpen) { alert('该文件正在编辑中，无法删除。请先关闭该标签页。'); break }
        const ok = await showConfirm(`确定要删除「${ctxMenu!.item.name}」吗？此操作不可撤销。`)
        if (ok) {
          await api.deleteFile(item.path, item.isDirectory)
          refreshFiles()
        }
        break
      }
      case 'copyPath':
        navigator.clipboard.writeText(item.path)
        break
      case 'reveal':
        api.revealInExplorer(item.path)
        break
    }
  }

  return (
    <div className={`sidebar-pane${hidden ? ' hidden' : ''}`}>
      <div className="pane-header">
        <span>文件</span>
        <button className="pane-toggle-btn" onClick={onToggle}>
          {hidden ? '+' : '−'}
        </button>
      </div>
      <div className="pane-content">
        {favorites.length > 0 && (
          <div className="favorites-section">
            <div className="favorites-header">收藏</div>
            {favorites.map(f => (
              <div key={f} className="tree-item favorite-item" onClick={async () => {
                const name = f.split(/[/\\]/).pop() || ''
                const content = await window.electronAPI!.readFile(f)
                loadFileContent(f, name, content)
              }}>
                <Star size={12} className="favorite-star active" />
                <span className="tree-label">{f.split(/[/\\]/).pop()}</span>
              </div>
            ))}
          </div>
        )}
        {rootFolderPath ? (
          <FileTree
            items={files}
            level={0}
            activePath={activeFilePath}
            onSelectFile={handleSelectFile}
            onToggleFolder={handleToggleFolder}
            onContextMenu={handleContextMenu}
          />
        ) : (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-muted)', fontSize: 13 }}>
            通过菜单 → 打开文件夹 浏览文件
          </div>
        )}
      </div>

      {/* Right-click context menu */}
      {ctxMenu && (
        <div className="file-context-menu" onMouseDown={(e) => e.stopPropagation()}
          style={{ position: 'fixed', left: ctxMenu.x, top: ctxMenu.y, zIndex: 200 }}>
          {!ctxMenu.item.isDirectory && (
            <button className="dropdown-item" onClick={() => ctxAction('open')}>打开</button>
          )}
          <button className="dropdown-item" onClick={() => ctxAction('newFile')}>
            新建文件
          </button>
          <button className="dropdown-item" onClick={() => ctxAction('newFolder')}>
            新建文件夹
          </button>
          <div className="context-menu-separator" />
          <button className="dropdown-item" onClick={() => ctxAction('rename')}>重命名</button>
          <button className="dropdown-item" onClick={() => ctxAction('delete')}
            style={{ color: '#e5534b' }}>删除</button>
          <div className="context-menu-separator" />
          <button className="dropdown-item" onClick={() => ctxAction('copyPath')}>复制路径</button>
          <button className="dropdown-item" onClick={() => ctxAction('reveal')}>在资源管理器中显示</button>
        </div>
      )}
    </div>
  )
}

function sortFiles(items: FileInfo[], mode: "name" | "date"): FileInfo[] {
  const sorted = [...items].sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1
    if (mode === "date") {
      const am = (a as any).mtime || 0
      const bm = (b as any).mtime || 0
      return bm - am
    }
    return a.name.localeCompare(b.name)
  })
  return sorted.map(f => f.children ? { ...f, children: sortFiles(f.children, mode) } : f)
}

function updateChildren(items: FileInfo[], targetPath: string, children: FileInfo[]): FileInfo[] {
  return items.map((item) => {
    if (item.path === targetPath) return { ...item, children }
    if (item.children) return { ...item, children: updateChildren(item.children, targetPath, children) }
    return item
  })
}



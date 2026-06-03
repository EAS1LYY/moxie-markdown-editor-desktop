import { useState } from 'react'
import type { FileInfo } from '../types/electron'

interface Props {
  items: FileInfo[]
  level: number
  activePath: string | null
  onSelectFile: (file: FileInfo) => void
  onToggleFolder: (folder: FileInfo) => void
  onContextMenu: (e: React.MouseEvent, item: FileInfo) => void
}

function FileIcon({ isDirectory, isOpen }: { isDirectory: boolean; isOpen?: boolean }) {
  return (
    <span className="tree-icon">
      {isDirectory ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          {isOpen && <path d="M2 11h20" />}
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      )}
    </span>
  )
}

export default function FileTree({ items, level, activePath, onSelectFile, onToggleFolder, onContextMenu }: Props) {
  return (
    <ul className="file-tree" style={level > 0 ? { paddingLeft: 14 } : undefined}>
      {items.map((item) => (
        <FileTreeItem
          key={item.path}
          item={item}
          level={level}
          activePath={activePath}
          onSelectFile={onSelectFile}
          onToggleFolder={onToggleFolder}
          onContextMenu={onContextMenu}
        />
      ))}
    </ul>
  )
}

function FileTreeItem({ item, level, activePath, onSelectFile, onToggleFolder, onContextMenu }: Omit<Props, 'items'> & { item: FileInfo }) {
  const [expanded, setExpanded] = useState(false)
  const hasChildren = item.isDirectory

  const handleClick = () => {
    if (item.isDirectory) {
      setExpanded(!expanded)
      if (!expanded && (!item.children || item.children.length === 0)) {
        onToggleFolder(item)
      }
    } else {
      onSelectFile(item)
    }
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onContextMenu(e, item)
  }

  return (
    <li>
      <div
        className={`tree-item${activePath === item.path ? ' active' : ''}`}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
      >
        {hasChildren ? (
          <span className={`chevron${expanded ? ' open' : ''}`}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </span>
        ) : (
          <span className="no-chevron" />
        )}
        <FileIcon isDirectory={item.isDirectory} isOpen={expanded && hasChildren} />
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.name}
        </span>
      </div>
      {hasChildren && expanded && item.children && (
        <FileTree
          items={item.children}
          level={level + 1}
          activePath={activePath}
          onSelectFile={onSelectFile}
          onToggleFolder={onToggleFolder}
          onContextMenu={onContextMenu}
        />
      )}
    </li>
  )
}
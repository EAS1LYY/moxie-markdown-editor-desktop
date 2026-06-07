import { useState, useEffect, useRef, useCallback } from "react"
import { useEditorStore, themePresets, applyTheme, getActiveTheme } from "../store/editorStore"
import {
  FileText, FolderOpen, Save, SaveAll, Search, Settings,
  Monitor, SidebarOpen, Eye, EyeOff, Maximize2, Download,
  Sun, Moon, FileCode, BookOpen, Command
} from "lucide-react"

import { getExportThemeCSS } from '../utils/exportTheme'
interface CommandItem {
  id: string
  label: string
  shortcut?: string
  icon: React.ComponentType<{ size?: number }>
  action: () => void
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)

  const showSettings = useEditorStore((s) => s.setShowSettings)
  const toggleSidebar = useEditorStore((s) => s.toggleSidebar)
  const toggleSourceView = useEditorStore((s) => s.toggleSourceView)
  const toggleFocusMode = useEditorStore((s) => s.toggleFocusMode)
  const sidebarVisible = useEditorStore((s) => s.sidebarVisible)
  const sourceView = useEditorStore((s) => s.sourceView)
  const focusMode = useEditorStore((s) => s.focusMode)

  const buildCommands = useCallback((): CommandItem[] => {
    const api = window.electronAPI
    const store = useEditorStore.getState()
    return [
      { id: 'new', label: '新建文件', shortcut: 'Ctrl+N', icon: FileText, action: () => store.newFile() },
      { id: 'open', label: '打开文件', shortcut: 'Ctrl+O', icon: FolderOpen, action: () => store.openFile() },
      { id: 'openFolder', label: '打开文件夹', icon: FolderOpen, action: () => store.openFolder() },
      { id: 'save', label: '保存', shortcut: 'Ctrl+S', icon: Save, action: () => store.saveFile() },
      { id: 'saveAs', label: '另存为', icon: SaveAll, action: () => store.saveFileAs() },
      { id: 'find', label: '查找替换', shortcut: 'Ctrl+F', icon: Search, action: () => { setOpen(false); document.dispatchEvent(new KeyboardEvent('keydown', { ctrlKey: true, key: 'f' })) } },
      { id: 'globalSearch', label: '全局搜索', shortcut: 'Ctrl+Shift+F', icon: Search, action: () => { setOpen(false); store.setShowGlobalSearch(true) } },
      { id: 'sidebar', label: sidebarVisible ? '隐藏侧边栏' : '显示侧边栏', shortcut: 'Ctrl+E', icon: SidebarOpen, action: () => toggleSidebar() },
      { id: 'sourceView', label: sourceView ? '关闭源码视图' : '源码视图', shortcut: 'Ctrl+/', icon: FileCode, action: () => toggleSourceView() },
      { id: 'focusMode', label: focusMode ? '关闭专注模式' : '专注模式', shortcut: 'Ctrl+Shift+P', icon: Maximize2, action: () => toggleFocusMode() },
      { id: 'settings', label: '设置', shortcut: 'Ctrl+,', icon: Settings, action: () => showSettings(true) },
      { id: 'theme', label: '切换主题', icon: Monitor, action: () => {
        const themes = themePresets.map(t => t.name)
        const idx = themes.indexOf(getActiveTheme())
        applyTheme(themes[(idx + 1) % themes.length])
      }},
      { id: 'exportHtml', label: '导出 HTML', icon: Download, action: () => {
        const pm = document.querySelector('.ProseMirror') as HTMLElement | null
        api?.exportHtml(pm ? pm.innerHTML : store.getMarkdown(), getExportThemeCSS())
      }},
      { id: 'exportPdf', label: '导出 PDF', icon: BookOpen, action: () => api?.exportPdf() },
      { id: 'exportImage', label: '导出图片', icon: Download, action: () => api?.exportImage() },
      { id: 'exportWord', label: '导出 Word', icon: Download, action: () => {
        const pm = document.querySelector('.ProseMirror') as HTMLElement | null
        api?.exportWord(pm ? pm.innerHTML : store.getMarkdown(), getExportThemeCSS())
      }},
    ]
  }, [sidebarVisible, sourceView, focusMode])

  // Global shortcut: Ctrl+Shift+P
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'P') {
        e.preventDefault()
        e.stopPropagation()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Focus input on open
  useEffect(() => {
    if (open) {
      setQuery("")
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  const commands = buildCommands()
  const filtered = query
    ? commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase()))
    : commands

  // Clamp selected index
  const safeIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1))

  const executeCommand = (cmd: CommandItem) => {
    setOpen(false)
    cmd.action()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(i => Math.min(i + 1, filtered.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(i => Math.max(0, i - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (filtered[safeIndex]) executeCommand(filtered[safeIndex]) }
    else if (e.key === 'Escape') { setOpen(false) }
  }

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) setOpen(false)
  }

  if (!open) return null

  return (
    <div ref={overlayRef} className="command-palette-overlay" onClick={handleOverlayClick}>
      <div className="command-palette" onKeyDown={handleKeyDown}>
        <div className="cp-input-row">
          <Command size={16} style={{ marginLeft: 8, opacity: 0.5, flexShrink: 0 }} />
          <input
            ref={inputRef}
            className="cp-input"
            placeholder="输入命令名称搜索..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0) }}
          />
        </div>
        <div className="cp-list">
          {filtered.map((cmd, i) => {
            const Icon = cmd.icon
            return (
              <div
                key={cmd.id}
                className={`cp-item${i === safeIndex ? ' active' : ''}`}
                onClick={() => executeCommand(cmd)}
                onMouseEnter={() => setSelectedIndex(i)}
              >
                <Icon size={16} />
                <span className="cp-label">{cmd.label}</span>
                {cmd.shortcut && <span className="cp-shortcut">{cmd.shortcut}</span>}
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div className="cp-empty">未找到匹配的命令</div>
          )}
        </div>
      </div>
    </div>
  )
}
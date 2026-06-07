import { useState, useRef, useEffect } from 'react'
import { useEditorStore, getActiveTheme, applyTheme, themePresets, getRecentFiles, getThemeMode, setThemeMode } from '../store/editorStore'
import { getExportThemeCSS } from '../utils/exportTheme'

export default function TitleBarDropdown() {
  const [open, setOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [recentOpen, setRecentOpen] = useState(false)
  const recentTimeout = useRef<ReturnType<typeof setTimeout>>(undefined)
  const btnRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const exportTimeout = useRef<ReturnType<typeof setTimeout>>(undefined)

  const sidebarVisible = useEditorStore((s) => s.sidebarVisible)
  const sourceView = useEditorStore((s) => s.sourceView)
  const focusMode = useEditorStore((s) => s.focusMode)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (btnRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setOpen(false); setExportOpen(false); setRecentOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const cycleTheme = () => {
    const themes = themePresets.map((t) => t.name)
    const currentIdx = themes.indexOf(getActiveTheme())
    const next = themes[(currentIdx + 1) % themes.length]
    applyTheme(next)
  }

  const currentThemeLabel = () => {
    const t = themePresets.find((p) => p.name === getActiveTheme())
    return t?.label || '主题'
  }

  const getRenderedHtml = (): string => {
    const pm = document.querySelector('.ProseMirror') as HTMLElement | null
    if (pm) return pm.innerHTML
    return useEditorStore.getState().getMarkdown()
  }
  const buildTOC = (): string => {
    const pm = document.querySelector('.ProseMirror') as HTMLElement | null
    if (!pm) return ''
    const hs = pm.querySelectorAll('h1, h2, h3')
    if (hs.length === 0) return ''
    let toc = '<nav class="export-toc"><h2>目录</h2><ul>'
    hs.forEach((h) => {
      const level = parseInt(h.tagName.substring(1))
      const text = h.textContent?.trim() || ''
      const id = h.id || ''
      if (!h.id) {
        const newId = `toc-${Math.random().toString(36).slice(2, 8)}`
        h.id = newId
        toc += `<li class="toc-level-${level}"><a href="#${newId}">${text}</a></li>`
      } else {
        toc += `<li class="toc-level-${level}"><a href="#${id}">${text}</a></li>`
      }
    })
    toc += '</ul></nav>'
    return toc
  }
  const getExportBodyHtml = (): string => buildTOC() + getRenderedHtml()

  const handleExportHtml = () => { setOpen(false); window.electronAPI?.exportHtml(getExportBodyHtml(), getExportThemeCSS()) }
  const handleExportPdf = () => { setOpen(false); window.electronAPI?.exportPdf() }
  const handleExportImage = () => { setOpen(false); window.electronAPI?.exportImage() }
  const handleExportWord = () => { setOpen(false); window.electronAPI?.exportWord(getExportBodyHtml(), getExportThemeCSS()) }

  const handleOpenRecent = async (filePath: string, fileName: string) => {
    setOpen(false)
    try {
      const content = await window.electronAPI!.readFile(filePath)
      useEditorStore.getState().loadFileContent(filePath, fileName, content)
    } catch {}
  }

  const itemClass = (extra = '') => `dropdown-item${extra ? ' ' + extra : ''}`
  const recent = getRecentFiles()
  const themeMode = getThemeMode()

  return (
    <div className="dropdown-wrapper">
      <button className="toolbar-btn" ref={btnRef} onClick={() => setOpen(!open)}>
        菜单
      </button>
      {open && (
        <div className="dropdown-panel" ref={panelRef}>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().openFile() }}>打开文件</button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().openFolder() }}>打开文件夹</button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().newFile() }}>新建</button>
          <button className={itemClass()} onClick={() => { setOpen(false); window.electronAPI?.newWindow() }}>新建窗口</button>
          <div className="context-menu-separator" />
          {recent.length > 0 && (
            <div
              className="submenu-container"
              onMouseEnter={() => { clearTimeout(recentTimeout.current); setRecentOpen(true) }}
              onMouseLeave={() => { recentTimeout.current = setTimeout(() => setRecentOpen(false), 200) }}
            >
              <button className={itemClass()}>最近打开文件 &#9656;</button>
              {recentOpen && (
                <div className="submenu-panel" onMouseEnter={() => { clearTimeout(recentTimeout.current); setRecentOpen(true) }}>
                  {recent.slice(0, 10).map((f) => (
                    <button key={f.path} className={itemClass()} title={f.path} onClick={() => handleOpenRecent(f.path, f.name)}>
                      {f.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="context-menu-separator" />
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().saveFile() }}>保存</button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().saveFileAs() }}>另存为</button>
          <div className="context-menu-separator" />
          <div
            className="submenu-container"
            onMouseEnter={() => { clearTimeout(exportTimeout.current); setExportOpen(true) }}
            onMouseLeave={() => { exportTimeout.current = setTimeout(() => setExportOpen(false), 200) }}
          >
            <button className={itemClass()}>导出</button>
            {exportOpen && (
              <div className="submenu-panel" onMouseEnter={() => { clearTimeout(exportTimeout.current); setExportOpen(true) }}>
                <button className={itemClass()} onClick={handleExportPdf}>PDF</button>
                <button className={itemClass()} onClick={handleExportHtml}>HTML</button>
                <button className={itemClass()} onClick={handleExportImage}>图片</button>
                <button className={itemClass()} onClick={handleExportWord}>Word</button>
              </div>
            )}
          </div>
          <div className="context-menu-separator" />
          <button className={itemClass()} onClick={() => { setOpen(false); cycleTheme() }}>
            主题: {currentThemeLabel()}
          </button>
          <button className={itemClass()} onClick={() => { setOpen(false); setThemeMode(themeMode === "auto" ? "manual" : "auto") }}>
            自动主题: {themeMode === "auto" ? "开" : "关"}
          </button>
          <div className="context-menu-separator" />
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().toggleSidebar() }}>
            侧边栏: {sidebarVisible ? '显示' : '隐藏'}
          </button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().toggleSourceView() }}>
            源码视图: {sourceView ? '开' : '关'}
          </button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().toggleFocusMode() }}>
            专注模式: {focusMode ? '开' : '关'}
          </button>
          <div className="context-menu-separator" />
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().setShowSettings(true) }}>设置</button>
        </div>
      )}
    </div>
  )
}

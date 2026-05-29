import { useState, useRef, useEffect } from 'react'
import { useEditorStore, getActiveTheme, applyTheme, themePresets } from '../store/editorStore'

export default function TitleBarDropdown() {
  const [open, setOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const exportTimeout = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (btnRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setOpen(false)
      setExportOpen(false)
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

  // Get rendered HTML from the ProseMirror editor
  const getRenderedHtml = (): string => {
    const pm = document.querySelector('.ProseMirror') as HTMLElement | null
    if (pm) return pm.innerHTML
    // Fallback: get raw markdown
    return useEditorStore.getState().getMarkdown()
  }

  // Build the full HTML body with wrapper matching editor style
  const getExportBodyHtml = (): string => {
    const rendered = getRenderedHtml()
    return rendered
  }

  const handleExportHtml = () => {
    setOpen(false)
    const bodyHtml = getExportBodyHtml()
    window.electronAPI?.exportHtml(bodyHtml)
  }

  const handleExportPdf = () => {
    setOpen(false)
    window.electronAPI?.exportPdf()
  }

  const handleExportImage = () => {
    setOpen(false)
    window.electronAPI?.exportImage()
  }

  const handleExportWord = () => {
    setOpen(false)
    const bodyHtml = getExportBodyHtml()
    window.electronAPI?.exportWord(bodyHtml)
  }

  const itemClass = (extra = '') =>
    `dropdown-item${extra ? ' ' + extra : ''}`

  return (
    <div className="dropdown-wrapper">
      <button className="toolbar-btn" ref={btnRef} onClick={() => setOpen(!open)}>
        菜单 ▾
      </button>
      {open && (
        <div className="dropdown-panel" ref={panelRef}>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().openFile() }}>
            打开文件
          </button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().openFolder() }}>
            打开文件夹
          </button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().newFile() }}>
            新建
          </button>
          <button className={itemClass()} onClick={() => { setOpen(false); window.electronAPI?.newWindow() }}>
            新建窗口
          </button>
          <div className="context-menu-separator" />
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().saveFile() }}>
            保存
          </button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().saveFileAs() }}>
            另存为
          </button>
          <div className="context-menu-separator" />
          <div
            className="submenu-container"
            onMouseEnter={() => {
              clearTimeout(exportTimeout.current)
              setExportOpen(true)
            }}
            onMouseLeave={() => {
              exportTimeout.current = setTimeout(() => setExportOpen(false), 200)
            }}
          >
            <button className={itemClass()}>
              导出 ▸
            </button>
            {exportOpen && (
              <div
                className="submenu-panel"
                onMouseEnter={() => {
                  clearTimeout(exportTimeout.current)
                  setExportOpen(true)
                }}
              >
                <button className={itemClass()} onClick={handleExportPdf}>PDF</button>
                <button className={itemClass()} onClick={handleExportHtml}>HTML</button>
                <button className={itemClass()} onClick={handleExportImage}>图像</button>
                <button className={itemClass()} onClick={handleExportWord}>Word</button>
              </div>
            )}
          </div>
          <div className="context-menu-separator" />
          <button className={itemClass()} onClick={() => { setOpen(false); cycleTheme() }}>
            主题: {currentThemeLabel()}
          </button>
          <button className={itemClass()} onClick={() => { setOpen(false); useEditorStore.getState().setShowSettings(true) }}>
            设置
          </button>
        </div>
      )}
    </div>
  )
}

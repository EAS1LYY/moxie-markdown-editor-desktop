import { useState, useRef, useEffect } from "react"
import { useEditorStore, type TabInfo } from "../store/editorStore"

export default function TabBar() {
  const tabs = useEditorStore(s => s.tabs)
  const activeTabIndex = useEditorStore(s => s.activeTabIndex)
  const closeTab = useEditorStore(s => s.closeTab)
  const features = useEditorStore(s => s.features)

  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; index: number; submenu: string | null } | null>(null)
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null)
  const [renameInput, setRenameInput] = useState<{ index: number; value: string } | null>(null)
  const [closeConfirm, setCloseConfirm] = useState<{ message: string; onConfirm: () => void } | null>(null)

  useEffect(() => {
    if (!ctxMenu) return
    const close = () => setCtxMenu(null)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [ctxMenu])

  const dragFrom = useRef<number | null>(null)
  const renameRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (renameInput) {
      setTimeout(() => renameRef.current?.focus(), 0)
    }
  }, [renameInput])

  // Early return after all hooks
  if (!features.tabBarEnabled || tabs.length === 0) return null

  const api = window.electronAPI
  const store = useEditorStore.getState()

  // Check dirty tabs and possibly show confirm
  const withCloseConfirm = (indices: number[], action: () => void) => {
    const dirtyNames = indices
      .map(i => tabs[i])
      .filter(t => t && t.isDirty)
      .map(t => t.name)
    if (dirtyNames.length === 0) {
      action()
    } else {
      const names = dirtyNames.length > 3
        ? dirtyNames.slice(0, 3).join(', ') + ` 等 ${dirtyNames.length} 个`
        : dirtyNames.join(', ')
      setCloseConfirm({
        message: `"${names}" 有未保存的修改，确定关闭吗？`,
        onConfirm: action
      })
    }
  }

  const handleCloseSingle = (index: number) => {
    const tab = tabs[index]
    if (!tab) return
    if (tab.isDirty) {
      setCloseConfirm({
        message: `"${tab.name}" 有未保存的修改，确定关闭吗？`,
        onConfirm: () => closeTab(index)
      })
    } else {
      closeTab(index)
    }
  }

  const ctxAction = async (action: string, index: number) => {
    const tab = tabs[index]
    if (!tab) return
    setCtxMenu(null)

    switch (action) {
      case 'close':
        handleCloseSingle(index)
        break
      case 'closeOthers': {
        const toClose: number[] = []
        tabs.forEach((_t, i) => { if (i !== index) toClose.push(i) })
        withCloseConfirm(toClose, () => {
          toClose.sort((a, b) => b - a).forEach(i => store.closeTab(i))
        })
        break
      }
      case 'closeAll': {
        const indices = tabs.map((_, i) => i)
        withCloseConfirm(indices, () => {
          for (let i = store.tabs.length - 1; i >= 0; i--) store.closeTab(i)
        })
        break
      }
      case 'closeUnmodified':
        for (let i = store.tabs.length - 1; i >= 0; i--) {
          if (!store.tabs[i].isDirty) store.closeTab(i)
        }
        break
      case 'closeLeft': {
        const toClose: number[] = []
        for (let i = index - 1; i >= 0; i--) toClose.push(i)
        withCloseConfirm(toClose, () => {
          toClose.sort((a, b) => b - a).forEach(i => store.closeTab(i))
        })
        break
      }
      case 'copyPath':
        if (tab.path) navigator.clipboard.writeText(tab.path)
        break
      case 'copyRef':
        if (tab.path) navigator.clipboard.writeText('[' + tab.name + '](' + tab.path + ')')
        break
      case 'reveal':
        if (tab.path) api?.revealInExplorer(tab.path)
        break
      case 'showRename':
        setRenameInput({ index, value: tab.name })
        break
      case 'rename': {
        if (!tab.path) { setRenameInput(null); break }
        const name = renameInput?.value || tab.name
        setRenameInput(null)
        if (name && api) {
          const newPath = await api.renameFile(tab.path, name)
          store.renameTab(index, newPath, name)
        }
        break
      }
    }
  }

  const handleRenameKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Enter') {
      ctxAction('rename', index)
    } else if (e.key === 'Escape') {
      setRenameInput(null)
    }
  }

  const handleDragStart = (e: React.DragEvent, index: number) => {
    dragFrom.current = index
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (dragFrom.current !== null && dragFrom.current !== index) {
      setDrag({ from: dragFrom.current, to: index })
    }
  }

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    const from = dragFrom.current
    dragFrom.current = null
    setDrag(null)
    if (from === null || from === index) return
    const store = useEditorStore.getState()
    const newTabs = [...store.tabs]
    const [moved] = newTabs.splice(from, 1)
    newTabs.splice(index, 0, moved)
    const newActive = store.activeTabIndex === from ? index
      : store.activeTabIndex > from && store.activeTabIndex <= index ? store.activeTabIndex - 1
      : store.activeTabIndex < from && store.activeTabIndex >= index ? store.activeTabIndex + 1
      : store.activeTabIndex
    store.reorderTabs(newTabs, newActive)
  }

  const handleDragEnd = () => {
    dragFrom.current = null
    setDrag(null)
  }

  return (
    <div className="tab-bar">
      {tabs.map((t, i) => {
        const isDragOver = drag?.to === i
        const isRenaming = renameInput?.index === i
        return (
          <div
            key={i}
            className={'tab-item' + (i === activeTabIndex ? ' active' : '') + (isDragOver ? ' drag-over' : '')}
            draggable={!isRenaming}
            onDragStart={(e) => handleDragStart(e, i)}
            onDragOver={(e) => handleDragOver(e, i)}
            onDrop={(e) => handleDrop(e, i)}
            onDragEnd={handleDragEnd}
            onContextMenu={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setCtxMenu({ x: e.clientX, y: e.clientY, index: i, submenu: null })
            }}
          >
            {isRenaming ? (
              <input
                ref={renameRef}
                className="tab-rename-input"
                value={renameInput!.value}
                onChange={(e) => setRenameInput({ index: i, value: e.target.value })}
                onKeyDown={(e) => handleRenameKeyDown(e, i)}
                onBlur={() => setRenameInput(null)}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <>
                <span className="tab-name" onClick={() => {
                  useEditorStore.getState().switchToTab(i)
                }} title={t.path || t.name}>
                  {t.isDirty && <span className="tab-dirty">*</span>}
                  {t.name}
                </span>
                <button className="tab-close" onClick={(e) => { e.stopPropagation(); handleCloseSingle(i) }}>&times;</button>
              </>
            )}
          </div>
        )
      })}

      {ctxMenu && (
        <div className="file-context-menu" style={{ position: 'fixed', left: ctxMenu.x, top: ctxMenu.y, zIndex: 300 }}
          onMouseDown={(e) => e.stopPropagation()}>
          <button className="dropdown-item" onClick={() => ctxAction('close', ctxMenu.index)}>关闭</button>
          <button className="dropdown-item" onClick={() => ctxAction('closeOthers', ctxMenu.index)}>关闭其他标签页</button>
          <button className="dropdown-item" onClick={() => ctxAction('closeAll', ctxMenu.index)}>关闭所有标签页</button>
          <button className="dropdown-item" onClick={() => ctxAction('closeUnmodified', ctxMenu.index)}>关闭未修改标签页</button>
          <button className="dropdown-item" onClick={() => ctxAction('closeLeft', ctxMenu.index)}>关闭左侧标签页</button>
          <div className="context-menu-separator" />
          <button className="dropdown-item" onClick={() => ctxAction('copyPath', ctxMenu.index)}>复制路径</button>
          <button className="dropdown-item" onClick={() => ctxAction('copyRef', ctxMenu.index)}>复制引用</button>
          <div className="context-menu-separator" />
          <div className="submenu-container"
            onMouseEnter={() => setCtxMenu({ ...ctxMenu, submenu: 'reveal' })}
            onMouseLeave={() => setCtxMenu({ ...ctxMenu, submenu: null })}>
            <button className="dropdown-item" onClick={() => setCtxMenu({ ...ctxMenu, submenu: ctxMenu.submenu === 'reveal' ? null : 'reveal' })}>
              打开于 ▸
            </button>
            {ctxMenu.submenu === 'reveal' && (
              <div className="submenu-panel" style={{ position: 'absolute', left: '100%', top: 0 }}>
                <button className="dropdown-item" onClick={() => ctxAction('reveal', ctxMenu.index)}>资源管理器</button>
              </div>
            )}
          </div>
          <button className="dropdown-item" onClick={() => ctxAction('showRename', ctxMenu.index)}>重命名文件</button>
        </div>
      )}

      {closeConfirm && (
        <div className="confirm-dialog-overlay" onClick={() => setCloseConfirm(null)}>
          <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <p>{closeConfirm.message}</p>
            <div className="confirm-dialog-actions">
              <button className="confirm-dialog-btn primary" onClick={() => {
                setCloseConfirm(null)
                closeConfirm.onConfirm()
              }}>确定</button>
              <button className="confirm-dialog-btn" onClick={() => setCloseConfirm(null)}>取消</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

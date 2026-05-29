import { useEffect, useState, useRef } from 'react'
import { contextMenuBridge } from '../editor-plugins/contextMenuBridge'
import {
  addRowBefore, addRowAfter, deleteRow,
  addColumnBefore, addColumnAfter, deleteColumn, deleteTable
} from 'prosemirror-tables'

export default function TableToolbar() {
  const [visible, setVisible] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const toolbarRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const editor = document.querySelector('.editor-wrapper')
    if (!editor) return

    const checkTable = () => {
      const view = contextMenuBridge.getView()
      if (!view) return
      const { selection } = view.state
      // Check if selection is inside a table
      const $head = selection.$head
      let inTable = false
      for (let d = $head.depth; d > 0; d--) {
        if ($head.node(d).type.name === 'table') {
          inTable = true
          break
        }
      }
      if (!inTable) {
        setVisible(false)
        return
      }
      // Find the table DOM element
      const { from } = selection
      const domAtPos = view.domAtPos.bind(view)
      try {
        const { node, offset } = domAtPos(from)
        const tableEl = (node as HTMLElement).closest?.('table') as HTMLElement
        if (tableEl) {
          const rect = tableEl.getBoundingClientRect()
          const wrapper = document.querySelector('.editor-wrapper')
          if (wrapper) {
            const wRect = wrapper.getBoundingClientRect()
            setPos({
              top: rect.top - wRect.top + wrapper.scrollTop - 34,
              left: rect.left - wRect.left + wrapper.scrollLeft
            })
            setVisible(true)
          }
        }
      } catch {
        setVisible(false)
      }
    }

    const observer = new MutationObserver(() => setTimeout(checkTable, 100))
    observer.observe(editor, { childList: true, subtree: true, characterData: true })

    document.addEventListener('selectionchange', checkTable)
    return () => {
      observer.disconnect()
      document.removeEventListener('selectionchange', checkTable)
    }
  }, [])

  const runCmd = (cmd: (state: any, dispatch?: any) => boolean) => {
    const view = contextMenuBridge.getView()
    if (!view) return
    cmd(view.state, view.dispatch)
    view.focus()
  }

  if (!visible) return null

  return (
    <div className="table-toolbar" ref={toolbarRef} style={{ top: pos.top, left: pos.left }}>
      <button onClick={() => runCmd(addRowBefore)} title="上方添加行">+↑</button>
      <button onClick={() => runCmd(addRowAfter)} title="下方添加行">+↓</button>
      <button onClick={() => runCmd(deleteRow)} title="删除行">-行</button>
      <span className="table-tb-sep" />
      <button onClick={() => runCmd(addColumnBefore)} title="左侧添加列">+←</button>
      <button onClick={() => runCmd(addColumnAfter)} title="右侧添加列">+→</button>
      <button onClick={() => runCmd(deleteColumn)} title="删除列">-列</button>
      <span className="table-tb-sep" />
      <button onClick={() => runCmd(deleteTable)} title="删除表格">×表</button>
    </div>
  )
}

import { useEffect, useState, useCallback, useRef } from "react"
import {
  Bold, Italic, Code, Link, Quote, List, ListOrdered,
  Heading1, Heading2, Heading3, CheckSquare, Table
} from "lucide-react"
import { contextMenuBridge } from "../editor-plugins/contextMenuBridge"
import { showPrompt } from "./PromptDialog"
import { useEditorStore } from "../store/editorStore"
import { toggleMark, setBlockType, wrapIn } from "@milkdown/kit/prose/commands"
import { wrapInList } from "@milkdown/kit/prose/schema-list"
import { findParentNodeType } from "@milkdown/kit/prose"

export default function FloatingToolbar() {
  const floatingToolbarEnabled = useEditorStore((s) => s.features.floatingToolbarEnabled)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [visible, setVisible] = useState(false)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const hideTimeout = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    const checkSelection = () => {
      const view = contextMenuBridge.getView()
      if (!view) return
      const { selection } = view.state
      if (selection.empty) {
        clearTimeout(hideTimeout.current)
        hideTimeout.current = setTimeout(() => setVisible(false), 400)
        return
      }
      clearTimeout(hideTimeout.current)
      const { from, to } = selection
      const start = view.coordsAtPos(from)
      const end = view.coordsAtPos(to)
      const editorEl = view.dom.closest(".editor-wrapper") as HTMLElement | null
      if (!editorEl) return
      const editorRect = editorEl.getBoundingClientRect()
      const centerX = (start.left + end.right) / 2
      // Use actual toolbar width if available, otherwise estimate ~420px for 12 buttons
      const toolbarW = toolbarRef.current?.offsetWidth || 420
      const halfW = toolbarW / 2
      const clampedX = Math.max(editorRect.left + halfW + 8, Math.min(centerX, editorRect.right - halfW - 8))
      setPos({ x: clampedX, y: start.top - 10 })
      setVisible(true)
    }

    let rafId = 0
    const onSelectionChange = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(checkSelection)
    }
    document.addEventListener("selectionchange", onSelectionChange)
    document.addEventListener("mouseup", onSelectionChange)
    return () => {
      document.removeEventListener("selectionchange", onSelectionChange)
      document.removeEventListener("mouseup", onSelectionChange)
      cancelAnimationFrame(rafId)
    }
  }, [])

  const execute = useCallback((action: string) => {
    const view = contextMenuBridge.getView()
    if (!view) return
    view.focus()
    const { state, dispatch } = view
    const { schema } = state
    const run = (cmd: any) => { cmd(view.state, dispatch); view.focus() }

    switch (action) {
      case "bold":
        if (schema.marks.strong) run(toggleMark(schema.marks.strong)); break
      case "italic": {
        const mark = schema.marks.emphasis || schema.marks.em
        if (mark) run(toggleMark(mark)); break
      }
      case "code": {
        const codeMark = schema.marks.inlineCode || schema.marks.code
        if (codeMark) {
          const { from, to } = state.selection
          if (from !== to) {
            const has = state.doc.rangeHasMark(from, to, codeMark)
            const tr = state.tr
            if (has) tr.removeMark(from, to, codeMark)
            else tr.addMark(from, to, codeMark.create())
            dispatch(tr)
          }
        }
        break
      }
      case "link": {
        showPrompt("输入链接 URL:").then((url) => {
          if (url && schema.marks.link) {
            const v = contextMenuBridge.getView()
            if (v) {
              const s = v.state
              v.dispatch(s.tr.addMark(s.selection.from, s.selection.to,
                schema.marks.link.create({ href: url })))
              v.focus()
            }
          }
        })
        break
      }
      case "quote":
        if (schema.nodes.blockquote) run(wrapIn(schema.nodes.blockquote)); break
      case "bulletList":
        if (schema.nodes.bullet_list) run(wrapInList(schema.nodes.bullet_list)); break
      case "orderedList":
        if (schema.nodes.ordered_list) run(wrapInList(schema.nodes.ordered_list)); break
      case "taskList": {
        const { list_item, bullet_list, paragraph } = schema.nodes
        if (!list_item || !bullet_list) break
        const { $from } = state.selection
        const parentListItem = findParentNodeType($from, list_item)
        if (parentListItem) {
          const pos = parentListItem.pos
          const node = parentListItem.node
          const tr = state.tr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            checked: node.attrs.checked == null ? true : !node.attrs.checked
          })
          dispatch(tr)
        } else {
          const content = state.selection.empty
            ? paragraph?.create() || state.doc.slice(state.selection.from, state.selection.to).content
            : state.doc.slice(state.selection.from, state.selection.to).content
          const item = list_item.create({ checked: true }, content)
          const list = bullet_list.create({}, item)
          dispatch(state.tr.replaceRangeWith(state.selection.from, state.selection.to, list))
        }
        break
      }
      case "heading1":
        if (schema.nodes.heading) run(setBlockType(schema.nodes.heading, { level: 1 })); break
      case "heading2":
        if (schema.nodes.heading) run(setBlockType(schema.nodes.heading, { level: 2 })); break
      case "heading3":
        if (schema.nodes.heading) run(setBlockType(schema.nodes.heading, { level: 3 })); break
      case "table":
        useEditorStore.getState().openTableDialog(); break
    }
  }, [])

  if (!floatingToolbarEnabled || !visible || !pos) return null

  const buttons = [
    { action: "bold", Icon: Bold, label: "粗体" },
    { action: "italic", Icon: Italic, label: "斜体" },
    { action: "code", Icon: Code, label: "行内代码" },
    { action: "link", Icon: Link, label: "链接" },
    { action: "quote", Icon: Quote, label: "引用" },
    { action: "bulletList", Icon: List, label: "无序列表" },
    { action: "orderedList", Icon: ListOrdered, label: "有序列表" },
    { action: "taskList", Icon: CheckSquare, label: "任务列表" },
    { action: "heading1", Icon: Heading1, label: "一级标题" },
    { action: "heading2", Icon: Heading2, label: "二级标题" },
    { action: "heading3", Icon: Heading3, label: "三级标题" },
    { action: "table", Icon: Table, label: "表格" },
  ]

  return (
    <div ref={toolbarRef} className="floating-toolbar"
      style={{ left: pos.x, top: pos.y, transform: "translate(-50%, -100%)" }}>
      {buttons.map(({ action, Icon, label }) => (
        <button key={action} className="ft-btn" onClick={() => execute(action)} title={label}>
          <Icon size={16} />
        </button>
      ))}
    </div>
  )
}
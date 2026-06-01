import { useEffect, useState, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  Copy, Scissors, Trash2, Bold, Italic, Code, Link, Quote,
  List, ListOrdered, CheckSquare, Heading1, Heading2, Heading3,
  Heading4, Heading5, Heading6, MinusSquare, Table, Braces, Image
} from 'lucide-react'
import { contextMenuBridge, type MenuAction, type MenuState } from '../editor-plugins/contextMenuBridge'
import { useEditorStore } from '../store/editorStore'
import { toggleMark, setBlockType, wrapIn } from '@milkdown/kit/prose/commands'
import { wrapInList } from '@milkdown/kit/prose/schema-list'
import { findParentNodeType } from '@milkdown/kit/prose'
import { insert } from '@milkdown/kit/utils'
import { showPrompt } from './PromptDialog'

export default function ContextMenu() {
  const [state, setState] = useState<MenuState>({ visible: false, x: 0, y: 0 })
  const [submenu, setSubmenu] = useState<'paragraph' | 'insert' | 'codelang' | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return contextMenuBridge.onStateChange(setState)
  }, [])

  useEffect(() => {
    if (!state.visible) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as HTMLElement)) return
      contextMenuBridge.hide()
      setSubmenu(null)
    }
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        contextMenuBridge.hide()
        setSubmenu(null)
      }
    }
    const id = setTimeout(() => {
      document.addEventListener('mousedown', handler)
      document.addEventListener('keydown', keyHandler)
    }, 0)
    return () => {
      clearTimeout(id)
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', keyHandler)
    }
  }, [state.visible])

  // Detect if cursor is inside a code block
  const getCodeBlockInfo = (): { pos: number; lang: string } | null => {
    const view = contextMenuBridge.getView()
    if (!view) return null
    const { $from } = view.state.selection
    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d)
      if (node.type.name === 'code_block') {
        return { pos: $from.start(d), lang: node.attrs?.language || '' }
      }
    }
    return null
  }

  const execute = useCallback((action: MenuAction) => {
    const view = contextMenuBridge.getView()
    const ctx = contextMenuBridge.getCtx()
    if (!view || !ctx) return

    // Refocus editor first so commands target the correct selection
    view.focus()

    const { state: editorState, dispatch } = view
    const { schema } = editorState
    const { selection } = editorState
    const hasSelection = !selection.empty

    const run = (cmd: (s: typeof editorState, d?: typeof dispatch) => boolean) => {
      cmd(view.state, dispatch)
      view.focus()
    }

    // Handle code language setting
    if (typeof action === 'object' && action.type === 'codeLang') {
      const info = getCodeBlockInfo()
      if (info) {
        const tr = view.state.tr
        const node = view.state.doc.nodeAt(info.pos)
        if (node && node.type.name === 'code_block') {
          dispatch(tr.setNodeMarkup(info.pos, undefined, {
            ...node.attrs,
            language: action.lang || null
          }))
        }
      }
      contextMenuBridge.hide()
      setSubmenu(null)
      return
    }

    switch (action) {
      case 'copy':
        document.execCommand('copy')
        break
      case 'cut':
        document.execCommand('cut')
        break
      case 'delete': {
        const { from, to } = view.state.selection
        if (from !== to) {
          dispatch(view.state.tr.delete(from, to))
        }
        break
      }
      case 'bold':
        if (schema.marks.strong) run(toggleMark(schema.marks.strong))
        break
      case 'italic': {
        const emMark = schema.marks.emphasis || schema.marks.em
        if (emMark) run(toggleMark(emMark))
        break
      }
      case 'inlineCode': {
        // Find the code mark by trying multiple possible names
        let codeMark = schema.marks.code || schema.marks['inline_code'] || schema.marks['code_mark']
        if (!codeMark) {
          // Search for any mark name containing 'code'
          const found = Object.keys(schema.marks).find(
            (k) => k.toLowerCase().includes('code')
          )
          if (found) codeMark = schema.marks[found]
        }
        if (!codeMark) break

        const { from, to } = view.state.selection
        if (from !== to) {
          // Directly apply or remove the code mark on selection
          const hasCode = view.state.doc.rangeHasMark(from, to, codeMark)
          const tr = view.state.tr
          if (hasCode) {
            tr.removeMark(from, to, codeMark)
          } else {
            tr.addMark(from, to, codeMark.create())
          }
          dispatch(tr)
          view.focus()
        } else {
          // No selection: toggle stored mark for subsequent typing
          run(toggleMark(codeMark))
        }
        break
      }
      case 'link': {
        const linkMark = schema.marks.link || schema.marks['link']
        if (!linkMark) break
        const handleLink = async () => {
          if (!hasSelection) {
            const text = await showPrompt('输入链接文字:')
            if (!text) return
            const url = await showPrompt('输入链接 URL:')
            if (!url) return
            const textNode = schema.text(text)
            dispatch(view.state.tr.replaceSelectionWith(textNode))
            view.focus()
            setTimeout(() => {
              const newState = view.state
              const linkTr = newState.tr
              const $pos = newState.selection.$from
              const from = $pos.pos - text.length
              const to = $pos.pos
              linkTr.addMark(from, to, linkMark.create({ href: url }))
              dispatch(linkTr)
              view.focus()
            }, 10)
          } else {
            const url = await showPrompt('输入链接 URL:')
            if (url) run(toggleMark(linkMark, { href: url }))
          }
        }
        handleLink()
        break
      }
      case 'blockquote':
        if (schema.nodes.blockquote) run(wrapIn(schema.nodes.blockquote))
        break
      case 'bulletList': {
        const blNode = schema.nodes.bullet_list || schema.nodes['bullet_list']
        if (blNode) run(wrapInList(blNode))
        break
      }
      case 'orderedList': {
        const olNode = schema.nodes.ordered_list || schema.nodes['ordered_list']
        if (olNode) run(wrapInList(olNode))
        break
      }
      case 'taskList': {
        const { list_item, bullet_list, paragraph } = schema
        if (!list_item || !bullet_list) break
        const parentListItem = findParentNodeType(editorState.selection.$from, list_item)
        if (parentListItem) {
          const pos = parentListItem.pos
          const node = parentListItem.node
          const tr = editorState.tr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            checked: node.attrs.checked == null ? true : !node.attrs.checked
          })
          dispatch(tr)
        } else {
          const content = editorState.selection.empty
            ? paragraph?.create()
            : editorState.doc.slice(editorState.selection.from, editorState.selection.to).content
          const item = list_item.create({ checked: true }, content)
          const list = bullet_list.create({}, item)
          dispatch(editorState.tr.replaceRangeWith(editorState.selection.from, editorState.selection.to, list))
        }
        view.focus()
        break
      }
      default:
        if (typeof action === 'object' && action.type === 'heading') {
          if (schema.nodes.heading) run(setBlockType(schema.nodes.heading, { level: action.level }))
        } else if (typeof action === 'object' && action.type === 'insert') {
          const t = action.target
          if (t === 'hr') {
            const hrNode = schema.nodes.horizontal_rule || schema.nodes['hr']
            if (hrNode) {
              const $from = view.state.selection.$from
              // Find the start of the current block
              const blockStart = $from.start($from.depth)
              // Insert hr before the current block, keeping the block
              const tr = view.state.tr
              tr.insert(blockStart, hrNode.create())
              dispatch(tr)
              view.focus()
            }
          } else if (t === 'table') {
            contextMenuBridge.hide()
            setSubmenu(null)
            useEditorStore.getState().openTableDialog()
            return
          } else if (t === 'codeBlock') {
            const cbNode = schema.nodes.code_block || schema.nodes['code_block']
            if (cbNode) {
              dispatch(view.state.tr.replaceSelectionWith(cbNode.create({ language: '' })))
              view.focus()
            }
          } else if (t === 'image') {
            const imgNode = schema.nodes.image || schema.nodes['image']
            if (imgNode) {
              const handleImage = async () => {
                const imgUrl = await showPrompt('输入图片 URL:')
                if (imgUrl) {
                  dispatch(view.state.tr.replaceSelectionWith(imgNode.create({ src: imgUrl, alt: '' })))
                  view.focus()
                }
              }
              handleImage()
            }
          }
        }
    }
    contextMenuBridge.hide()
    setSubmenu(null)
  }, [])

  if (!state.visible) return null

  let left = state.x
  let top = state.y
  const menuW = 380
  const menuH = 280
  if (left + menuW > window.innerWidth) left -= menuW
  if (top + menuH > window.innerHeight) top -= menuH
  if (left < 0) left = 4
  if (top < 0) top = 4

  const iconSize = 14

  const row1: Array<{ label: string; action: MenuAction; Icon: React.ComponentType<{ size?: number }> }> = [
    { label: '复制', action: 'copy', Icon: Copy },
    { label: '剪切', action: 'cut', Icon: Scissors },
    { label: '删除', action: 'delete', Icon: Trash2 },
    { label: '粗体', action: 'bold', Icon: Bold }
  ]
  const row2: Array<{ label: string; action: MenuAction; Icon: React.ComponentType<{ size?: number }> }> = [
    { label: '斜体', action: 'italic', Icon: Italic },
    { label: '行内代码', action: 'inlineCode', Icon: Code },
    { label: '链接', action: 'link', Icon: Link },
    { label: '引用', action: 'blockquote', Icon: Quote }
  ]
  const row3: Array<{ label: string; action: MenuAction; Icon: React.ComponentType<{ size?: number }> }> = [
    { label: '无序列表', action: 'bulletList', Icon: List },
    { label: '有序列表', action: 'orderedList', Icon: ListOrdered },
    { label: '任务列表', action: 'taskList', Icon: CheckSquare }
  ]

  const headingIcons = [Heading1, Heading2, Heading3, Heading4, Heading5, Heading6]
  const headings: Array<{ label: string; action: MenuAction; Icon: React.ComponentType<{ size?: number }> }> = [
    { label: '一级标题', action: { type: 'heading', level: 1 }, Icon: Heading1 },
    { label: '二级标题', action: { type: 'heading', level: 2 }, Icon: Heading2 },
    { label: '三级标题', action: { type: 'heading', level: 3 }, Icon: Heading3 },
    { label: '四级标题', action: { type: 'heading', level: 4 }, Icon: Heading4 },
    { label: '五级标题', action: { type: 'heading', level: 5 }, Icon: Heading5 },
    { label: '六级标题', action: { type: 'heading', level: 6 }, Icon: Heading6 }
  ]

  const inserts: Array<{ label: string; action: MenuAction; Icon: React.ComponentType<{ size?: number }> }> = [
    { label: '水平分割线', action: { type: 'insert', target: 'hr' }, Icon: MinusSquare },
    { label: '表格', action: { type: 'insert', target: 'table' }, Icon: Table },
    { label: '代码块', action: { type: 'insert', target: 'codeBlock' }, Icon: Braces },
    { label: '图像', action: { type: 'insert', target: 'image' }, Icon: Image }
  ]

  // Language list for code blocks
  const CODE_LANGS = [
    'javascript', 'typescript', 'python', 'java', 'c', 'cpp', 'csharp', 'go',
    'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'sql', 'bash',
    'shell', 'powershell', 'json', 'xml', 'html', 'css', 'scss', 'yaml', 'toml',
    'markdown', 'plaintext', 'diff', 'graphql', 'dockerfile', 'makefile'
  ]

  const codeBlockInfo = getCodeBlockInfo()

  const renderRow = (items: typeof row1) => (
    <div className="context-menu-row">
      {items.map((it) => (
        <button key={it.label} className="context-menu-item" onClick={() => execute(it.action)}>
          <it.Icon size={iconSize} />
          <span className="menu-tooltip">{it.label}</span>
        </button>
      ))}
    </div>
  )

  const renderSubmenuItem = (items: typeof headings) => (
    <>
      {items.map((it) => (
        <button key={it.label} className="context-menu-item submenu-has-label" onClick={() => execute(it.action)}>
          <it.Icon size={iconSize} />
          <span className="submenu-label">{it.label}</span>
        </button>
      ))}
    </>
  )

  return createPortal(
    <div className="context-menu" ref={menuRef} style={{ left, top }}>
      {renderRow(row1)}
      {renderRow(row2)}
      {renderRow(row3)}
      <div className="context-menu-separator" />
      <div
        className="submenu-container"
        onMouseEnter={() => setSubmenu('paragraph')}
        onMouseLeave={() => setSubmenu(null)}
      >
        <button className="context-menu-item" onClick={() => setSubmenu(submenu === 'paragraph' ? null : 'paragraph')}>
          <Heading1 size={iconSize} />
          <span>段落 ▸</span>
        </button>
        {submenu === 'paragraph' && (
          <div className="submenu-panel" onMouseEnter={() => setSubmenu('paragraph')}>
            {renderSubmenuItem(headings)}
          </div>
        )}
      </div>
      <div
        className="submenu-container"
        onMouseEnter={() => setSubmenu('insert')}
        onMouseLeave={() => setSubmenu(null)}
      >
        <button className="context-menu-item" onClick={() => setSubmenu(submenu === 'insert' ? null : 'insert')}>
          <Image size={iconSize} />
          <span>插入 ▸</span>
        </button>
        {submenu === 'insert' && (
          <div className="submenu-panel" onMouseEnter={() => setSubmenu('insert')}>
            {renderSubmenuItem(inserts)}
          </div>
        )}
      </div>
      {/* Code language selector — only shown when inside a code block */}
      {codeBlockInfo && (
        <>
          <div className="context-menu-separator" />
          <div
            className="submenu-container"
            onMouseEnter={() => setSubmenu('codelang')}
            onMouseLeave={() => setSubmenu(null)}
          >
            <button className="context-menu-item" onClick={() => setSubmenu(submenu === 'codelang' ? null : 'codelang')}>
              <Braces size={iconSize} />
              <span>设置代码语言 ▸</span>
            </button>
            {submenu === 'codelang' && (
              <div className="submenu-panel" onMouseEnter={() => setSubmenu('codelang')} style={{ maxHeight: 200, overflowY: 'auto' }}>
                {CODE_LANGS.map((lang) => (
                  <button key={lang} className="context-menu-item submenu-has-label" onClick={() => execute({ type: 'codeLang', lang })}>
                    <span className="submenu-label">{lang}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>,
    document.body
  )
}

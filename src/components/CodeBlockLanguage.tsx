import { useEffect, useState, useRef, useCallback } from 'react'
import { contextMenuBridge } from '../editor-plugins/contextMenuBridge'

const CODE_LANGS = [
  'javascript', 'typescript', 'python', 'java', 'c', 'cpp', 'csharp', 'go',
  'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'sql', 'bash',
  'shell', 'powershell', 'json', 'xml', 'html', 'css', 'scss', 'yaml', 'toml',
  'markdown', 'plaintext', 'diff', 'graphql', 'dockerfile', 'makefile'
]

interface CodeBlockInfo {
  pos: number
  lang: string
  element: HTMLElement
}

export default function CodeBlockLanguage() {
  const [info, setInfo] = useState<CodeBlockInfo | null>(null)
  const [showMenu, setShowMenu] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const findCodeBlock = useCallback((): CodeBlockInfo | null => {
    const view = contextMenuBridge.getView()
    if (!view) {

      return null
    }
    const { $from } = view.state.selection
    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d)
      if (node.type.name === 'code_block') {
        const nodePos = $from.before(d)   // for nodeAt / setNodeMarkup
        const contentPos = $from.start(d)  // inside the text, for domAtPos
        const lang = node.attrs?.language || ''

        // Find the <pre> DOM element via contentPos (inside text → closest pre)
        let preEl: HTMLElement | null = null
        try {
          const domPos = view.domAtPos(contentPos)
          preEl = (domPos.node as HTMLElement).closest?.('pre') as HTMLElement | null
            || (domPos.node.nodeType === 3
              ? (domPos.node.parentElement?.closest?.('pre') as HTMLElement | null)
              : null)
        } catch { /* domAtPos error */ }
        if (preEl) {
          return { pos: nodePos, lang, element: preEl }
        }
        // Fallback: find pre by scanning all <pre> elements
        const wrapper = document.querySelector('.editor-wrapper')
        if (wrapper) {
          const pres = wrapper.querySelectorAll('pre')
          for (const pre of pres) {
            try {
              const preViewPos = view.posAtDOM(pre, 0)
              const preEndPos = view.posAtDOM(pre, pre.childNodes.length)
              if (contentPos >= preViewPos && contentPos < preEndPos) {
                return { pos: nodePos, lang, element: pre as HTMLElement }
              }
            } catch { /* posAtDOM error */ }
          }
        }
        return null
      }
    }
    return null
  }, [])

  useEffect(() => {
    const editor = document.querySelector('.editor-wrapper')
    if (!editor) return

    const check = () => {
      const result = findCodeBlock()
      if (!result) {
        setInfo(null)
        setShowMenu(false)
        return
      }
      setInfo((prev) => {
        if (prev && prev.pos === result.pos) {
          return { ...prev, lang: result.lang, element: result.element }
        }
        setShowMenu(false)
        return result
      })
      const preRect = result.element.getBoundingClientRect()
      const wrapperRect = editor.getBoundingClientRect()
      const top = preRect.bottom - wrapperRect.top + editor.scrollTop + 4
      const left = preRect.right - wrapperRect.left + editor.scrollLeft
      setPosition({ top, left })
    }

    const observer = new MutationObserver(() => setTimeout(check, 100))
    observer.observe(editor, { childList: true, subtree: true, characterData: true })
    document.addEventListener('selectionchange', check)
    check()

    return () => {
      observer.disconnect()
      document.removeEventListener('selectionchange', check)
    }
  }, [findCodeBlock])

  // Close menu on outside click
  useEffect(() => {
    if (!showMenu) return
    const handler = (e: MouseEvent) => {
      if (
        menuRef.current?.contains(e.target as HTMLElement) ||
        containerRef.current?.contains(e.target as HTMLElement)
      ) return
      setShowMenu(false)
    }
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMenu(false)
    }
    setTimeout(() => {
      document.addEventListener('mousedown', handler)
      document.addEventListener('keydown', keyHandler)
    }, 0)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', keyHandler)
    }
  }, [showMenu])

  const setLang = (lang: string) => {

    const view = contextMenuBridge.getView()
    if (!view || !info) {

      return
    }
    const tr = view.state.tr
    const node = view.state.doc.nodeAt(info.pos)

    if (node && node.type.name === 'code_block') {
      const newAttrs = { ...node.attrs, language: lang || null }

      view.dispatch(
        tr.setNodeMarkup(info.pos, undefined, newAttrs)
      )
      // Verify after dispatch
      const updatedNode = view.state.doc.nodeAt(info.pos)

      view.focus()
    } else {

    }
    setShowMenu(false)
  }

  if (!info) return null

  const displayLang = info.lang || 'plaintext'

  return (
    <div ref={containerRef}>
      <span
        className="code-lang-indicator"
        style={{
          top: position.top,
          left: position.left,
          transform: 'translateX(-100%)',
        }}
        onClick={(e) => {
          e.stopPropagation()
          setShowMenu((v) => !v)
        }}
        title="点击切换代码语言"
      >
        {displayLang}
      </span>
      {showMenu && (
        <div
          ref={menuRef}
          className="code-lang-menu"
          style={{
            top: position.top + 22,
            left: position.left,
            transform: 'translateX(-100%)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {CODE_LANGS.map((lang) => (
            <button
              key={lang}
              className={'code-lang-menu-item' + (lang === info.lang ? ' active' : '')}
              onClick={() => setLang(lang)}
            >
              {lang}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

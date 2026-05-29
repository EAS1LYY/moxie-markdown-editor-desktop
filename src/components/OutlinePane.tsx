import { useState, useEffect, useCallback } from 'react'

interface HeadingItem {
  id: string
  text: string
  level: number
  element: HTMLElement | null
}

interface Props {
  hidden: boolean
  onToggle: () => void
}

export default function OutlinePane({ hidden, onToggle }: Props) {
  const [headings, setHeadings] = useState<HeadingItem[]>([])

  const scanHeadings = useCallback(() => {
    const editor = document.querySelector('.milkdown .ProseMirror, .editor-wrapper .ProseMirror')
    if (!editor) return
    const hs = editor.querySelectorAll('h1, h2, h3, h4, h5, h6')
    const items: HeadingItem[] = []
    hs.forEach((h) => {
      const level = parseInt(h.tagName.substring(1))
      const text = h.textContent?.trim() || '无标题'
      if (!h.id) h.id = `heading-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      items.push({ id: h.id, text, level, element: h as HTMLElement })
    })
    setHeadings(items)
  }, [])

  useEffect(() => {
    const interval = setInterval(scanHeadings, 500)
    const editor = document.querySelector('.milkdown .ProseMirror, .editor-wrapper .ProseMirror')
    const observer = new MutationObserver(() => scanHeadings())
    if (editor) observer.observe(editor, { childList: true, subtree: true, characterData: true })
    scanHeadings()
    return () => {
      clearInterval(interval)
      observer.disconnect()
    }
  }, [scanHeadings])

  const handleClick = (item: HeadingItem) => {
    const el = document.getElementById(item.id)
    const wrapper = document.querySelector('.editor-wrapper')
    if (el && wrapper) {
      const wrapperRect = wrapper.getBoundingClientRect()
      const elRect = el.getBoundingClientRect()
      const targetScroll =
        wrapper.scrollTop + elRect.top - wrapperRect.top - wrapperRect.height / 3
      wrapper.scrollTo({ top: targetScroll, behavior: 'smooth' })
      el.classList.remove('highlight-target')
      void (el as HTMLElement).offsetWidth
      el.classList.add('highlight-target')
      setTimeout(() => el.classList.remove('highlight-target'), 500)
    }
  }

  return (
    <div className={`sidebar-pane${hidden ? ' hidden' : ''}`}>
      <div className="pane-header">
        <span>Outline</span>
        <button className="pane-toggle-btn" onClick={onToggle}>
          {hidden ? '+' : '−'}
        </button>
      </div>
      <div className="pane-content">
        <ul className="outline-list">
          {headings.map((h) => (
            <li
              key={h.id}
              className="outline-item"
              data-level={h.level}
              title={h.text}
              onClick={() => handleClick(h)}
            >
              {h.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

import { useState, useEffect, useCallback, useRef } from 'react'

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

const ChevronRight = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
)

const ChevronDown = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
)

export default function OutlinePane({ hidden, onToggle }: Props) {
  const [headings, setHeadings] = useState<HeadingItem[]>([])
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [activeId, setActiveId] = useState<string | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const headingsRef = useRef(headings)
  const collapsedRef = useRef(collapsed)
  const activeIdRef = useRef(activeId)
  headingsRef.current = headings
  collapsedRef.current = collapsed
  activeIdRef.current = activeId

  const scanHeadings = useCallback(() => {
    const editor = document.querySelector('.milkdown .ProseMirror, .editor-wrapper .ProseMirror')
    if (!editor) { setHeadings([]); return }
    const hs = editor.querySelectorAll('h1, h2, h3, h4, h5, h6')
    const items: HeadingItem[] = []
    hs.forEach((h, idx) => {
      const level = parseInt(h.tagName.substring(1))
      const text = h.textContent?.trim() || ''
      const id = h.id || `outline-h-${idx}-${text.substring(0, 30)}`
      if (!h.id) h.id = id
      items.push({ id, text, level, element: h as HTMLElement })
    })
    setHeadings(prev => {
      if (prev.length === items.length && prev.every((p, i) => p.id === items[i].id && p.text === items[i].text)) {
        return prev
      }
      return items
    })
  }, [])

  // Auto-expand collapsed parent (uses refs to avoid dep chain)
  const autoExpandParents = useCallback((headingId: string) => {
    const curCollapsed = collapsedRef.current
    const curHeadings = headingsRef.current
    if (curCollapsed.size === 0) return
    const targetIdx = curHeadings.findIndex(h => h.id === headingId)
    if (targetIdx < 0) return
    const targetLevel = curHeadings[targetIdx].level
    const toExpand: string[] = []
    for (let i = targetIdx - 1; i >= 0; i--) {
      if (curHeadings[i].level < targetLevel) {
        if (curCollapsed.has(curHeadings[i].id)) {
          toExpand.push(curHeadings[i].id)
        }
        break
      }
    }
    if (toExpand.length > 0) {
      setCollapsed(prev => {
        const next = new Set(prev)
        toExpand.forEach(id => next.delete(id))
        return next
      })
    }
  }, [])

  // Track visible heading on scroll (uses refs to avoid dep chain)
  const updateActiveHeading = useCallback(() => {
    const wrapper = document.querySelector('.editor-wrapper') as HTMLElement | null
    if (!wrapper) return
    const hs = wrapper.querySelectorAll('h1, h2, h3, h4, h5, h6')
    if (hs.length === 0) { setActiveId(null); return }
    const wrapperTop = wrapper.getBoundingClientRect().top
    let closest: string | null = null
    let closestDist = Infinity
    hs.forEach((h) => {
      const rect = h.getBoundingClientRect()
      const dist = rect.top - wrapperTop - 80
      if (dist <= 0 && Math.abs(dist) < Math.abs(closestDist)) {
        closest = h.id
        closestDist = dist
      }
    })
    const curActive = activeIdRef.current
    if (closest && closest !== curActive) {
      setActiveId(closest)
      autoExpandParents(closest)
    }
  }, [autoExpandParents])

  useEffect(() => {
    const editor = document.querySelector('.milkdown .ProseMirror, .editor-wrapper .ProseMirror')
    let debounceTimer: ReturnType<typeof setTimeout>
    const debouncedScan = () => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => { scanHeadings(); updateActiveHeading() }, 60)
    }
    const observer = new MutationObserver(() => debouncedScan())
    if (editor) observer.observe(editor, { childList: true, subtree: true, characterData: true })
    const interval = setInterval(() => { scanHeadings(); updateActiveHeading() }, 400)
    scanHeadings()
    const wrapper = document.querySelector('.editor-wrapper')
    wrapper?.addEventListener('scroll', updateActiveHeading, { passive: true })
    return () => {
      clearTimeout(debounceTimer)
      clearInterval(interval)
      observer.disconnect()
      wrapper?.removeEventListener('scroll', updateActiveHeading)
    }
  }, [scanHeadings, updateActiveHeading])

  const toggleCollapse = (id: string) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const handleClick = (item: HeadingItem) => {
    const el = document.getElementById(item.id)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    el.classList.remove('highlight-target')
    void (el as HTMLElement).offsetWidth
    el.classList.add('highlight-target')
    setTimeout(() => el.classList.remove('highlight-target'), 500)
  }

  const hasChildren = (idx: number): boolean => {
    const thisLevel = headings[idx].level
    for (let i = idx + 1; i < headings.length; i++) {
      if (headings[i].level <= thisLevel) return false
      if (headings[i].level > thisLevel) return true
    }
    return false
  }

  const visibleHeadings = (() => {
    const result: HeadingItem[] = []
    let hiddenUntilLevel = Infinity
    for (let i = 0; i < headings.length; i++) {
      const h = headings[i]
      if (h.level <= hiddenUntilLevel) hiddenUntilLevel = Infinity
      if (h.level > hiddenUntilLevel) continue
      result.push(h)
      if (collapsed.has(h.id)) hiddenUntilLevel = h.level
    }
    return result
  })()

  useEffect(() => {
    if (!activeId || !listRef.current) return
    const item = listRef.current.querySelector(`[data-id="${activeId}"]`) as HTMLElement | null
    if (item) {
      item.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [activeId])

  return (
    <div className={`sidebar-pane${hidden ? ' hidden' : ''}`}>
      <div className="pane-header">
        <span>大纲</span>
        <button className="pane-toggle-btn" onClick={onToggle}>
          {hidden ? '+' : '−'}
        </button>
      </div>
      <div className="pane-content">
        <ul className="outline-list" ref={listRef}>
          {visibleHeadings.map((h) => {
            const idx = headings.indexOf(h)
            const childs = hasChildren(idx)
            const isCollapsed = collapsed.has(h.id)
            const isActive = h.id === activeId
            return (
              <li
                key={h.id}
                className={`outline-item${isActive ? ' active' : ''}`}
                data-id={h.id}
                data-level={h.level}
                title={h.text}
              >
                {childs ? (
                  <span className="outline-toggle" onClick={(e) => { e.stopPropagation(); toggleCollapse(h.id) }}>
                    {isCollapsed ? <ChevronRight /> : <ChevronDown />}
                  </span>
                ) : (
                  <span className="outline-toggle no-children" />
                )}
                <span
                  className="outline-text"
                  onClick={() => handleClick(h)}
                >
                  {h.text}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
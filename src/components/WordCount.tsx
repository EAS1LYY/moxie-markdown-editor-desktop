import { useState, useEffect, useRef, useCallback } from 'react'
import { contextMenuBridge } from '../editor-plugins/contextMenuBridge'

interface Stats {
  words: number
  chars: number
  lines: number
  readingTime: number
}

function computeStats(): Stats {
  const view = contextMenuBridge.getView()
  if (!view) return { words: 0, chars: 0, lines: 0, readingTime: 0 }
  const doc = view.state.doc
  // Use textBetween with space separator between blocks (more reliable than textContent)
  const text = doc.textBetween(0, doc.content.size, ' ') || ''
  const trimmed = text.trim()
  const words = trimmed ? trimmed.split(/\s+/).filter(w => w.length > 0).length : 0
  const chars = text.replace(/\s/g, '').length
  // Count lines from actual block structure
  let lines = 0
  doc.descendants((node) => { if (node.isBlock) lines++; return true })
  const readingTime = Math.max(1, Math.ceil(words / 200))
  return { words, chars, lines, readingTime }
}

export default function WordCount() {
  const [stats, setStats] = useState<Stats>({ words: 0, chars: 0, lines: 0, readingTime: 0 })
  const [showPanel, setShowPanel] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const update = useCallback(() => {
    setStats(computeStats())
  }, [])

  // Subscribe to editor content changes + initial count
  useEffect(() => {
    update()
    return contextMenuBridge.onContentChange(update)
  }, [update])

  useEffect(() => {
    if (!showPanel) return
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (containerRef.current?.contains(target)) return
      setShowPanel(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showPanel])

  return (
    <div className="word-count-wrapper" ref={containerRef}>
      {showPanel && (
        <div className="word-count-panel" ref={panelRef}>
          <div className="word-count-title">字数统计</div>
          <div className="word-count-row">
            <span>阅读时间</span>
            <span>{stats.readingTime} 分钟</span>
          </div>
          <div className="word-count-row">
            <span>行数</span>
            <span>{stats.lines}</span>
          </div>
          <div className="word-count-row">
            <span>词数</span>
            <span>{stats.words}</span>
          </div>
          <div className="word-count-row">
            <span>字符数</span>
            <span>{stats.chars}</span>
          </div>
        </div>
      )}
      <button className="word-count-btn" onClick={() => setShowPanel(!showPanel)}>
        {stats.words} 词
      </button>
    </div>
  )
}

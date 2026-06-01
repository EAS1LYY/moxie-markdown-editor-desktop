import { useState, useRef, useEffect, useCallback } from "react"
import { Search, Replace, X, ArrowUp, ArrowDown, RegexIcon } from "lucide-react"
import { contextMenuBridge } from "../editor-plugins/contextMenuBridge"

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${'}()|[\]\\]/g, "\\$&")
}

interface SearchMatch { from: number; to: number }

interface Props { visible: boolean; onClose: () => void }

export default function SearchPanel({ visible, onClose }: Props) {
  const [query, setQuery] = useState("")
  const [replace, setReplace] = useState("")
  const [showReplace, setShowReplace] = useState(false)
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [useRegex, setUseRegex] = useState(false)
  const [matchIndex, setMatchIndex] = useState(0)
  const [matchCount, setMatchCount] = useState(0)
  const [matches, setMatches] = useState<SearchMatch[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (visible && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 50)
      const view = contextMenuBridge.getView()
      if (view) {
        const { from, to } = view.state.selection
        if (from !== to) {
          const text = view.state.doc.textBetween(from, to)
          if (text.length < 100) setQuery(text)
        }
      }
    }
    if (!visible) {
      const view = contextMenuBridge.getView()
      if (view) {
        view.dispatch(view.state.tr.setMeta("search", null))
      }
    }
  }, [visible])

  // Search within each text node to get correct document positions
  const doSearch = useCallback(() => {
    const view = contextMenuBridge.getView()
    if (!view || !query) { setMatches([]); setMatchCount(0); return }
    const { doc } = view.state
    const results: SearchMatch[] = []
    let flags = "g"
    if (!caseSensitive) flags += "i"
    let pattern: RegExp
    try {
      pattern = useRegex ? new RegExp(query, flags) : new RegExp(escapeRegex(query), flags)
    } catch { setMatches([]); setMatchCount(0); return }

    // Search within each text node to maintain correct document positions
    doc.descendants((node, pos) => {
      if (!node.isText) return true
      const text = node.text || ""
      let m: RegExpExecArray | null
      // Reset lastIndex for each text node
      const localPattern = useRegex ? new RegExp(query, flags) : new RegExp(escapeRegex(query), flags)
      while ((m = localPattern.exec(text)) !== null) {
        results.push({ from: pos + m.index, to: pos + m.index + m[0].length })
        if (m[0].length === 0) break
      }
      return true
    })

    setMatches(results)
    setMatchCount(results.length)
    if (results.length > 0) { setMatchIndex(0); gotoMatch(results, 0) }
  }, [query, caseSensitive, useRegex])

  // Debounced search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => doSearch(), 300)
    return () => clearTimeout(timer)
  }, [query, caseSensitive, useRegex])

  const gotoMatch = (ms: SearchMatch[], idx: number) => {
    const view = contextMenuBridge.getView()
    if (!view || ms.length === 0) return
    const match = ms[idx]
    view.dispatch(view.state.tr.setSelection(
      view.state.tr.selection.constructor.create(view.state.doc, match.from, match.to)
    ).scrollIntoView())
    view.focus()
  }

  const navigateMatch = (dir: number) => {
    if (matches.length === 0) return
    const next = (matchIndex + dir + matches.length) % matches.length
    setMatchIndex(next); gotoMatch(matches, next)
  }

  const doReplace = (all: boolean) => {
    const view = contextMenuBridge.getView()
    if (!view || matches.length === 0) return
    const { state, dispatch } = view
    let tr = state.tr
    if (all) {
      const sorted = [...matches].sort((a, b) => b.from - a.from)
      for (const m of sorted) tr = tr.replaceWith(m.from, m.to, state.schema.text(replace))
    } else {
      const m = matches[matchIndex]
      tr = tr.replaceWith(m.from, m.to, state.schema.text(replace))
    }
    dispatch(tr); view.focus()
    setTimeout(() => doSearch(), 50)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); navigateMatch(e.shiftKey ? -1 : 1) }
    else if (e.key === "Escape") onClose()
  }

  if (!visible) return null

  return (
    <div className="search-panel" onKeyDown={handleKeyDown}>
      <div className="search-row">
        <Search size={14} className="search-icon" />
        <input ref={inputRef} className="search-input" placeholder="查找..."
          value={query} onChange={(e) => setQuery(e.target.value)} />
        <span className="search-count">
          {query ? (matches.length > 0 ? (matchIndex + 1) + "/" + matchCount : "0/0") : ""}
        </span>
        <button className="search-nav-btn" onClick={() => navigateMatch(-1)} title="上一个">
          <ArrowUp size={14} /></button>
        <button className="search-nav-btn" onClick={() => navigateMatch(1)} title="下一个">
          <ArrowDown size={14} /></button>
        <button className={"search-toggle-btn" + (caseSensitive ? " active" : "")}
          onClick={() => setCaseSensitive(!caseSensitive)} title="区分大小写">Aa</button>
        <button className={"search-toggle-btn" + (useRegex ? " active" : "")}
          onClick={() => setUseRegex(!useRegex)} title="正则表达式">.*</button>
        <button className="search-toggle-btn" onClick={() => setShowReplace(!showReplace)} title="替换">
          <Replace size={14} /></button>
        <button className="search-close-btn" onClick={onClose}><X size={14} /></button>
      </div>
      {showReplace && (
        <div className="search-row">
          <input className="search-input replace-input" placeholder="替换为..."
            value={replace} onChange={(e) => setReplace(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); doReplace(false); } }} />
          <button className="search-replace-btn" onClick={() => doReplace(false)}>替换</button>
          <button className="search-replace-btn" onClick={() => doReplace(true)}>全部替换</button>
        </div>
      )}
    </div>
  )
}
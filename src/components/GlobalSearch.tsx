import { useState, useEffect, useRef } from "react"
import { useEditorStore } from "../store/editorStore"

export default function GlobalSearch() {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Array<{path:string;line:number;text:string}>>([])
  const [searching, setSearching] = useState(false)
  const showGlobalSearch = useEditorStore(s => s.showGlobalSearch)
  const setShowGlobalSearch = useEditorStore(s => s.setShowGlobalSearch)
  const rootFolderPath = useEditorStore(s => s.rootFolderPath)
  const loadFileContent = useEditorStore(s => s.loadFileContent)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (showGlobalSearch && inputRef.current) inputRef.current.focus()
  }, [showGlobalSearch])

  if (!showGlobalSearch) return null

  const doSearch = async () => {
    if (!query.trim() || !rootFolderPath) return
    setSearching(true)
    try {
      // Walk folder and search
      const api = window.electronAPI
      if (!api) return
      const walkAndSearch = async (dir: string): Promise<typeof results> => {
        const res: typeof results = []
        const entries = await api.listDir(dir)
        for (const e of entries) {
          const fp = e.path
          if (e.isDirectory && e.children) {
            for (const c of e.children) {
              if (!c.isDirectory && c.name.endsWith(".md")) {
                const content = await api.readFile(c.path)
                content.split("\n").forEach((line, idx) => {
                  if (line.toLowerCase().includes(query.toLowerCase())) {
                    res.push({ path: c.path, line: idx + 1, text: line.trim().substring(0, 120) })
                  }
                })
              }
            }
          } else if (!e.isDirectory && e.name.endsWith(".md")) {
            const content = await api.readFile(fp)
            content.split("\n").forEach((line, idx) => {
              if (line.toLowerCase().includes(query.toLowerCase())) {
                res.push({ path: fp, line: idx + 1, text: line.trim().substring(0, 120) })
              }
            })
          }
        }
        return res
      }
      const r = await walkAndSearch(rootFolderPath)
      setResults(r.slice(0, 50))
    } catch {} finally { setSearching(false) }
  }

  const openResult = async (r: typeof results[0]) => {
    const api = window.electronAPI
    if (!api) return
    const content = await api.readFile(r.path)
    const name = r.path.split(/[/\\]/).pop() || ""
    loadFileContent(r.path, name, content)
    setShowGlobalSearch(false)
  }

  return (
    <div className="global-search-overlay" onClick={() => setShowGlobalSearch(false)}>
      <div className="global-search-panel" onClick={e => e.stopPropagation()}>
        <div className="global-search-header">
          <input ref={inputRef} className="global-search-input" placeholder="搜索文件夹中的内容..."
            value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") doSearch(); if (e.key === "Escape") setShowGlobalSearch(false) }} />
          <button className="global-search-btn" onClick={doSearch} disabled={searching}>
            {searching ? "..." : "搜索"}
          </button>
        </div>
        <div className="global-search-results">
          {results.map((r, i) => (
            <div key={i} className="global-search-result" onClick={() => openResult(r)}>
              <span className="gsr-file">{r.path.split(/[/\\]/).pop()}:{r.line}</span>
              <span className="gsr-text">{r.text}</span>
            </div>
          ))}
          {results.length === 0 && query && !searching && (
            <div className="gsr-empty">未找到结果</div>
          )}
        </div>
      </div>
    </div>
  )
}
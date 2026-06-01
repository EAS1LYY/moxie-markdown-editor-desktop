import { useEffect, useState, useCallback } from "react"
import { useEditorStore } from "../store/editorStore"
import { contextMenuBridge } from "../editor-plugins/contextMenuBridge"

export default function Breadcrumb() {
  const [crumbs, setCrumbs] = useState<string[]>([])
  const features = useEditorStore(s => s.features)

  const update = useCallback(() => {
    const view = contextMenuBridge.getView()
    if (!view) { setCrumbs([]); return }

    const { state } = view
    const pos = state.selection.$from.pos
    const headings: Array<{ text: string; level: number; pos: number }> = []

    state.doc.nodesBetween(0, pos, (node, start) => {
      if (node.type.name === "heading") {
        headings.push({
          text: node.textContent.trim(),
          level: node.attrs.level,
          pos: start,
        })
      }
      return true
    })

    if (headings.length === 0) {
      setCrumbs([])
      return
    }

    const last = headings[headings.length - 1]
    const chain: string[] = [last.text]
    let minLevel = last.level

    for (let i = headings.length - 2; i >= 0; i--) {
      if (headings[i].level < minLevel) {
        chain.unshift(headings[i].text)
        minLevel = headings[i].level
      }
    }

    setCrumbs(chain)
  }, [])

  useEffect(() => {
    update()
    const interval = setInterval(update, 2000)
    const unsub = contextMenuBridge.onContentChange(update)
    return () => { clearInterval(interval); unsub() }
  }, [update])

  if (!features.breadcrumbEnabled) return null
  if (crumbs.length === 0) return null

  return (
    <div className="breadcrumb-bar">
      {crumbs.map((c, i) => (
        <span key={i}>
          {i > 0 && <span className="breadcrumb-sep"> / </span>}
          <span className="breadcrumb-item">{c}</span>
        </span>
      ))}
    </div>
  )
}
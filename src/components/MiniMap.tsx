import { useEffect, useRef, useState, useCallback } from "react"
import { useEditorStore } from "../store/editorStore"

export default function MiniMap() {
  const features = useEditorStore(s => s.features)
  const containerRef = useRef<HTMLDivElement>(null)
  const [blocks, setBlocks] = useState<Array<{top:number;h:number;type:string}>>([])
  const [viewTop, setViewTop] = useState(0)
  const [viewH, setViewH] = useState(0)
  const dragging = useRef(false)

  useEffect(() => {
    const update = () => {
      const editor = document.querySelector(".ProseMirror") as HTMLElement | null
      const wrapper = editor?.closest(".editor-wrapper") as HTMLElement | null
      if (!editor || !wrapper) return
      const ratio = 300 / Math.max(editor.scrollHeight, 1)
      const blks: typeof blocks = []
      editor.querySelectorAll("h1,h2,h3,h4,h5,h6,p,pre,blockquote,ul,ol").forEach((el: Element) => {
        const htmlEl = el as HTMLElement
        const top = htmlEl.offsetTop * ratio
        const h = Math.max(2, htmlEl.offsetHeight * ratio * 0.5)
        const tag = htmlEl.tagName.toLowerCase()
        blks.push({ top, h, type: tag.startsWith("h") ? "heading" : tag === "pre" ? "code" : "text" })
      })
      setBlocks(blks)
      setViewTop(wrapper.scrollTop * ratio)
      setViewH(wrapper.clientHeight * ratio)
    }
    const timer = setInterval(update, 600)
    const wrapper = document.querySelector(".editor-wrapper") as HTMLElement | null
    wrapper?.addEventListener("scroll", update)
    return () => { clearInterval(timer); wrapper?.removeEventListener("scroll", update) }
  }, [])

  const scrollToY = useCallback((clientY: number) => {
    const wrapper = document.querySelector(".editor-wrapper") as HTMLElement | null
    const editor = document.querySelector(".ProseMirror") as HTMLElement | null
    const container = containerRef.current
    if (!wrapper || !editor || !container) return
    const rect = container.getBoundingClientRect()
    const ratio = 300 / Math.max(editor.scrollHeight, 1)
    const y = (clientY - rect.top) / ratio
    wrapper.scrollTo({ top: Math.max(0, y), behavior: "instant" as ScrollBehavior })
  }, [])

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    dragging.current = true
    scrollToY(e.clientY)
  }, [scrollToY])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return
      scrollToY(e.clientY)
    }
    const onUp = () => { dragging.current = false }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
    }
  }, [scrollToY])

  if (!features.miniMapEnabled) return null

  return (
    <div className="minimap-container">
      <div ref={containerRef} className="minimap-inner" onPointerDown={handlePointerDown}
        style={{ width: 80, height: 300, position: "relative", overflow: "hidden", cursor: "pointer", touchAction: "none" }}>
        {blocks.map((b, i) => (
          <div key={i} className={"minimap-block minimap-" + b.type}
            style={{ position: "absolute", left: 4, right: 4, top: b.top, height: b.h, pointerEvents: "none" }} />
        ))}
        <div className="minimap-viewport"
          style={{ position: "absolute", left: 0, right: 0, top: viewTop, height: Math.max(4, viewH), pointerEvents: "none" }} />
      </div>
    </div>
  )
}
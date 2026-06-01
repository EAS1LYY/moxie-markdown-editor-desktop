import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import { $prose } from "@milkdown/kit/utils"

// Re-export the official plugin
export { mermaidPlugin as mermaidOfficialPlugin, mermaidConfig, mergeMermaidConfig, insertMermaidCommand, mermaidSlashMenuItem } from "@xz-summer/milkdown-mermaid"
import { mermaidPlugin as officialPlugin, mermaidConfig, mergeMermaidConfig } from "@xz-summer/milkdown-mermaid"

// ============================================
// SVG sanitization: fix negative width/height
// ============================================
function sanitizeSvg(svg: string): string {
  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(svg, "image/svg+xml")
    if (doc.querySelector("parsererror")) {
      return svg.replace(/(\b(?:width|height|x|y)\s*=\s*)(?:"|\x27)?(-?\d+\.?\d*)(?:"|\x27)?/gi,
        (_: string, prefix: string, val: string) => parseFloat(val) < 0 ? prefix + '"0"' : _)
    }
    const attrs = ["width","height","x","y","rx","ry","cx","cy","r"]
    attrs.forEach(a => {
      doc.querySelectorAll("["+a+"]").forEach((el: Element) => {
        const v = parseFloat(el.getAttribute(a)||"0")
        if (v < 0) el.setAttribute(a, "0")
      })
    })
    return new XMLSerializer().serializeToString(doc)
  } catch { return svg }
}

// ============================================
// Lightbox for full-screen Mermaid view
// ============================================
function showLightbox(html: string) {
  const existing = document.getElementById("mermaid-lightbox")
  if (existing) existing.remove()

  const overlay = document.createElement("div")
  overlay.id = "mermaid-lightbox"
  overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;cursor:pointer"
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove()
  })

  const inner = document.createElement("div")
  inner.style.cssText = "background:#fff;border-radius:8px;padding:20px;max-width:95vw;max-height:95vh;overflow:auto;box-shadow:0 8px 40px rgba(0,0,0,0.4)"
  inner.innerHTML = html
  inner.querySelectorAll("svg").forEach((s) => {
    const st = s as HTMLElement
    st.style.maxWidth = "90vw"
    st.style.maxHeight = "85vh"
    st.style.width = "auto"
    st.style.height = "auto"
  })
  overlay.appendChild(inner)
  document.body.appendChild(overlay)
}

// ============================================
// MutationObserver to sanitize SVGs after render
// ============================================
const mermaidClickKey = new PluginKey("MERMAID_CLICK")

function setupMermaidObserver(editorDom: HTMLElement) {
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      m.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return
        const previews = node.querySelectorAll?.("[data-mermaid-id]") || []
        previews.forEach((preview) => {
          const el = preview as HTMLElement
          const svgs = el.querySelectorAll("svg")
          svgs.forEach((svg) => {
            const raw = svg.outerHTML
            const clean = sanitizeSvg(raw)
            if (clean !== raw) {
              const temp = document.createElement("div")
              temp.innerHTML = clean
              const newSvg = temp.querySelector("svg")
              if (newSvg) {
                svg.parentNode?.replaceChild(newSvg, svg)
              }
            }
          })
          if (!el.dataset.mermaidClickReady) {
            el.dataset.mermaidClickReady = "1"
            el.style.cursor = "pointer"
            el.title = "单击查看大图 | 双击编辑"
          }
        })
      })
    }
  })
  observer.observe(editorDom, { childList: true, subtree: true })
  return observer
}

// ============================================
// Custom ProseMirror plugin for click handling
// ============================================
const mermaidClickPluginFn = $prose(() => {
  return new Plugin({
    key: mermaidClickKey,
    view(editorView) {
      let clickTimer: ReturnType<typeof setTimeout> | null = null
      const observer = setupMermaidObserver(editorView.dom)

      const onClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement
        const previewEl = target.closest("[data-mermaid-id]") as HTMLElement | null
        if (!previewEl) return

        if (clickTimer) {
          clearTimeout(clickTimer)
          clickTimer = null
          return
        }

        clickTimer = setTimeout(() => {
          clickTimer = null
          const html = previewEl.innerHTML
          if (html && !html.includes("渲染中") && !html.includes("mermaid-error")) {
            showLightbox(html)
          }
        }, 300)
      }

      const onDblClick = (e: MouseEvent) => {
        if (clickTimer) {
          clearTimeout(clickTimer)
          clickTimer = null
        }
        const target = e.target as HTMLElement
        const previewEl = target.closest("[data-mermaid-id]") as HTMLElement | null
        if (!previewEl) return

        e.preventDefault()
        e.stopPropagation()

        // Find the code block textarea and focus it for editing
        const codeBlock = previewEl.closest(".code-block") || previewEl.closest("[data-language]")
        if (codeBlock) {
          const textarea = codeBlock.querySelector("textarea") || codeBlock.querySelector("[contenteditable]")
          if (textarea instanceof HTMLElement) {
            textarea.focus()
          }
        }
      }

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          const lb = document.getElementById("mermaid-lightbox")
          if (lb) lb.remove()
        }
      }

      editorView.dom.addEventListener("click", onClick, true)
      editorView.dom.addEventListener("dblclick", onDblClick, true)
      document.addEventListener("keydown", onKeyDown)

      return {
        destroy() {
          observer.disconnect()
          editorView.dom.removeEventListener("click", onClick, true)
          editorView.dom.removeEventListener("dblclick", onDblClick, true)
          document.removeEventListener("keydown", onKeyDown)
        }
      }
    }
  })
})

// ============================================
// Combined plugin export
// ============================================
export const mermaidPlugin = [
  ...officialPlugin,
  mermaidClickPluginFn,
]

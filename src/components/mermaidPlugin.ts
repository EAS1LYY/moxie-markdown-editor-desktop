import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import { $prose } from "@milkdown/kit/utils"

// Re-export the official plugin
export { mermaidPlugin as mermaidOfficialPlugin, mermaidConfig, mergeMermaidConfig, insertMermaidCommand, mermaidSlashMenuItem } from "@xz-summer/milkdown-mermaid"
import { mermaidPlugin as officialPlugin } from "@xz-summer/milkdown-mermaid"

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
// MutationObserver to sanitize SVGs after render
// ============================================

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
        })
      })
    }
  })
  observer.observe(editorDom, { childList: true, subtree: true })
  return observer
}

// ============================================
// ProseMirror plugin: SVG sanitization only
// ============================================
const mermaidSanitizePlugin = $prose(() => {
  return new Plugin({
    key: new PluginKey("MERMAID_SANITIZE"),
    view(editorView) {
      const observer = setupMermaidObserver(editorView.dom)
      return {
        destroy() {
          observer.disconnect()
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
  mermaidSanitizePlugin,
]

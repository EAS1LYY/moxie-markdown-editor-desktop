import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import { $prose } from "@milkdown/kit/utils"

let _mermaidMod: any = null
let _mermaidCssInjected = false
async function loadMermaid() {
  if (!_mermaidMod) {
    _mermaidMod = await import("@xz-summer/milkdown-mermaid")
    if (!_mermaidCssInjected) {
      _mermaidCssInjected = true
      await import("@xz-summer/milkdown-mermaid/style.css")
    }
  }
  return _mermaidMod
}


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
// Lazy mermaid plugin wrapper
// ============================================
const mermaidLazyPlugin = (ctx: any) => async () => {
  const mod = await loadMermaid()
  for (const p of mod.mermaidPlugin) { await p(ctx)() }
  if (_queuedConfig) { ctx.update(mod.mermaidConfig.key, mod.mergeMermaidConfig(_queuedConfig)) }
}

export const mermaidPlugin = [
  mermaidLazyPlugin,
  mermaidSanitizePlugin,
]

// Config stubs
export const mermaidConfig = { get key() { return Symbol.for("mermaid") } }
let _queuedConfig: any = null
export const mergeMermaidConfig = (opts: any) => { _queuedConfig = opts; return opts }
export const insertMermaidCommand = { key: Symbol.for("mermaid-insert") }
export const mermaidSlashMenuItem = { key: Symbol.for("mermaid-slash") }

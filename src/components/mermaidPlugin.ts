import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view"
import { $prose } from "@milkdown/kit/utils"
import mermaid from "mermaid"

let mermaidInitialized = false
function initMermaid() {
  if (mermaidInitialized) return
  mermaid.initialize({
    startOnLoad: false,
    theme: "default",
    securityLevel: "loose",
    fontFamily: "inherit",
    maxTextSize: 50000,
    maxEdges: 500,
  })
  mermaidInitialized = true
}

const mermaidKey = new PluginKey("MERMAID_RENDER")
const renderedCache = new Map<string, string>()

function makeContentKey(content: string): string {
  let hash = 0
  for (let i = 0; i < content.length; i++) {
    const chr = content.charCodeAt(i)
    hash = ((hash << 5) - hash) + chr
    hash |= 0
  }
  return "mermaid-" + Math.abs(hash).toString(36)
}

function buildDecorations(doc: any): DecorationSet {
  const decorations: Decoration[] = []
  doc.descendants((node: any, pos: number) => {
    if (node.type.name === "code_block") {
      const lang = (node.attrs?.language || "").toLowerCase()
      if (lang === "mermaid") {
        const content = node.textContent || ""
        decorations.push(
          Decoration.node(pos, pos + node.nodeSize, { class: "mermaid-source" })
        )
        decorations.push(
          Decoration.widget(pos + node.nodeSize, () => {
            const container = document.createElement("div")
            container.className = "mermaid-render-widget"
            container.contentEditable = "false"
            container.style.pointerEvents = "none"
            container.style.userSelect = "none"
            if (content) {
              const cacheKey = makeContentKey(content)
              const cachedSvg = renderedCache.get(cacheKey)
              if (cachedSvg) {
                container.innerHTML = cachedSvg
              } else {
                container.innerHTML = '<div class="mermaid-placeholder">Mermaid 渲染中...</div>'
                // Delay render until DOM layout is complete (prevents negative rect width errors)
                requestAnimationFrame(() => {
                  requestAnimationFrame(() => {
                    mermaid.render(cacheKey, content).then(({ svg }) => {
                      renderedCache.set(cacheKey, svg)
                      container.innerHTML = svg
                    }).catch((err) => {
                      console.warn("Mermaid render error:", err)
                      renderedCache.set(cacheKey, "")
                      container.innerHTML = '<div class="mermaid-placeholder mermaid-error">Mermaid 渲染失败</div>'
                    })
                  })
                })
              }
            }
            return container
          })
        )
      }
    }
    return true
  })
  return DecorationSet.create(doc, decorations)
}

export const mermaidPlugin = $prose(() => {
  initMermaid()
  return new Plugin({
    key: mermaidKey,
    state: {
      init(_, { doc }) { return buildDecorations(doc) },
      apply(tr, old) {
        if (!tr.docChanged) return old
        return buildDecorations(tr.doc)
      },
    },
    props: {
      decorations(state) { return mermaidKey.getState(state) },
    },
  })
})
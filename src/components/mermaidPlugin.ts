import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view"
import { $prose } from "@milkdown/kit/utils"

const mermaidKey = new PluginKey("MERMAID_RENDER")

// Detects code blocks with language "mermaid" and marks them as diagrams
function buildDecorations(doc: any): DecorationSet {
  const decorations: Decoration[] = []
  doc.descendants((node: any, pos: number) => {
    if (node.type.name === "code_block") {
      const lang = node.attrs?.language || ""
      if (lang.toLowerCase() === "mermaid") {
        const nodeStart = pos + 1
        decorations.push(
          Decoration.node(pos, pos + node.nodeSize, {
            class: "mermaid-diagram",
            "data-lang": "mermaid",
          })
        )
      }
    }
    return true
  })
  return DecorationSet.create(doc, decorations)
}

export const mermaidPlugin = $prose(() => {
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

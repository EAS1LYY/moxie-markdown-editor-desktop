import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view"
import { $prose } from "@milkdown/kit/utils"

const mathKey = new PluginKey("MATH_RENDER")

// Detect inline math: $...$ and block math: $$...$$
function findMathExpressions(text: string): Array<{ from: number; to: number; display: boolean }> {
  const results: Array<{ from: number; to: number; display: boolean }> = []
  // Block math: $$...$$
  const blockRe = /$$([sS]+?)$$/g
  let m: RegExpExecArray | null
  while ((m = blockRe.exec(text)) !== null) {
    results.push({ from: m.index, to: m.index + m[0].length, display: true })
  }
  // Inline math: $...$
  const inlineRe = /$(.+?)$/g
  while ((m = inlineRe.exec(text)) !== null) {
    // Skip if this is part of a block math
    if (text[m.index + 1] === "$") continue
    results.push({ from: m.index, to: m.index + m[0].length, display: false })
  }
  return results.sort((a, b) => a.from - b.from)
}

function buildDecorations(doc: any): DecorationSet {
  const decorations: Decoration[] = []
  doc.descendants((node: any, pos: number) => {
    if (node.isText) {
      const expressions = findMathExpressions(node.text || "")
      for (const expr of expressions) {
        decorations.push(
          Decoration.inline(pos + expr.from, pos + expr.to, {
            class: expr.display ? "math-display" : "math-inline",
            "data-math": expr.display ? "display" : "inline",
          })
        )
      }
    }
    return true
  })
  return DecorationSet.create(doc, decorations)
}

export const mathRenderPlugin = $prose(() => {
  return new Plugin({
    key: mathKey,
    state: {
      init(_, { doc }) { return buildDecorations(doc) },
      apply(tr, old) {
        if (!tr.docChanged) return old
        return buildDecorations(tr.doc)
      },
    },
    props: {
      decorations(state) { return mathKey.getState(state) },
    },
  })
})

import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view"
import { $prose } from "@milkdown/kit/utils"
import katex from "katex"

const mathKey = new PluginKey("MATH_RENDER")

function findMathExpressions(text: string): Array<{ from: number; to: number; display: boolean; content: string }> {
  const results: Array<{ from: number; to: number; display: boolean; content: string }> = []

  // Block math: $$...$$
  const blockRe = /\$\$([\s\S]+?)\$\$/g
  let m: RegExpExecArray | null
  while ((m = blockRe.exec(text)) !== null) {
    results.push({ from: m.index, to: m.index + m[0].length, display: true, content: m[1].trim() })
  }

  // Collect block ranges to exclude them from inline matching
  const blockRanges: Array<{ start: number; end: number }> = results.map(r => ({ start: r.from, end: r.to }))

  function isInsideBlock(idx: number): boolean {
    return blockRanges.some(r => idx >= r.start && idx < r.end)
  }

  // Inline math: $...$
  const inlineRe = /\$([^$\n]+?)\$/g
  while ((m = inlineRe.exec(text)) !== null) {
    // Skip if part of a block math ($$...$$)
    if (isInsideBlock(m.index)) continue
    results.push({ from: m.index, to: m.index + m[0].length, display: false, content: m[1].trim() })
  }

  return results.sort((a, b) => a.from - b.from)
}

function buildDecorations(doc: any): DecorationSet {
  const decorations: Decoration[] = []
  doc.descendants((node: any, pos: number) => {
    if (node.isText) {
      const expressions = findMathExpressions(node.text || "")
      for (const expr of expressions) {
        const from = pos + expr.from
        const to = pos + expr.to

        decorations.push(
          Decoration.widget(from, () => {
            const el = document.createElement(expr.display ? "div" : "span")
            el.className = expr.display ? "math-katex-display" : "math-katex-inline"
            el.contentEditable = "false"
            el.style.pointerEvents = "none"
            el.style.userSelect = "none"
            try {
              katex.render(expr.content, el, { displayMode: expr.display, throwOnError: false })
            } catch { el.textContent = expr.content }
            return el
          })
        )

        decorations.push(
          Decoration.inline(from, to, { class: "math-source" })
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
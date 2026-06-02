import { Plugin, PluginKey, TextSelection } from "@milkdown/kit/prose/state"
import { Decoration, DecorationSet } from "@milkdown/kit/prose/view"
import { $prose } from "@milkdown/kit/utils"
let _katex: any = null
const _katexReady = import("katex").then(m => { _katex = m.default })

const mathKey = new PluginKey("MATH_RENDER")

// Positions of math expressions currently in "edit mode" (source visible)
const editingSet = new Set<number>()

function findMathExpressions(text: string): Array<{ from: number; to: number; display: boolean; content: string }> {
  const results: Array<{ from: number; to: number; display: boolean; content: string }> = []
  const blockRe = /\$\$([\s\S]+?)\$\$/g
  let m: RegExpExecArray | null
  while ((m = blockRe.exec(text)) !== null) {
    results.push({ from: m.index, to: m.index + m[0].length, display: true, content: m[1].trim() })
  }
  const blockRanges = results.map(r => ({ start: r.from, end: r.to }))
  const isInsideBlock = (idx: number) => blockRanges.some(r => idx >= r.start && idx < r.end)

  const inlineRe = /\$([^$\n]+?)\$/g
  while ((m = inlineRe.exec(text)) !== null) {
    if (isInsideBlock(m.index)) continue
    results.push({ from: m.index, to: m.index + m[0].length, display: false, content: m[1].trim() })
  }
  return results.sort((a, b) => a.from - b.from)
}

function buildDecorations(doc: any): DecorationSet {
  const decorations: Decoration[] = []
  // Clean up stale editing positions
  const validPositions = new Set<number>()
  doc.descendants((node: any, pos: number) => {
    if (node.isText) {
      const expressions = findMathExpressions(node.text || "")
      for (const expr of expressions) {
        validPositions.add(pos + expr.from)
      }
    }
    return true
  })
  for (const p of editingSet) {
    if (!validPositions.has(p)) editingSet.delete(p)
  }

  doc.descendants((node: any, pos: number) => {
    if (node.isText) {
      const expressions = findMathExpressions(node.text || "")
      for (const expr of expressions) {
        const from = pos + expr.from
        const to = pos + expr.to
        const isEditing = editingSet.has(from)

        if (isEditing) {
          // Edit mode: no widget, no hide - user sees and edits $...$ directly
          decorations.push(
            Decoration.inline(from, to, { class: "math-editing" })
          )
        } else {
          // View mode: widget shows KaTeX, source hidden
          decorations.push(
            Decoration.widget(from, () => {
              const el = document.createElement(expr.display ? "div" : "span")
              el.className = expr.display ? "math-katex-display" : "math-katex-inline"
              el.contentEditable = "false"
              el.setAttribute("data-math-from", String(from))
              el.setAttribute("data-math-to", String(to))
              try {
                if (_katex) { _katex.render(expr.content, el, { displayMode: expr.display, throwOnError: false }) } else { el.textContent = expr.content; _katexReady.then(() => {}) }
              } catch { el.textContent = expr.content }
              return el
            })
          )
          decorations.push(
            Decoration.inline(from, to, { class: "math-source" })
          )
        }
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
        if (!tr.docChanged && !tr.getMeta("mathEdit")) return old
        return buildDecorations(tr.doc)
      },
    },
    props: {
      decorations(state) { return mathKey.getState(state) },
    },
    view(editorView) {
      const onClick = (e: MouseEvent) => {
        const target = e.target as HTMLElement
        const mathEl = target.closest(".math-katex-inline, .math-katex-display") as HTMLElement | null
        if (mathEl) {
          e.preventDefault()
          e.stopPropagation()
          const from = parseInt(mathEl.getAttribute("data-math-from") || "", 10)
          const to = parseInt(mathEl.getAttribute("data-math-to") || "", 10)
          if (from >= 0 && to > from) {
            editingSet.add(from)
            const tr = editorView.state.tr
            tr.setSelection(TextSelection.create(editorView.state.doc, from, to))
            tr.setMeta("mathEdit", true)
            editorView.dispatch(tr)
          }
          return
        }
        // Click outside editing math - exit edit mode
        if (editingSet.size > 0) {
          // If clicking inside a math-editing element, stay in edit mode
          if (target.closest(".math-editing")) return
          editingSet.clear()
          editorView.dispatch(editorView.state.tr.setMeta("mathEdit", true))
        }
      }

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape" && editingSet.size > 0) {
          editingSet.clear()
          editorView.dispatch(editorView.state.tr.setMeta("mathEdit", true))
        }
      }

      editorView.dom.addEventListener("click", onClick, true)
      editorView.dom.addEventListener("keydown", onKeyDown)

      return {
        destroy() {
          editorView.dom.removeEventListener("click", onClick, true)
          editorView.dom.removeEventListener("keydown", onKeyDown)
        },
      }
    },
  })
})
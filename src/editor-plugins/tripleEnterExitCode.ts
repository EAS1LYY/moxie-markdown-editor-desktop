import { $prose } from "@milkdown/kit/utils"
import { Plugin, PluginKey } from "@milkdown/kit/prose/state"
import type { ResolvedPos } from "@milkdown/kit/prose/model"
import { exitCode } from "@milkdown/kit/prose/commands"

const key = new PluginKey("TRIPLE_ENTER_EXIT_CODE")

function isInCodeBlock($pos: ResolvedPos): boolean {
  for (let d = $pos.depth; d > 0; d--) {
    if ($pos.node(d).type.spec.code) return true
  }
  return false
}

function isOnEmptyLine($pos: ResolvedPos): boolean {
  const text = $pos.parent.textContent
  const off = $pos.parentOffset
  const lineStart = text.lastIndexOf("\n", off - 1)
  const lineEnd = text.indexOf("\n", off)
  const currentLine =
    lineEnd === -1 ? text.slice(lineStart + 1) : text.slice(lineStart + 1, lineEnd)
  return currentLine.trim() === ""
}

export const tripleEnterExitCodePlugin = $prose(() => {
  let enterCount = 0

  return new Plugin({
    key,
    view(editorView) {
      // Use capture phase to intercept before CodeMirror eats the event
      const handler = (event: KeyboardEvent) => {
        if (event.key !== "Enter") {
          enterCount = 0
          return
        }

        const { state, dispatch } = editorView
        const $from = state.selection.$from

        if (!isInCodeBlock($from)) {
          enterCount = 0
          return
        }

        if (isOnEmptyLine($from)) {
          enterCount++
          if (enterCount >= 3) {
            enterCount = 0
            event.preventDefault()
            event.stopImmediatePropagation()

            // Find the code_block node
            let codeBlockDepth = -1
            for (let d = $from.depth; d > 0; d--) {
              if ($from.node(d).type.spec.code) {
                codeBlockDepth = d
                break
              }
            }
            if (codeBlockDepth < 0) return

            // Delete trailing whitespace/empty lines from last content to cursor
            const blockStart = $from.start(codeBlockDepth)
            let lastContentPos = blockStart
            const doc = state.doc
            for (let pos = $from.pos - 1; pos >= blockStart; pos--) {
              const char = doc.textBetween(pos, pos + 1)
              if (char !== "\n" && char !== " " && char !== "\t") {
                lastContentPos = pos + 1
                break
              }
            }

            if (lastContentPos < $from.pos) {
              const tr = state.tr
              tr.delete(lastContentPos, $from.pos)
              dispatch(tr)
            }

            // Exit the code block
            setTimeout(() => {
              exitCode(editorView.state, editorView.dispatch)
              editorView.focus()
            }, 0)
          }
        } else {
          enterCount = 1
        }
      }

      editorView.dom.addEventListener("keydown", handler, true)

      return {
        destroy() {
          editorView.dom.removeEventListener("keydown", handler, true)
        }
      }
    }
  })
})

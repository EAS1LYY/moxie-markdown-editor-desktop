import { Plugin, PluginKey } from '@milkdown/kit/prose/state'
import { Decoration, DecorationSet } from '@milkdown/kit/prose/view'
import { $prose } from '@milkdown/kit/utils'
import { getCodeBlockTokens } from './highlight'

const codeHighlightKey = new PluginKey('CODE_HIGHLIGHT')

function buildDecorations(doc: any): DecorationSet {
  const decorations: Decoration[] = []
  let codeBlockCount = 0
  let totalTokens = 0
  doc.descendants((node: any, pos: number) => {
    if (node.type.name === 'code_block') {
      codeBlockCount++

      const tokens = getCodeBlockTokens(node, pos)
      totalTokens += tokens.length
      for (const t of tokens) {
        decorations.push(
          Decoration.inline(t.from, t.to, {
            class: t.classes.join(' '),
          })
        )
      }
    }
    return true
  })

  return DecorationSet.create(doc, decorations)
}

export const codeHighlightPlugin = $prose(() => {

  return new Plugin({
    key: codeHighlightKey,
    state: {
      init(_, { doc }) {

        return buildDecorations(doc)
      },
      apply(tr, old) {

        if (!tr.docChanged) return old
        const result = buildDecorations(tr.doc)
        return result
      },
    },
    props: {
      decorations(state) {
        const deco = codeHighlightKey.getState(state)
        return deco
      },
    },
  })
})

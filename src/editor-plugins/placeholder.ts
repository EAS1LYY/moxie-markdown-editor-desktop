import { $prose } from '@milkdown/kit/utils'
import { Plugin, PluginKey } from '@milkdown/kit/prose/state'

const key = new PluginKey('EDITOR_PLACEHOLDER')

export const placeholderPlugin = $prose(() => {
  return new Plugin({
    key,
    props: {
      attributes: (state) => {
        const doc = state.doc
        const isEmpty =
          doc.childCount === 1 &&
          doc.firstChild?.type.name === 'paragraph' &&
          doc.firstChild.content.size === 0
        return {
          'data-placeholder': isEmpty ? '开始输入 Markdown...' : ''
        }
      }
    }
  })
})

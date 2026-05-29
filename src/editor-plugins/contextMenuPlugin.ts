import { $prose } from '@milkdown/kit/utils'
import { Plugin, PluginKey } from '@milkdown/kit/prose/state'
import { contextMenuBridge } from './contextMenuBridge'

const key = new PluginKey('EDITOR_CONTEXT_MENU')

export const contextMenuPlugin = $prose((ctx) => {
  return new Plugin({
    key,
    view(view) {
      // Initialize the bridge immediately when the ProseMirror view is created,
      // so CodeBlockLanguage and syntax highlighting can access it immediately.
      contextMenuBridge.init(view, ctx)
      return {}
    },
    props: {
      handleDOMEvents: {
        contextmenu(view, event) {
          event.preventDefault()
          contextMenuBridge.show(event.clientX, event.clientY, view, ctx)
          return true
        }
      }
    }
  })
})

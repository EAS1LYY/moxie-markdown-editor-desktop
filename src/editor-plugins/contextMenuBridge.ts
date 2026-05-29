import type { EditorView } from '@milkdown/kit/prose/view'
import type { Ctx } from '@milkdown/kit/ctx'

export type MenuAction =
  | 'copy'
  | 'cut'
  | 'delete'
  | 'bold'
  | 'italic'
  | 'inlineCode'
  | 'link'
  | 'blockquote'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6 }
  | { type: 'insert'; target: 'hr' | 'table' | 'codeBlock' | 'image' }
  | { type: 'codeLang'; lang: string }

export type MenuState = {
  visible: boolean
  x: number
  y: number
}

type StateListener = (state: MenuState) => void

const stateListeners = new Set<StateListener>()
let menuState: MenuState = { visible: false, x: 0, y: 0 }
let _view: EditorView | null = null
let _ctx: Ctx | null = null

export const contextMenuBridge = {
  getState: () => menuState,

  onStateChange: (fn: StateListener) => {
    stateListeners.add(fn)
    return () => {
      stateListeners.delete(fn)
    }
  },

  show: (x: number, y: number, view: EditorView, ctx: Ctx) => {
    _view = view
    _ctx = ctx
    menuState = { visible: true, x, y }
    stateListeners.forEach((fn) => fn(menuState))
  },

  hide: () => {
    menuState = { visible: false, x: 0, y: 0 }
    stateListeners.forEach((fn) => fn(menuState))
  },

  // Called by MarkdownEditor when editor is fully initialized,
  // so CodeBlockLanguage and highlighting can access the view immediately.
  init: (view: EditorView, ctx: Ctx) => {
    _view = view
    _ctx = ctx
  },

  getView: () => _view,
  getCtx: () => _ctx,

  // Content change notification for word count / outline
  _contentListeners: new Set<() => void>(),
  onContentChange: (fn: () => void) => {
    contextMenuBridge._contentListeners.add(fn)
    return () => { contextMenuBridge._contentListeners.delete(fn) }
  },
  notifyContentChange: () => {
    contextMenuBridge._contentListeners.forEach(fn => fn())
  }
}

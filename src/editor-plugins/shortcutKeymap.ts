import { $prose } from '@milkdown/kit/utils'
import { Plugin, PluginKey } from '@milkdown/kit/prose/state'
import { toggleMark, setBlockType, wrapIn } from '@milkdown/kit/prose/commands'
import { wrapInList } from '@milkdown/kit/prose/schema-list'
import type { Command } from '@milkdown/kit/prose/state'

const key = new PluginKey('SHORTCUT_KEYMAP')

function parseShortcut(shortcut: string): string {
  let result = shortcut
  result = result.replace(/Key(\w)/g, (_m: string, letter: string) => letter.toLowerCase())
  return result
}

function getCommands(schema: any): Record<string, Command> {
  const cmds: Record<string, Command> = {}

  if (schema.marks.strong) cmds['bold'] = toggleMark(schema.marks.strong)
  if (schema.marks.em) cmds['italic'] = toggleMark(schema.marks.em)
  else if (schema.marks['italic']) cmds['italic'] = toggleMark(schema.marks['italic'])
  if (schema.marks.link) cmds['link'] = (state, dispatch) => {
    if (dispatch) {
      try {
        const url = window.prompt?.('输入链接 URL:')
        if (url) return toggleMark(schema.marks.link, { href: url })(state, dispatch)
      } catch {
        // prompt not available, silently fail
      }
      return false
    }
    return true
  }
  const codeMark = schema.marks.code || schema.marks['inline_code'] || schema.marks['code_mark']
    || (() => { const found = Object.keys(schema.marks).find(k => k.toLowerCase().includes('code')); return found ? schema.marks[found] : null })()
  if (codeMark) cmds['inlineCode'] = toggleMark(codeMark)
  if (schema.nodes.heading) {
    cmds['heading1'] = setBlockType(schema.nodes.heading, { level: 1 })
    cmds['heading2'] = setBlockType(schema.nodes.heading, { level: 2 })
    cmds['heading3'] = setBlockType(schema.nodes.heading, { level: 3 })
  }
  if (schema.nodes.blockquote) cmds['blockquote'] = wrapIn(schema.nodes.blockquote)
  if (schema.nodes.bullet_list) cmds['bulletList'] = wrapInList(schema.nodes.bullet_list)
  if (schema.nodes.ordered_list) cmds['orderedList'] = wrapInList(schema.nodes.ordered_list)
  if (schema.nodes.code_block) {
    cmds['codeBlock'] = (state, dispatch) => {
      if (dispatch) {
        const node = schema.nodes.code_block.create()
        dispatch(state.tr.replaceSelectionWith(node))
        return true
      }
      return true
    }
  }
  if (schema.nodes.horizontal_rule) {
    cmds['horizontalRule'] = (state, dispatch) => {
      if (dispatch) {
        const node = schema.nodes.horizontal_rule.create()
        dispatch(state.tr.replaceSelectionWith(node))
        return true
      }
      return true
    }
  }

  return cmds
}

function loadShortcutsSync(): Array<{ id: string; keys: string }> {
  try {
    const saved = localStorage.getItem('md-editor-shortcuts')
    if (saved) return JSON.parse(saved)
  } catch {}
  return [
    { id: 'bold', keys: 'Mod-KeyB' },
    { id: 'italic', keys: 'Mod-KeyI' },
    { id: 'link', keys: 'Mod-KeyK' },
    { id: 'inlineCode', keys: 'Mod-Shift-KeyK' },
    { id: 'heading1', keys: 'Mod-Shift-Key1' },
    { id: 'heading2', keys: 'Mod-Shift-Key2' },
    { id: 'heading3', keys: 'Mod-Shift-Key3' },
    { id: 'blockquote', keys: 'Mod-Shift-KeyB' },
    { id: 'bulletList', keys: 'Mod-Shift-KeyU' },
    { id: 'orderedList', keys: 'Mod-Shift-KeyO' },
    { id: 'codeBlock', keys: 'Mod-Shift-KeyC' },
    { id: 'horizontalRule', keys: 'Mod-Shift-KeyH' },
  ]
}

function keyName(event: KeyboardEvent): string {
  const parts: string[] = []
  if (event.metaKey || event.ctrlKey) parts.push('Mod')
  if (event.altKey) parts.push('Alt')
  if (event.shiftKey) parts.push('Shift')
  let k = event.key
  if (k === '/') k = 'Slash'
  else if (k.length === 1) k = k.toLowerCase()
  parts.push(k)
  return parts.join('-')
}

export const shortcutKeymapPlugin = $prose(() => {
  return new Plugin({
    key,
    props: {
      handleKeyDown(view, event) {
        const bindings = buildKeymap(view.state.schema)
        const kStr = keyName(event)
        const cmd = bindings[kStr]
        if (cmd) {
          const result = cmd(view.state, view.dispatch, view)
          if (result) {
            event.preventDefault()
            return true
          }
        }
        return false
      }
    }
  })
})

function buildKeymap(schema: any): Record<string, Command> {
  const shortcuts = loadShortcutsSync()
  const cmds = getCommands(schema)
  const bindings: Record<string, Command> = {}
  for (const s of shortcuts) {
    const cmd = cmds[s.id]
    if (cmd) {
      bindings[parseShortcut(s.keys)] = cmd
    }
  }
  return bindings
}

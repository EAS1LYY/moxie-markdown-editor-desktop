import { useEffect, useCallback } from 'react'
import { Milkdown, MilkdownProvider, useEditor } from '@milkdown/react'
import { Editor, rootCtx, defaultValueCtx } from '@milkdown/kit/core'
import { commonmark } from '@milkdown/kit/preset/commonmark'
import { gfm } from '@milkdown/kit/preset/gfm'
import { history } from '@milkdown/kit/plugin/history'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { getMarkdown } from '@milkdown/kit/utils'
import { replaceAll, insert } from '@milkdown/kit/utils'
import { useEditorStore } from '../store/editorStore'
import { placeholderPlugin } from '../editor-plugins/placeholder'
import { tripleEnterExitCodePlugin } from '../editor-plugins/tripleEnterExitCode'
import { upload, uploadConfig } from '@milkdown/kit/plugin/upload'
import { contextMenuBridge } from '../editor-plugins/contextMenuBridge'
import { contextMenuPlugin } from '../editor-plugins/contextMenuPlugin'
import { shortcutKeymapPlugin } from '../editor-plugins/shortcutKeymap'
import { codeHighlightPlugin } from '../editor-plugins/codeHighlightPlugin'
import WordCount from './WordCount'
import TableToolbar from './TableToolbar'
import CodeBlockLanguage from './CodeBlockLanguage'

export default function MarkdownEditor() {
  return (
    <MilkdownProvider>
      <MilkdownEditorInner />
    </MilkdownProvider>
  )
}

function MilkdownEditorInner() {
  const markDirty = useEditorStore((s) => s.markDirty)
  const shortcuts = useEditorStore((s) => s.shortcuts)

  const { loading, get } = useEditor(
    (root) => {
      return Editor.make()
        .config((ctx) => {
          ctx.set(rootCtx, root)
          ctx.set(defaultValueCtx, '')
          const listenerCtxInstance = ctx.get(listenerCtx)
          listenerCtxInstance.markdownUpdated(() => {
            markDirty()
            contextMenuBridge.notifyContentChange()
          })
          ctx.update(uploadConfig.key, (prev) => ({
            ...prev,
            enableHtmlFileUploader: true
          }))
        })
        .use(commonmark)
        .use(gfm)
        .use(history)
        .use(listener)
        .use(placeholderPlugin)
        .use(tripleEnterExitCodePlugin)
        .use(upload)
        .use(contextMenuPlugin)
        .use(shortcutKeymapPlugin)
        .use(codeHighlightPlugin)
    },
    []
  )

  useEffect(() => {
    if (loading) return

    const editor = get()
    if (!editor) return

    useEditorStore.getState().registerEditor(
      () => {
        const ed = get()
        if (!ed) return ''
        try {
          return ed.action(getMarkdown())
        } catch {
          return ''
        }
      },
      (markdown: string) => {
        const ed = get()
        if (!ed) return
        try {
          ed.action(replaceAll(markdown))
          // Restore focus after content replacement
          let restoreSerial = 0
          const restoreFocus = () => {
            restoreSerial++
            const currentSerial = restoreSerial
            setTimeout(() => {
              // Only run if no newer restore was scheduled
              if (currentSerial !== restoreSerial) return
              const pm = document.querySelector('.ProseMirror') as HTMLElement | null
              if (pm && document.activeElement !== pm) {
                pm.setAttribute('contenteditable', 'true')
                pm.focus()
              }
            }, 50)
          }
          restoreFocus()
          // Backup attempt after a longer delay
          setTimeout(() => {
            const pm = document.querySelector('.ProseMirror') as HTMLElement | null
            if (pm && document.activeElement !== pm) {
              pm.setAttribute('contenteditable', 'true')
              pm.focus()
            }
          }, 300)
        } catch {
          // If replaceAll fails, try to recover
        }
      },
      (md: string) => {
        const ed = get()
        if (!ed) return
        try {
          ed.action(insert(md))
          setTimeout(() => {
            const pm = document.querySelector('.ProseMirror') as HTMLElement | null
            pm?.focus()
          }, 30)
        } catch {
          // fallback
        }
      }
    )
  }, [loading, get])

  const handleWrapperClick = useCallback((e: React.MouseEvent) => {
    // Only handle clicks on the wrapper background (not on editor content)
    if (e.target === e.currentTarget) {
      const pm = (e.currentTarget as HTMLElement).querySelector('.ProseMirror') as HTMLElement | null
      if (pm) {
        pm.focus()
      }
    }
  }, [])

  // Ensure editor stays editable
  useEffect(() => {
    const interval = setInterval(() => {
      const pm = document.querySelector('.ProseMirror') as HTMLElement | null
      if (pm && pm.getAttribute('contenteditable') !== 'true') {
        pm.setAttribute('contenteditable', 'true')
      }
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="editor-wrapper" onClick={handleWrapperClick}>
      <Milkdown />
      <WordCount />
      <TableToolbar />
      <CodeBlockLanguage />
    </div>
  )
}

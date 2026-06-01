import { useEffect, useCallback, useState } from 'react'
import { Milkdown, MilkdownProvider, useEditor } from '@milkdown/react'
import { Editor, rootCtx, defaultValueCtx } from '@milkdown/kit/core'
import { commonmark } from '@milkdown/kit/preset/commonmark'
import { gfm } from '@milkdown/kit/preset/gfm'
import { history } from '@milkdown/kit/plugin/history'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { editorViewCtx } from '@milkdown/kit/core'
import { getMarkdown } from '@milkdown/kit/utils'
import { replaceAll, insert } from '@milkdown/kit/utils'
import { upload, uploadConfig } from '@milkdown/kit/plugin/upload'
import { useEditorStore } from '../store/editorStore'
import { placeholderPlugin } from '../editor-plugins/placeholder'
import { tripleEnterExitCodePlugin } from '../editor-plugins/tripleEnterExitCode'
import { contextMenuBridge } from '../editor-plugins/contextMenuBridge'
import { contextMenuPlugin } from '../editor-plugins/contextMenuPlugin'
import { shortcutKeymapPlugin } from '../editor-plugins/shortcutKeymap'
import { codeHighlightPlugin } from '../editor-plugins/codeHighlightPlugin'
import { emojiAutocompletePlugin } from './emojiAutocomplete'
import { mathRenderPlugin } from './mathRenderPlugin'
import { mermaidPlugin } from './mermaidPlugin'
import Breadcrumb from './Breadcrumb'
import MiniMap from './MiniMap'
import WordCount from './WordCount'
import TableToolbar from './TableToolbar'
import CodeBlockLanguage from './CodeBlockLanguage'
import FloatingToolbar from './FloatingToolbar'
import SearchPanel from './SearchPanel'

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
  const sourceView = useEditorStore((s) => s.sourceView)
  const focusMode = useEditorStore((s) => s.focusMode)
  const spellCheckEnabled = useEditorStore((s) => s.spellCheckEnabled)
  const features = useEditorStore((s) => s.features)
  const [showSearch, setShowSearch] = useState(false)
  const [sourceText, setSourceText] = useState("")

  const { loading, get } = useEditor(
    (root) => {
      const plugins: any[] = [
        commonmark, gfm, history, listener, placeholderPlugin,
        tripleEnterExitCodePlugin, upload, contextMenuPlugin,
        shortcutKeymapPlugin, codeHighlightPlugin,
        emojiAutocompletePlugin, mathRenderPlugin, mermaidPlugin
      ]

      const editor = Editor.make()
        .config((ctx) => {
          ctx.set(rootCtx, root)
          ctx.set(defaultValueCtx, '')
          const lctx = ctx.get(listenerCtx)
          lctx.mounted(() => {
            const view = ctx.get(editorViewCtx)
            contextMenuBridge.init(view, ctx)
          })
          lctx.markdownUpdated(() => {
            markDirty()
            contextMenuBridge.notifyContentChange()
          })
          ctx.update(uploadConfig.key, (prev) => ({
            ...prev,
            enableHtmlFileUploader: true
          }))
        })
      plugins.forEach(p => {
        if (Array.isArray(p)) p.forEach(x => editor.use(x))
        else editor.use(p)
      })
      return editor
    },
    []
  )

  useEffect(() => {
    if (loading) return
    const editor = get()
    if (!editor) return

    useEditorStore.getState().registerEditor(
      () => { const ed = get(); if (!ed) return ''; try { return ed.action(getMarkdown()) } catch { return '' } },
      (markdown: string) => {
        const ed = get(); if (!ed) return
        try {
          ed.action(replaceAll(markdown))

          let restoreSerial = 0
          // Scroll to top after loading content
          const wrapper = document.querySelector(".editor-wrapper") as HTMLElement | null
          if (wrapper) wrapper.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
          const restoreFocus = () => {
            restoreSerial++
            const cs = restoreSerial
            setTimeout(() => {
              if (cs !== restoreSerial) return
              const pm = document.querySelector('.ProseMirror') as HTMLElement | null
              if (pm && document.activeElement !== pm) { pm.setAttribute('contenteditable', 'true'); pm.focus() }
            }, 50)
          }
          restoreFocus()
          setTimeout(() => {
            const pm = document.querySelector('.ProseMirror') as HTMLElement | null
            if (pm && document.activeElement !== pm) { pm.setAttribute('contenteditable', 'true'); pm.focus() }
          }, 300)
        } catch {}
      },
      (md: string) => {
        const ed = get(); if (!ed) return
        try {
          ed.action(insert(md))
          setTimeout(() => { const pm = document.querySelector('.ProseMirror') as HTMLElement | null; pm?.focus() }, 30)
        } catch {}
      }
    )
  }, [loading, get])


  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key === "f" && !e.shiftKey) { e.preventDefault(); setShowSearch(true); return }
      if (mod && e.shiftKey && e.key === "F") { e.preventDefault(); useEditorStore.getState().setShowGlobalSearch(true); return }
      if (mod && e.key === "e" && !e.shiftKey) { e.preventDefault(); useEditorStore.getState().toggleSidebar(); return }
      if (mod && e.key === "/") { e.preventDefault(); useEditorStore.getState().toggleSourceView(); return }
      if (mod && e.shiftKey && e.key === "P") { e.preventDefault(); useEditorStore.getState().toggleFocusMode(); return }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])


  const handleWrapperClick = useCallback((e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      const pm = (e.currentTarget as HTMLElement).querySelector('.ProseMirror') as HTMLElement | null
      if (pm) pm.focus()
    }
  }, [])


  // Image click -> preview
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === "IMG" && useEditorStore.getState().features.imagePreviewEnabled) {
        const src = target.getAttribute("src") || ""
        if (src) { e.preventDefault(); useEditorStore.getState().setShowImageViewer(src) }
      }
    }
    document.addEventListener("dblclick", handler)
    return () => document.removeEventListener("dblclick", handler)
  }, [])

  // Rich text copy
  useEffect(() => {
    if (!features.richTextCopyEnabled) return
    const handler = (e: ClipboardEvent) => {
      const editor = document.querySelector(".ProseMirror") as HTMLElement | null
      if (!editor || !e.clipboardData) return
      const sel = window.getSelection()
      if (!sel || sel.rangeCount === 0) return
      if (!editor.contains(sel.anchorNode)) return
      const range = sel.getRangeAt(0)
      const container = document.createElement("div")
      container.appendChild(range.cloneContents())
      const html = container.innerHTML
      if (html) {
        e.clipboardData.setData("text/html", html)
        // Don't prevent default - allow text/plain too
      }
    }
    document.addEventListener("copy", handler)
    return () => document.removeEventListener("copy", handler)
  }, [features.richTextCopyEnabled])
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

  // Source view sync
  useEffect(() => {
    const ed = get()
    if (!ed || loading) return
    if (sourceView) {
      const md = ed.action(getMarkdown())
      setSourceText(md)
    }
  }, [sourceView, loading, get])
  // Spell check sync to DOM via polling
  useEffect(() => {
    const apply = () => {
      const pm = document.querySelector(".ProseMirror") as HTMLElement | null
      const target = spellCheckEnabled ? "true" : "false"
      if (pm && pm.getAttribute("spellcheck") !== target) {
        pm.setAttribute("spellcheck", target)
      }
    }
    apply()
    const int = setInterval(apply, 1000)
    return () => { clearInterval(int) }
  }, [spellCheckEnabled])



  const handleSourceChange = (text: string) => { setSourceText(text) }

  const commitSourceChange = () => {
    useEditorStore.getState().setMarkdown(sourceText)
    useEditorStore.getState().setSourceView(false)
  }

  return (
    <div className={"editor-wrapper"  + (focusMode ? " focus-mode" : "")} onClick={handleWrapperClick}>
      <Breadcrumb />
      <FloatingToolbar />
      <SearchPanel visible={showSearch} onClose={() => setShowSearch(false)} />
      {sourceView && (
        <div className="source-view-container">
          <textarea
            className="source-view-textarea"
            value={sourceText}
            onChange={(e) => handleSourceChange(e.target.value)}
            onBlur={commitSourceChange}
            onKeyDown={(e) => {
              if (e.key === "Escape") { e.preventDefault(); useEditorStore.getState().setSourceView(false) }
            }}
            autoFocus
            spellCheck={spellCheckEnabled}
          />
          <div className="source-view-hint">直接编辑 Markdown 源码。点击编辑器外部或按 Esc 返回预览。</div>
        </div>
      )}
      <div style={{ display: sourceView ? "none" : "block", width: "100%" }}>
        <Milkdown />
      </div>
      <WordCount />
      <TableToolbar />
      <CodeBlockLanguage />
      <MiniMap />
    </div>
  )
}

import { useEffect, useCallback, useState } from 'react'
import { Milkdown, MilkdownProvider, useEditor } from '@milkdown/react'
import { Editor, rootCtx, defaultValueCtx } from '@milkdown/kit/core'
import { commonmark } from '@milkdown/kit/preset/commonmark'
import { gfm } from '@milkdown/kit/preset/gfm'
import { history } from '@milkdown/kit/plugin/history'
import { clipboard } from '@milkdown/plugin-clipboard'
import { trailing } from '@milkdown/plugin-trailing'
import { indent } from '@milkdown/plugin-indent'
import { cursor } from '@milkdown/plugin-cursor'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { editorViewCtx } from '@milkdown/kit/core'
import { getMarkdown } from '@milkdown/kit/utils'
import { replaceAll, insert } from '@milkdown/kit/utils'
import { closeHistory } from 'prosemirror-history'
import { upload, uploadConfig } from '@milkdown/kit/plugin/upload'
import { useEditorStore } from '../store/editorStore'
import { placeholderPlugin } from '../editor-plugins/placeholder'
import { tripleEnterExitCodePlugin } from '../editor-plugins/tripleEnterExitCode'
import { contextMenuBridge } from '../editor-plugins/contextMenuBridge'
import { contextMenuPlugin } from '../editor-plugins/contextMenuPlugin'
import { linkClickPlugin } from '../editor-plugins/linkClickPlugin'
import { shortcutKeymapPlugin } from '../editor-plugins/shortcutKeymap'
import { codeHighlightPlugin } from '../editor-plugins/codeHighlightPlugin'
import { emojiAutocompletePlugin } from './emojiAutocomplete'
import { mathRenderPlugin } from './mathRenderPlugin'
import { codeBlockComponent, codeBlockConfig } from '@milkdown/kit/component/code-block'
import { tableBlock, tableBlockConfig } from '@milkdown/kit/component/table-block'
import { languages as cmLanguages } from '@codemirror/language-data'
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { mermaidPlugin, mermaidConfig, mergeMermaidConfig } from './mermaidPlugin'
import { block, configureBlockHandle } from '../editor-plugins/blockHandle'
import { linkTooltip, configureLinkTooltip } from '../editor-plugins/linkTooltip'
import { slashPlugin, configureSlashMenu } from '../editor-plugins/slashMenu'
import Breadcrumb from './Breadcrumb'
import MiniMap from './MiniMap'
import WordCount from './WordCount'
import FloatingToolbar from './FloatingToolbar'
import SearchPanel from './SearchPanel'


const T = {
  addRow: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="7" width="12" height="2" rx="1" fill="currentColor"/><rect x="7" y="2" width="2" height="12" rx="1" fill="currentColor"/></svg>`,
  addCol: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="7" width="12" height="2" rx="1" fill="currentColor"/><rect x="7" y="2" width="2" height="12" rx="1" fill="currentColor"/></svg>`,
  deleteRow: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="7" width="12" height="2" rx="1" fill="currentColor"/></svg>`,
  deleteCol: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="7" width="12" height="2" rx="1" fill="currentColor"/></svg>`,
  alignLeft: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="3" width="8" height="2" rx="1" fill="currentColor"/><rect x="2" y="7" width="12" height="2" rx="1" fill="currentColor"/><rect x="2" y="11" width="6" height="2" rx="1" fill="currentColor"/></svg>`,
  alignCenter: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="4" y="3" width="8" height="2" rx="1" fill="currentColor"/><rect x="2" y="7" width="12" height="2" rx="1" fill="currentColor"/><rect x="5" y="11" width="6" height="2" rx="1" fill="currentColor"/></svg>`,
  alignRight: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="6" y="3" width="8" height="2" rx="1" fill="currentColor"/><rect x="2" y="7" width="12" height="2" rx="1" fill="currentColor"/><rect x="8" y="11" width="6" height="2" rx="1" fill="currentColor"/></svg>`,
  dragHandle: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="5" width="12" height="2" rx="1" fill="currentColor"/><rect x="2" y="9" width="12" height="2" rx="1" fill="currentColor"/></svg>`,
}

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
        commonmark, gfm, history, clipboard, trailing, cursor, ...indent, listener, placeholderPlugin,
        tripleEnterExitCodePlugin, upload, contextMenuPlugin,
        linkClickPlugin,
        shortcutKeymapPlugin, codeHighlightPlugin, ...codeBlockComponent, ...tableBlock,
        ...block, linkTooltip, slashPlugin, emojiAutocompletePlugin, mathRenderPlugin, mermaidPlugin
      ]

      const editor = Editor.make()
        .config((ctx) => {
          ctx.set(rootCtx, root)
          const storeState = useEditorStore.getState()
          ctx.set(defaultValueCtx, storeState._pendingContent ?? '')
          if (storeState._pendingContent) useEditorStore.setState({ _pendingContent: null })
          const lctx = ctx.get(listenerCtx)
          lctx.mounted(() => {
            const view = ctx.get(editorViewCtx)
            contextMenuBridge.init(view, ctx); contextMenuBridge.notifyContentChange()
          })
          lctx.markdownUpdated(() => {
            markDirty()
            contextMenuBridge.notifyContentChange()
          })
          ctx.update(uploadConfig.key, (prev) => ({
            ...prev,
            enableHtmlFileUploader: true
          }))
          ctx.update(codeBlockConfig.key, (prev) => ({
            ...prev,
            languages: cmLanguages,
            extensions: [
              syntaxHighlighting(HighlightStyle.define([
                { tag: tags.comment, class: 'tok-comment' },
                { tag: tags.keyword, class: 'tok-keyword' },
                { tag: tags.string, class: 'tok-string' },
                { tag: tags.number, class: 'tok-number' },
                { tag: tags.function(tags.variableName), class: 'tok-function' },
                { tag: tags.typeName, class: 'tok-typeName' },
                { tag: tags.variableName, class: 'tok-variableName' },
                { tag: tags.propertyName, class: 'tok-propertyName' },
                { tag: tags.operator, class: 'tok-operator' },
                { tag: tags.punctuation, class: 'tok-punctuation' },
                { tag: tags.regexp, class: 'tok-regex' },
              ])),
            ],
          }))

          ctx.update(tableBlockConfig.key, (prev: any) => ({
            ...prev,
            renderButton: (type: string) => {
              switch (type) {
                case "add_row": return T.addRow
                case "add_col": return T.addCol
                case "delete_row": return T.deleteRow
                case "delete_col": return T.deleteCol
                case "align_col_left": return T.alignLeft
                case "align_col_center": return T.alignCenter
                case "align_col_right": return T.alignRight
                case "col_drag_handle": return T.dragHandle
                case "row_drag_handle": return T.dragHandle
                default: return ""
              }
            },
          }))
          mergeMermaidConfig({
            mermaidOptions: {
              startOnLoad: false,
              theme: 'default',
              securityLevel: 'loose',
              maxTextSize: 50000,
              maxEdges: 500,
            },
            placeholder: '?????...',
            errorPrefix: 'Mermaid Error: '
          })
          configureBlockHandle(ctx)
          configureLinkTooltip(ctx)
          configureSlashMenu(ctx)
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

          // Reset undo history for new file (prevents Ctrl+Z from reverting to previous file)
          setTimeout(() => {
            const ed2 = get(); if (!ed2) return
            try {
              ed2.action((ctx: any) => {
                const view = ctx.get(editorViewCtx)
                if (view) view.dispatch(closeHistory(view.state.tr))
                return true
              })
            } catch {}
          }, 10)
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
      if (mod && e.code === "KeyP" && !e.shiftKey) { e.preventDefault(); useEditorStore.getState().toggleCommandPalette(); return }
      if (mod && e.key === "/") { e.preventDefault(); useEditorStore.getState().toggleSourceView(); return }
      if (mod && e.code === "KeyP" && e.shiftKey) { e.preventDefault(); useEditorStore.getState().toggleFocusMode(); return }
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
      {!focusMode && <Breadcrumb />}
      {!focusMode && <FloatingToolbar />}
      {!focusMode && <SearchPanel visible={showSearch} onClose={() => setShowSearch(false)} />}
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
          <div className="source-view-hint">???? Markdown ?????????????? Esc ?????????</div>
        </div>
      )}
      <div style={{ display: sourceView ? "none" : "block", width: "100%" }}>
        <Milkdown />
      </div>
      {!focusMode && <WordCount />}
      {!focusMode && <MiniMap />}
    </div>
  )
}












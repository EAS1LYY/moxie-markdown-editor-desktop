import { $prose } from '@milkdown/kit/utils'
import { Plugin, PluginKey } from '@milkdown/kit/prose/state'

const key = new PluginKey('LINK_CLICK_HANDLER')

export const linkClickPlugin = $prose(() => {
  return new Plugin({
    key,
    props: {
      // Ctrl+click: open link in external browser
      handleClick(view, pos, event) {
        if (!event.ctrlKey && !event.metaKey) return false

        const $pos = view.state.doc.resolve(pos)
        const linkMark = $pos.marks().find(m => m.type.name === 'link')
        if (!linkMark) return false

        event.preventDefault()
        event.stopPropagation()

        const href = linkMark.attrs.href || ''
        if (href) {
          try { window.electronAPI.openExternal(href) } catch { window.open(href, '_blank') }
        }
        return true
      },

      // Double-click: edit link URL
      handleDoubleClick(view, pos, event) {
        const $pos = view.state.doc.resolve(pos)
        const linkMark = $pos.marks().find(m => m.type.name === 'link')
        if (!linkMark) return false

        event.preventDefault()
        const currentHref = linkMark.attrs.href || ''

        try {
          const newUrl = window.prompt?.('±à¼­Á´½Ó URL:', currentHref)
          if (newUrl !== null && newUrl !== currentHref) {
            // Find the full range of this link mark
            let from = pos
            let to = pos
            while (from > 0) {
              const prev = view.state.doc.resolve(from - 1)
              if (prev.marks().some((m: any) => m.type.name === 'link')) from--
              else break
            }
            while (to < view.state.doc.content.size) {
              const next = view.state.doc.resolve(to + 1)
              if (next.marks().some((m: any) => m.type.name === 'link')) to++
              else break
            }
            const linkType = view.state.schema.marks.link
            const tr = view.state.tr
              .removeMark(from, to + 1, linkType)
              .addMark(from, to + 1, linkType.create({ href: newUrl }))
            view.dispatch(tr)
          }
        } catch {
          // prompt not available
        }
        return true
      }
    }
  })
})

import { tooltipFactory, TooltipProvider } from "@milkdown/kit/plugin/tooltip"
import { editorViewCtx } from "@milkdown/kit/core"

const editIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`
const removeIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`
const openIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`

class LinkTooltipView {
  private content: HTMLElement
  private provider: TooltipProvider

  constructor(ctx: any) {
    const content = document.createElement("div")
    content.className = "milkdown-tooltip"
    content.innerHTML = `<button class="tooltip-btn tooltip-edit" title="Edit">${editIcon}</button><button class="tooltip-btn tooltip-open" title="Open">${openIcon}</button><button class="tooltip-btn tooltip-remove" title="Remove">${removeIcon}</button>`
    this.content = content

    content.querySelector(".tooltip-edit")?.addEventListener("mousedown", (e) => {
      e.preventDefault()
      const view = ctx.get(editorViewCtx)
      const { state } = view
      const { from } = state.selection
      view.dispatch(state.tr.setSelection(state.selection.constructor.near(state.doc.resolve(from))))
      view.focus()
      this.provider.hide()
    })

    content.querySelector(".tooltip-open")?.addEventListener("mousedown", (e) => {
      e.preventDefault()
      const view = ctx.get(editorViewCtx)
      const { state } = view
      const { from } = state.selection
      const $from = state.doc.resolve(from)
      const linkMark = state.schema.marks.link
      if (linkMark) {
        const mark = $from.marks().find((m: any) => m.type === linkMark)
        if (mark?.attrs?.href) window.open(mark.attrs.href, "_blank")
      }
    })

    content.querySelector(".tooltip-remove")?.addEventListener("mousedown", (e) => {
      e.preventDefault()
      const view = ctx.get(editorViewCtx)
      const { state, dispatch } = view
      const { from, to } = state.selection
      const linkMark = state.schema.marks.link
      if (linkMark) {
        dispatch(state.tr.removeMark(from, to, linkMark))
      }
      view.focus()
      this.provider.hide()
    })

    this.provider = new TooltipProvider({
      content,
      debounce: 100,
      shouldShow: (view) => {
        const { state } = view
        const { from, empty } = state.selection
        if (!empty) return false
        const $from = state.doc.resolve(from)
        const linkMark = state.schema.marks.link
        if (!linkMark) return false
        return $from.marks().some((m: any) => m.type === linkMark)
      },
    })
  }

  // TooltipProvider handles its own lifecycle via the plugin. No manual update needed.
  update = () => {}

  destroy = () => {
    this.provider.destroy()
    this.content.remove()
  }
}

export function configureLinkTooltip(ctx: any) {
  ctx.set(linkTooltip.key, {
    view: () => new LinkTooltipView(ctx),
  })
}

export const linkTooltip = tooltipFactory("LINK_TOOLTIP")

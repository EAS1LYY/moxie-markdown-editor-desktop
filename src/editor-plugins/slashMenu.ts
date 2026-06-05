import { slashFactory, SlashProvider } from "@milkdown/kit/plugin/slash"
import { editorViewCtx } from "@milkdown/kit/core"

interface SlashItem {
  label: string
  description: string
  icon: string
  md: string
}

const heading1Icon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h12M6 6v12M18 6v12"/></svg>`
const heading2Icon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h12M6 6v12M18 8v8c0 1.1-.9 2-2 2h-2"/></svg>`
const heading3Icon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h12M6 6v12M18 8v8c0 1.1-.9 2-2 2h-2M18 9h-2"/></svg>`
const bulletListIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="7" r="1.5"/><circle cx="6" cy="12" r="1.5"/><circle cx="6" cy="17" r="1.5"/><line x1="10" y1="7" x2="20" y2="7"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="17" x2="20" y2="17"/></svg>`
const orderedListIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="10" y1="6" x2="20" y2="6"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="18" x2="20" y2="18"/><text x="3" y="9" font-size="9" fill="currentColor" stroke="none">1</text><text x="3" y="15" font-size="9" fill="currentColor" stroke="none">2</text><text x="3" y="21" font-size="9" fill="currentColor" stroke="none">3</text></svg>`
const blockquoteIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="5" width="4" height="14" rx="1"/><rect x="12" y="7" width="8" height="2" rx="1"/><rect x="12" y="11" width="6" height="2" rx="1"/></svg>`
const codeIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`
const dividerIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="12" x2="20" y2="12"/><circle cx="12" cy="12" r="2"/></svg>`
const tableIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>`

const slashItems: SlashItem[] = [
  { label: "h1", description: "一级标题", icon: heading1Icon, md: "# " },
  { label: "h2", description: "二级标题", icon: heading2Icon, md: "## " },
  { label: "h3", description: "三级标题", icon: heading3Icon, md: "### " },
  { label: "Bullet List", description: "无序列表", icon: bulletListIcon, md: "- " },
  { label: "Ordered List", description: "有序列表", icon: orderedListIcon, md: "1. " },
  { label: "Blockquote", description: "引用块", icon: blockquoteIcon, md: "> " },
  { label: "Code Block", description: "代码块", icon: codeIcon, md: "\`\`\`\n\`\`\`" },
  { label: "Divider", description: "分割线", icon: dividerIcon, md: "---" },
  { label: "Table", description: "表格", icon: tableIcon, md: "\n| Col1 | Col2 | Col3 |\n| --- | --- | --- |\n|  |  |  |\n" },
]

class SlashMenuView {
  private content: HTMLElement
  private provider: SlashProvider
  private selectedIndex = 0
  private ctx: any

  constructor(ctx: any) {
    this.ctx = ctx
    const content = document.createElement("div")
    content.className = "milkdown-slash-menu"
    this.content = content
    this.renderItems()

    this.provider = new SlashProvider({
      content,
      debounce: 50,
      trigger: "/",
    })

    this.provider.onShow = () => {
      this.selectedIndex = 0
      this.highlightSelected()
    }

    // Keyboard navigation
    content.addEventListener("keydown", (e) => {
      e.stopPropagation()
      if (e.key === "ArrowDown") {
        e.preventDefault()
        this.selectedIndex = Math.min(this.selectedIndex + 1, slashItems.length - 1)
        this.highlightSelected()
      } else if (e.key === "ArrowUp") {
        e.preventDefault()
        this.selectedIndex = Math.max(this.selectedIndex - 1, 0)
        this.highlightSelected()
      } else if (e.key === "Enter") {
        e.preventDefault()
        this.executeSelected()
      } else if (e.key === "Escape") {
        this.provider.hide()
      }
    })

    // Click handling
    content.addEventListener("mousedown", (e) => {
      e.preventDefault()
      const target = e.target as HTMLElement
      const item = target.closest(".slash-item") as HTMLElement
      if (item) {
        const index = Number(item.dataset.index)
        if (!isNaN(index) && index < slashItems.length) {
          this.selectedIndex = index
          this.executeSelected()
        }
      }
    })
  }

  private renderItems() {
    this.content.innerHTML = slashItems
      .map(
        (item, i) =>
          `<div class="slash-item" data-index="${i}"><span class="slash-icon">${item.icon}</span><div class="slash-text"><span class="slash-label">${item.label}</span><span class="slash-desc">${item.description}</span></div></div>`
      )
      .join("")
  }

  private highlightSelected() {
    const items = this.content.querySelectorAll(".slash-item")
    items.forEach((item, i) => {
      if (i === this.selectedIndex) {
        item.classList.add("selected")
        item.scrollIntoView({ block: "nearest" })
      } else {
        item.classList.remove("selected")
      }
    })
  }

  private executeSelected() {
    if (this.selectedIndex >= slashItems.length) return
    const item = slashItems[this.selectedIndex]
    const view = this.ctx.get(editorViewCtx)
    const { state, dispatch } = view
    const { from } = state.selection
    // Find the "/" character before cursor and delete from there
    const $pos = state.doc.resolve(from)
    const textBefore = $pos.parent.textContent.slice(0, $pos.parentOffset)
    const slashIdx = textBefore.lastIndexOf("/")
    const deleteFrom = slashIdx >= 0 ? from - (textBefore.length - slashIdx) : from
    const tr = state.tr.delete(deleteFrom, from).insertText(item.md, deleteFrom)
    dispatch(tr)
    this.provider.hide()
    view.focus()
  }

  update = () => {
    // SlashProvider handles its own updates via editorView events
  }

  destroy = () => {
    this.provider.destroy()
    this.content.remove()
  }
}

export function configureSlashMenu(ctx: any) {
  ctx.set(slashPlugin.key, {
    view: () => new SlashMenuView(ctx),
  })
}

export const slashPlugin = slashFactory("SLASH_MENU")

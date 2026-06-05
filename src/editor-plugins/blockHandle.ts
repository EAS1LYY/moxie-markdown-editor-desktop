import { BlockProvider, block, blockConfig } from "@milkdown/kit/plugin/block"
import { editorViewCtx } from "@milkdown/kit/core"
import { findParent } from "@milkdown/kit/prose"

// ============================================
// Block Drag Handle + Insert Dropdown
// ============================================

const dragHandleIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="1.5" fill="currentColor" stroke="none"/><circle cx="15" cy="7" r="1.5" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="9" cy="17" r="1.5" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="1.5" fill="currentColor" stroke="none"/></svg>`
const plusIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`

// SVG icons for dropdown items
const textIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>`
const h1Icon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h12M6 6v12M18 6v12"/></svg>`
const h2Icon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h12M6 6v12M18 8v8c0 1.1-.9 2-2 2h-2"/></svg>`
const h3Icon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 12h12M6 6v12M18 8v8c0 1.1-.9 2-2 2h-2M18 9h-2"/></svg>`
const bulletIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="7" r="1.5"/><circle cx="6" cy="12" r="1.5"/><circle cx="6" cy="17" r="1.5"/><line x1="10" y1="7" x2="20" y2="7"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="17" x2="20" y2="17"/></svg>`
const orderedIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="10" y1="6" x2="20" y2="6"/><line x1="10" y1="12" x2="20" y2="12"/><line x1="10" y1="18" x2="20" y2="18"/><text x="3" y="9" font-size="8" fill="currentColor" stroke="none">1</text><text x="3" y="15" font-size="8" fill="currentColor" stroke="none">2</text><text x="3" y="21" font-size="8" fill="currentColor" stroke="none">3</text></svg>`
const quoteIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="5" width="4" height="14" rx="1"/><rect x="12" y="7" width="8" height="2" rx="1"/><rect x="12" y="11" width="6" height="2" rx="1"/></svg>`
const codeIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`
const dividerIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="12" x2="20" y2="12"/><circle cx="12" cy="12" r="2"/></svg>`
const tableIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>`

interface InsertItem {
  label: string
  icon: string
  md: string
}

const insertMenuItems: InsertItem[] = [
  { label: "Text", icon: textIcon, md: "" },
  { label: "h1", icon: h1Icon, md: "# " },
  { label: "h2", icon: h2Icon, md: "## " },
  { label: "h3", icon: h3Icon, md: "### " },
  { label: "Divider", icon: dividerIcon, md: "---" },
  { label: "Bullet List", icon: bulletIcon, md: "- " },
  { label: "Numbered List", icon: orderedIcon, md: "1. " },
  { label: "Blockquote", icon: quoteIcon, md: "> " },
  { label: "Code Block", icon: codeIcon, md: "\`\`\`\n\`\`\`" },
  { label: "Table", icon: tableIcon, md: "\n| col1 | col2 | col3 |\n| --- | --- | --- |\n|  |  |  |\n" },
]

class BlockHandleView {
  private content: HTMLElement
  private provider: BlockProvider
  private dropdown: HTMLElement | null = null
  private ctx: any
  private pos: number = 0
  private nodeSize: number = 0

  constructor(ctx: any) {
    this.ctx = ctx
    const content = document.createElement("div")
    content.className = "milkdown-block-handle"
    content.innerHTML = `<button class="block-handle-add" title="Insert block">${plusIcon}</button><button class="block-handle-drag" title="Drag to reorder">${dragHandleIcon}</button>`
    this.content = content

    const addBtn = content.querySelector(".block-handle-add") as HTMLElement
    addBtn?.addEventListener("mousedown", (e) => {
      e.preventDefault()
      e.stopPropagation()
      if (this.dropdown) {
        this.closeDropdown()
      } else {
        const active = this.provider.active
        if (!active) return
        this.pos = active.$pos.pos + active.node.nodeSize
        this.nodeSize = active.node.nodeSize
        this.openDropdown()
      }
    })

    const dragBtn = content.querySelector(".block-handle-drag") as HTMLElement
    if (dragBtn) {
      dragBtn.draggable = false
    }

    this.provider = new BlockProvider({
      ctx,
      content,
      getOffset: () => 16,
      getPlacement: ({ active, blockDom }) => {
        if (active.node.type.name === "heading") return "left"
        const dom = active.el
        const domRect = dom.getBoundingClientRect()
        const handleRect = blockDom.getBoundingClientRect()
        const style = window.getComputedStyle(dom)
        const paddingTop = Number.parseInt(style.paddingTop, 10) || 0
        const paddingBottom = Number.parseInt(style.paddingBottom, 10) || 0
        const height = domRect.height - paddingTop - paddingBottom
        return handleRect.height < height ? "left-start" : "left"
      },
    })
    this.update()
  }

  private openDropdown() {
    if (this.dropdown) return
    this.closeDropdown()

    const dd = document.createElement("div")
    dd.className = "block-insert-dropdown"
    insertMenuItems.forEach((item) => {
      const row = document.createElement("div")
      row.className = "block-insert-item"
      row.innerHTML = `<span class="block-insert-icon">${item.icon}</span><span class="block-insert-label">${item.label}</span>`
      row.addEventListener("mousedown", (e) => {
        e.preventDefault()
        e.stopPropagation()
        this.insertMarkdown(item.md)
        this.closeDropdown()
      })
      dd.appendChild(row)
    })

    const handleRect = this.content.getBoundingClientRect()
    dd.style.position = "fixed"
    dd.style.left = handleRect.right + 8 + "px"
    dd.style.top = handleRect.top + "px"

    document.body.appendChild(dd)
    this.dropdown = dd

    const onOutside = (e: MouseEvent) => {
      if (!dd.contains(e.target as Node) && !this.content.contains(e.target as Node)) {
        this.closeDropdown()
        document.removeEventListener("mousedown", onOutside)
      }
    }
    setTimeout(() => document.addEventListener("mousedown", onOutside), 0)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        this.closeDropdown()
        document.removeEventListener("keydown", onKey)
      }
    }
    document.addEventListener("keydown", onKey)
    ;(dd as any).__keyHandler = onKey
  }

  private closeDropdown() {
    if (this.dropdown) {
      const onKey = (this.dropdown as any).__keyHandler
      if (onKey) document.removeEventListener("keydown", onKey)
      this.dropdown.remove()
      this.dropdown = null
    }
  }

  private insertMarkdown(md: string) {
    const view = this.ctx.get(editorViewCtx)
    const { state, dispatch } = view
    // Insert new paragraph after current block
    let tr = state.tr.insert(this.pos, state.schema.nodes.paragraph.create())
    if (md) {
      tr = tr.insertText(md, this.pos + 1)
    }
    dispatch(tr.scrollIntoView())
    this.provider.hide()
    view.focus()
  }

  update = () => { this.provider.update() }
  destroy = () => {
    this.closeDropdown()
    this.provider.destroy()
    this.content.remove()
  }
}

export function configureBlockHandle(ctx: any) {
  ctx.set(blockConfig.key, {
    filterNodes: (pos: any) => {
      const filter = findParent(
        (node: any) => ["table", "blockquote", "math_inline"].includes(node.type.name)
      )(pos)
      if (filter) return false
      return true
    },
  })
  ctx.set(block.key, {
    view: () => new BlockHandleView(ctx),
  })
}

export { block, blockConfig }


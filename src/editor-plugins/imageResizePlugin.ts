import { Plugin, PluginKey } from "prosemirror-state"
import { EditorView } from "prosemirror-view"

const imageResizeKey = new PluginKey("imageResize")

function wrapImages(view: EditorView) {
  const imgs = view.dom.querySelectorAll("img:not(.image-resize-wrapped)")
  imgs.forEach((img) => {
    const htmlImg = img as HTMLImageElement
    if (htmlImg.closest(".image-resize-container")) return
    htmlImg.classList.add("image-resize-wrapped")

    const wrapper = document.createElement("span")
    wrapper.className = "image-resize-container"
    wrapper.setAttribute("contenteditable", "false")
    wrapper.style.display = "inline-block"
    wrapper.style.position = "relative"
    wrapper.style.maxWidth = "100%"

    htmlImg.parentNode?.insertBefore(wrapper, htmlImg)
    wrapper.appendChild(htmlImg)

    const handle = document.createElement("span")
    handle.className = "image-resize-handle"
    handle.innerHTML = '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 10L10 0M10 6v4H6M10 2v4" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>'
    wrapper.appendChild(handle)

    let startX = 0
    let startWidth = 0
    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault()
      e.stopPropagation()
      startX = e.clientX
      startWidth = htmlImg.offsetWidth
      handle.setPointerCapture(e.pointerId)
      handle.addEventListener("pointermove", onPointerMove)
      handle.addEventListener("pointerup", onPointerUp)
    }
    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - startX
      const newWidth = Math.max(80, Math.min(startWidth + dx, 1200))
      htmlImg.style.width = newWidth + "px"
      htmlImg.style.height = "auto"
    }
    const onPointerUp = (e: PointerEvent) => {
      handle.removeEventListener("pointermove", onPointerMove)
      handle.removeEventListener("pointerup", onPointerUp)
      handle.releasePointerCapture(e.pointerId)
    }
    handle.addEventListener("pointerdown", onPointerDown)
  })
}

export const imageResizePlugin = new Plugin({
  key: imageResizeKey,
  view() {
    return {
      update: (view) => {
        requestAnimationFrame(() => wrapImages(view))
      }
    }
  }
})
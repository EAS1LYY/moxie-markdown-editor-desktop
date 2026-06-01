import '@milkdown/crepe/theme/common/table.css'
import '@milkdown/prose/view/style/prosemirror.css'
import '@milkdown/prose/tables/style/tables.css'
import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import "@xz-summer/milkdown-mermaid/style.css"
import "./styles/global.css"
import "katex/dist/katex.min.css"
import { initTheme } from "./store/editorStore"

initTheme()

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
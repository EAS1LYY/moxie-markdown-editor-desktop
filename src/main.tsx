import '@milkdown/crepe/theme/common/table.css'
import '@milkdown/prose/view/style/prosemirror.css'
import '@milkdown/prose/tables/style/tables.css'
import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import ErrorBoundary from "./components/ErrorBoundary"

import "./styles/global.css"

import { initTheme } from "./store/editorStore"
import { APP_CONFIG } from "./config"

initTheme()

// 浏览器 console 异常 — 静默上报到统计后端
function reportRenderError(type: string, message: string, stack?: string) {
  const uid = localStorage.getItem('md-editor-uid') || 'err-' + Date.now()
  const payload = {
    uid, type,
    version: APP_CONFIG.version,
    platform: navigator.platform || 'unknown',
    message,
    stack: (stack || '').substring(0, 800),
  }
  try {
    fetch(APP_CONFIG.statsUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {})
  } catch {}
}

window.addEventListener('error', (e) => {
  reportRenderError('crash_browser', e.message, e.error?.stack)
})
window.addEventListener('unhandledrejection', (e) => {
  reportRenderError('crash_promise', e.reason?.message || String(e.reason), e.reason?.stack)
})

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)








import { APP_CONFIG } from "../config"
import { Component, type ReactNode } from "react"

interface Props { children: ReactNode }
interface State { hasError: boolean; error: Error | null }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error) {
    // 静默上报到统计后端
    const payload = {
      uid: localStorage.getItem("md-editor-uid") || "error-" + Date.now(),
      type: "crash_render",
      version: APP_CONFIG.version,
      platform: navigator.platform || "unknown",
      message: error.message,
      stack: (error.stack || "").substring(0, 800),
    }
    try {
      fetch(APP_CONFIG.statsUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {})
    } catch {}
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", height: "100vh", fontFamily: "system-ui, sans-serif",
          background: "#ebebeb", color: "#555",
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚠</div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>应用发生错误</div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 20, maxWidth: 400, textAlign: "center" }}>
            请尝试重启应用。错误信息已自动上报。
          </div>
          <div style={{
            fontSize: 12, color: "#999", background: "#fff", padding: "8px 16px",
            borderRadius: 6, maxWidth: 450, overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {this.state.error?.message || "未知错误"}
          </div>
        </div>
      )
    }
    return this.props.children
  }
}



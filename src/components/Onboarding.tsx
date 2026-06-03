import { useState } from "react"
import { markOnboarded } from "../store/editorStore"
import { applyTheme, themePresets } from "../store/editorStore"
import { Monitor, FolderOpen, Keyboard } from "lucide-react"

const STEPS = [
  {
    icon: Monitor,
    title: "选择主题",
    description: "挑选一个适合你的写作主题，后续随时可在设置中更换",
    render: () => (
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        {themePresets.map((t) => (
          <button key={t.name} className="theme-preset-btn"
            onClick={() => applyTheme(t.name)}
            style={{ flexDirection: "column", padding: "12px 16px", minWidth: 70 }}>
            <span className="theme-preset-swatch"
              style={{ background: t.variables['--bg-window'], border: '2px solid ' + t.variables['--border-color'] }} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>
    ),
  },
  {
    icon: FolderOpen,
    title: "打开文件夹",
    description: "打开一个包含 Markdown 文件的文件夹，左侧文件树将显示所有文件",
    render: () => (
      <div style={{ textAlign: "center" }}>
        <button className="toolbar-btn"
          onClick={() => { const api = window.electronAPI; if (api) api.selectFolder() }}
          style={{ padding: "10px 24px", fontSize: 14, border: "1px solid var(--border-color)", borderRadius: 8 }}>
          <FolderOpen size={16} style={{ marginRight: 6 }} />
          打开文件夹
        </button>
        <p style={{ marginTop: 12, fontSize: 12, color: "var(--color-muted)" }}>
          也可以从菜单 → 打开文件夹 或拖拽 .md 文件到窗口
        </p>
      </div>
    ),
  },
  {
    icon: Keyboard,
    title: "常用快捷键",
    description: "掌握这些快捷键可以大幅提升写作效率",
    render: () => (
      <div style={{ fontSize: 13, lineHeight: 2 }}>
        {[
          ["Ctrl+B", "粗体"],
          ["Ctrl+I", "斜体"],
          ["Ctrl+F", "查找替换"],
          ["Ctrl+Shift+P", "命令面板"],
          ["Ctrl+E", "侧边栏"],
          ["Ctrl+/", "源码视图"],
          ["F11", "专注模式"],
        ].map(([key, desc]) => (
          <div key={key} style={{ display: "flex", justifyContent: "space-between", padding: "0 20px" }}>
            <kbd style={{ background: "var(--bg-body)", padding: "2px 8px", borderRadius: 4, border: "1px solid var(--border-color)" }}>{key}</kbd>
            <span style={{ color: "var(--color-muted)" }}>{desc}</span>
          </div>
        ))}
      </div>
    ),
  },
]

interface Props { onDone: () => void }

export default function Onboarding({ onDone }: Props) {
  const [step, setStep] = useState(0)
  const current = STEPS[step]
  const Icon = current.icon

  const next = () => {
    if (step < STEPS.length - 1) setStep(step + 1)
    else { markOnboarded(); onDone() }
  }

  const skip = () => { markOnboarded(); onDone() }

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-card">
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "#4a9eff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon size={24} color="#fff" />
          </div>
        </div>
        <h2 style={{ textAlign: "center", marginBottom: 6, fontSize: 20, color: "var(--color-text)" }}>{current.title}</h2>
        <p style={{ textAlign: "center", marginBottom: 20, fontSize: 13, color: "var(--color-muted)" }}>{current.description}</p>
        <div style={{ marginBottom: 24 }}>{current.render()}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button className="toolbar-btn" onClick={skip} style={{ fontSize: 13, color: "var(--color-muted)" }}>跳过引导</button>
          <div style={{ display: "flex", gap: 6 }}>
            {STEPS.map((_, i) => (
              <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: i === step ? "#4a9eff" : "var(--border-color)" }} />
            ))}
          </div>
          <button className="toolbar-btn" onClick={next}
            style={{ background: "#4a9eff", color: "#fff", padding: "6px 20px", borderRadius: 6, fontWeight: 500 }}>
            {step < STEPS.length - 1 ? "下一步" : "开始使用"}
          </button>
        </div>
      </div>
    </div>
  )
}
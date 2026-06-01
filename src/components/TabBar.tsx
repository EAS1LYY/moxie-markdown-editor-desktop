import { useEditorStore, type TabInfo } from "../store/editorStore"

export default function TabBar() {
  const tabs = useEditorStore(s => s.tabs)
  const activeTabIndex = useEditorStore(s => s.activeTabIndex)
  const setActiveTab = useEditorStore(s => s.setActiveTab)
  const closeTab = useEditorStore(s => s.closeTab)
  const loadFileContent = useEditorStore(s => s.loadFileContent)
  const features = useEditorStore(s => s.features)

  if (!features.tabBarEnabled || tabs.length <= 1) return null

  return (
    <div className="tab-bar">
      {tabs.map((t, i) => (
        <div key={i} className={"tab-item" + (i === activeTabIndex ? " active" : "")}>
          <span className="tab-name" onClick={() => {
            setActiveTab(i)
            if (t.path) loadFileContent(t.path, t.name, t.content)
          }} title={t.path || t.name}>
            {t.isDirty && <span className="tab-dirty">*</span>}
            {t.name}
          </span>
          <button className="tab-close" onClick={() => closeTab(i)}>&times;</button>
        </div>
      ))}
    </div>
  )
}
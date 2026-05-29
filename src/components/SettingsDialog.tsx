import { useState, useCallback, useRef } from 'react'
import {
  useEditorStore,
  themePresets,
  getActiveTheme,
  applyTheme,
  type CustomizationSettings,
} from '../store/editorStore'

export default function SettingsDialog() {
  const setShowSettings = useEditorStore((s) => s.setShowSettings)
  const customization = useEditorStore((s) => s.customization)
  const setCustomization = useEditorStore((s) => s.setCustomization)
  const resetCustomization = useEditorStore((s) => s.resetCustomization)
  const shortcuts = useEditorStore((s) => s.shortcuts)
  const setShortcuts = useEditorStore((s) => s.setShortcuts)
  const resetShortcuts = useEditorStore((s) => s.resetShortcuts)

  const [activeTab, setActiveTab] = useState<'theme' | 'appearance' | 'shortcuts'>('theme')
  const [activeName, setActiveName] = useState(() => getActiveTheme())
  const [recordingId, setRecordingId] = useState<string | null>(null)
  const recordingRef = useRef<string>('')

  const close = () => setShowSettings(false)

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) close()
  }

  const selectTheme = (name: string) => {
    applyTheme(name)
    setActiveName(name)
  }

  const handleCustomizationChange = (key: keyof CustomizationSettings, value: number) => {
    setCustomization({ [key]: value })
  }

  const handleShortcutClick = (id: string) => {
    if (recordingId === id) {
      setRecordingId(null)
      return
    }
    setRecordingId(id)
    recordingRef.current = ''
  }

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!recordingId) return
      e.preventDefault()
      e.stopPropagation()

      const parts: string[] = []
      if (e.metaKey || e.ctrlKey) parts.push('Mod')
      if (e.altKey) parts.push('Alt')
      if (e.shiftKey) parts.push('Shift')

      if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return

      let k = e.key
      if (k === ' ') k = 'Space'
      else if (k.length === 1) k = k.toUpperCase()
      parts.push('Key' + k)

      const newKeys = parts.join('-')
      recordingRef.current = newKeys

      const updated = shortcuts.map((s) =>
        s.id === recordingId ? { ...s, keys: newKeys } : s
      )
      setShortcuts(updated)
      setRecordingId(null)
    },
    [recordingId, shortcuts, setShortcuts]
  )

  const handleResetShortcuts = () => {
    resetShortcuts()
    setRecordingId(null)
  }

  const tabs: Array<{ id: 'theme' | 'appearance' | 'shortcuts'; label: string }> = [
    { id: 'theme', label: '主题' },
    { id: 'appearance', label: '外观' },
    { id: 'shortcuts', label: '快捷键' },
  ]

  const tabBarStyle: React.CSSProperties = {
    display: 'flex',
    gap: 4,
    marginBottom: 16,
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: 8,
  }

  const getTabStyle = (id: string): React.CSSProperties => ({
    fontWeight: activeTab === id ? 600 : 400,
    borderBottom: activeTab === id ? '2px solid #4a9eff' : '2px solid transparent',
    borderRadius: 0,
    padding: '4px 12px',
  })

  return (
    <div className="settings-overlay" onClick={handleOverlayClick}>
      <div className="settings-dialog" style={{ minWidth: 460, maxWidth: 520 }} onKeyDown={handleKeyDown} tabIndex={-1}>
        <div className="settings-title">
          <span>设置</span>
          <button className="toolbar-btn" onClick={close} style={{ fontSize: 14, padding: '2px 8px' }}>
            ✕
          </button>
        </div>

        <div style={tabBarStyle}>
          {tabs.map((t) => (
            <button
              key={t.id}
              className="toolbar-btn"
              onClick={() => { setActiveTab(t.id); setRecordingId(null) }}
              style={getTabStyle(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'theme' && (
          <div className="settings-section">
            <div className="settings-section-title">主题预设</div>
            <div className="theme-preset-list">
              {themePresets.map((t) => (
                <button
                  key={t.name}
                  className={'theme-preset-btn' + (activeName === t.name ? ' active' : '')}
                  onClick={() => selectTheme(t.name)}
                >
                  <div
                    className="theme-preset-swatch"
                    style={{
                      background: t.variables['--bg-window'],
                      border: '2px solid ' + t.variables['--border-color'],
                    }}
                  />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'appearance' && (
          <div className="settings-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div className="settings-section-title" style={{ marginBottom: 0 }}>界面外观</div>
              <button className="shortcut-reset-btn" onClick={resetCustomization}>恢复默认</button>
            </div>
            <div className="customization-group">
              <div className="customization-row">
                <label>编辑器字体大小</label>
                <input
                  type="range"
                  min={12} max={28} step={1}
                  value={customization.editorFontSize}
                  onChange={(e) => handleCustomizationChange('editorFontSize', parseInt(e.target.value))}
                />
                <span className="range-value">{customization.editorFontSize}px</span>
              </div>
              <div className="customization-row">
                <label>界面字体大小</label>
                <input
                  type="range"
                  min={11} max={18} step={1}
                  value={customization.uiFontSize}
                  onChange={(e) => handleCustomizationChange('uiFontSize', parseInt(e.target.value))}
                />
                <span className="range-value">{customization.uiFontSize}px</span>
              </div>
              <div className="customization-row">
                <label>侧栏宽度</label>
                <input
                  type="range"
                  min={180} max={400} step={10}
                  value={customization.sidebarWidth}
                  onChange={(e) => handleCustomizationChange('sidebarWidth', parseInt(e.target.value))}
                />
                <span className="range-value">{customization.sidebarWidth}px</span>
              </div>
              <div className="customization-row">
                <label>编辑器最大宽度</label>
                <input
                  type="range"
                  min={600} max={1200} step={10}
                  value={customization.editorMaxWidth}
                  onChange={(e) => handleCustomizationChange('editorMaxWidth', parseInt(e.target.value))}
                />
                <span className="range-value">{customization.editorMaxWidth}px</span>
              </div>
              <div className="customization-row">
                <label>行高</label>
                <input
                  type="range"
                  min={1.2} max={2.8} step={0.1}
                  value={customization.editorLineHeight}
                  onChange={(e) => handleCustomizationChange('editorLineHeight', parseFloat(e.target.value))}
                />
                <span className="range-value">{customization.editorLineHeight.toFixed(1)}</span>
              </div>
              <div className="customization-row">
                <label>文件树缩进</label>
                <input
                  type="range"
                  min={8} max={30} step={2}
                  value={customization.treeIndent}
                  onChange={(e) => handleCustomizationChange('treeIndent', parseInt(e.target.value))}
                />
                <span className="range-value">{customization.treeIndent}px</span>
              </div>
              <div className="customization-row">
                <label>文件树字体大小</label>
                <input
                  type="range"
                  min={11} max={16} step={1}
                  value={customization.treeFontSize}
                  onChange={(e) => handleCustomizationChange('treeFontSize', parseInt(e.target.value))}
                />
                <span className="range-value">{customization.treeFontSize}px</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'shortcuts' && (
          <div className="settings-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div className="settings-section-title" style={{ marginBottom: 0 }}>快捷键</div>
              <button className="shortcut-reset-btn" onClick={handleResetShortcuts}>恢复默认</button>
            </div>
            {shortcuts.map((s) => (
              <div key={s.id} className="shortcut-edit-row">
                <label>{s.label}</label>
                <input
                  className={'shortcut-input' + (recordingId === s.id ? ' recording' : '')}
                  value={recordingId === s.id ? '按下组合键...' : s.keys.replace(/Key/g, '').replace(/-/g, ' + ')}
                  readOnly
                  onClick={() => handleShortcutClick(s.id)}
                />
              </div>
            ))}
            {recordingId && (
              <div style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 8, textAlign: 'center' }}>
                请按下新的快捷键组合（如 Ctrl+B），按 Esc 取消
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
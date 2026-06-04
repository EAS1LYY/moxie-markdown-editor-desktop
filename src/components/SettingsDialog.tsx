import { useState, useCallback, useRef } from 'react'
import { APP_CONFIG } from '../config'
import {
  useEditorStore, themePresets, getActiveTheme, applyTheme,
  getThemeMode, setThemeMode,
  type CustomizationSettings, type ImageSaveMode, type FeatureFlags, type FileSort,
} from '../store/editorStore'

export default function SettingsDialog() {
  const setShowSettings = useEditorStore((s) => s.setShowSettings)
  const customization = useEditorStore((s) => s.customization)
  const setCustomization = useEditorStore((s) => s.setCustomization)
  const resetCustomization = useEditorStore((s) => s.resetCustomization)
  const shortcuts = useEditorStore((s) => s.shortcuts)
  const setShortcuts = useEditorStore((s) => s.setShortcuts)
  const resetShortcuts = useEditorStore((s) => s.resetShortcuts)
  const spellCheckEnabled = useEditorStore((s) => s.spellCheckEnabled)
  const setSpellCheck = useEditorStore((s) => s.setSpellCheck)
  const imageSaveMode = useEditorStore((s) => s.imageSaveMode)
  const setImageSaveMode = useEditorStore((s) => s.setImageSaveMode)
  const features = useEditorStore((s) => s.features)
  const toggleFeature = useEditorStore((s) => s.toggleFeature)
  const fileSort = useEditorStore((s) => s.fileSort)
  const setFileSort = useEditorStore((s) => s.setFileSort)

  const [activeTab, setActiveTab] = useState<'theme' | 'appearance' | 'shortcuts' | 'features' | 'about'>('theme')
  const [activeName, setActiveName] = useState(() => getActiveTheme())
  const [localThemeMode, setLocalThemeMode] = useState(() => getThemeMode())
  const [recordingId, setRecordingId] = useState<string | null>(null)
  const recordingRef = useRef<string>('')

  const close = () => setShowSettings(false)
  const handleOverlayClick = (e: React.MouseEvent) => { if (e.target === e.currentTarget) close() }

  const selectTheme = (name: string) => { applyTheme(name); setActiveName(name) }

  const handleCustomizationChange = (key: keyof CustomizationSettings, value: number) => {
    setCustomization({ [key]: value })
  }

  const handleShortcutClick = (id: string) => {
    if (recordingId === id) { setRecordingId(null); return }
    setRecordingId(id); recordingRef.current = ''
  }

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!recordingId) return
    e.preventDefault(); e.stopPropagation()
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
    const updated = shortcuts.map((s) => s.id === recordingId ? { ...s, keys: newKeys } : s)
    setShortcuts(updated)
    setRecordingId(null)
  }, [recordingId, shortcuts, setShortcuts])

  const handleResetShortcuts = () => { resetShortcuts(); setRecordingId(null) }

  const handleThemeModeChange = (mode: "manual" | "auto") => {
    setLocalThemeMode(mode)
    setThemeMode(mode)
  }

    const tabs: Array<{ id: string; label: string }> = [
    { id: 'theme' as const, label: '主题' },
    { id: 'appearance' as const, label: '外观' },
    { id: 'shortcuts' as const, label: '快捷键' },
    { id: 'features' as const, label: '功能' },
    { id: 'about' as const, label: '关于' },
  ]
  const tabBarStyle: React.CSSProperties = {
    display: 'flex', gap: 4, marginBottom: 16,
    borderBottom: '1px solid var(--border-color)', paddingBottom: 8,
  }
  const getTabStyle = (id: string): React.CSSProperties => ({
    fontWeight: activeTab === id ? 600 : 400,
    borderBottom: activeTab === id ? '2px solid #4a9eff' : '2px solid transparent',
    borderRadius: 0, padding: '4px 12px',
  })

  return (
    <div className="settings-overlay" onClick={handleOverlayClick}>
      <div className="settings-dialog" style={{ minWidth: 460, maxWidth: 520 }} onKeyDown={handleKeyDown} tabIndex={-1}>
        <div className="settings-dialog-content">
        <div className="settings-title">
          <span>设置</span>
          <button className="toolbar-btn" onClick={close} style={{ fontSize: 14, padding: '2px 8px' }}>&#10005;</button>
        </div>

        <div style={tabBarStyle}>
          {tabs.map((t) => (
            <button key={t.id} className="toolbar-btn"
              onClick={() => { setActiveTab(t.id); setRecordingId(null) }}
              style={getTabStyle(t.id)}>{t.label}</button>
          ))}
        </div>

        {activeTab === 'theme' && (
          <div className="settings-section">
            <div className="settings-section-title">主题预设</div>
            <div className="theme-preset-list">
              {themePresets.map((t) => (
                <button key={t.name}
                  className={'theme-preset-btn' + (activeName === t.name ? ' active' : '')}
                  onClick={() => selectTheme(t.name)}>
                  <div className="theme-preset-swatch" style={{
                    background: t.variables['--bg-window'],
                    border: '2px solid ' + t.variables['--border-color'],
                  }} />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: 12, color: 'var(--color-muted)' }}>跟随系统主题</label>
              <input type="checkbox" checked={localThemeMode === 'auto'}
                onChange={(e) => handleThemeModeChange(e.target.checked ? 'auto' : 'manual')} />
            </div>
          </div>
        )}

        {activeTab === 'appearance' && (
          <div className="settings-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div className="settings-section-title" style={{ marginBottom: 0 }}>界面外观</div>
              <button className="shortcut-reset-btn" onClick={resetCustomization}>恢复默认</button>
            </div>
            <div className="customization-group" style={{ marginBottom: 16, padding: '8px 0', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
              <div className="customization-row">
                <label>拼写检查</label>
                <input type="checkbox" checked={spellCheckEnabled}
                  onChange={(e) => setSpellCheck(e.target.checked)} />
              </div>
              <div className="customization-row">
                <label>图片保存方式</label>
                <select value={imageSaveMode} onChange={(e) => setImageSaveMode(e.target.value as ImageSaveMode)}
                  style={{ padding: '2px 6px', borderRadius: 4, border: '1px solid var(--border-color)', background: 'var(--bg-sidebar)', color: 'var(--color-text)' }}>
                  <option value="base64">Base64（内联）</option>
                  <option value="folder">保存到 assets/ 文件夹</option>
                </select>
              </div>
            </div>
            <div className="customization-group">
              <div className="customization-row">
                <label>编辑器字体大小</label>
                <input type="range" min={12} max={28} step={1}
                  value={customization.editorFontSize}
                  onChange={(e) => handleCustomizationChange('editorFontSize', parseInt(e.target.value))} />
                <span className="range-value">{customization.editorFontSize}px</span>
              </div>
              <div className="customization-row">
                <label>界面字体大小</label>
                <input type="range" min={11} max={18} step={1}
                  value={customization.uiFontSize}
                  onChange={(e) => handleCustomizationChange('uiFontSize', parseInt(e.target.value))} />
                <span className="range-value">{customization.uiFontSize}px</span>
              </div>
              <div className="customization-row">
                <label>侧边栏宽度</label>
                <input type="range" min={180} max={400} step={10}
                  value={customization.sidebarWidth}
                  onChange={(e) => handleCustomizationChange('sidebarWidth', parseInt(e.target.value))} />
                <span className="range-value">{customization.sidebarWidth}px</span>
              </div>
              <div className="customization-row">
                <label>编辑器最大宽度</label>
                <input type="range" min={600} max={1200} step={10}
                  value={customization.editorMaxWidth}
                  onChange={(e) => handleCustomizationChange('editorMaxWidth', parseInt(e.target.value))} />
                <span className="range-value">{customization.editorMaxWidth}px</span>
              </div>
              <div className="customization-row">
                <label>行高</label>
                <input type="range" min={1.2} max={2.8} step={0.1}
                  value={customization.editorLineHeight}
                  onChange={(e) => handleCustomizationChange('editorLineHeight', parseFloat(e.target.value))} />
                <span className="range-value">{customization.editorLineHeight.toFixed(1)}</span>
              </div>
              <div className="customization-row">
                <label>文件树缩进</label>
                <input type="range" min={8} max={30} step={2}
                  value={customization.treeIndent}
                  onChange={(e) => handleCustomizationChange('treeIndent', parseInt(e.target.value))} />
                <span className="range-value">{customization.treeIndent}px</span>
              </div>
              <div className="customization-row">
                <label>文件树字体大小</label>
                <input type="range" min={11} max={16} step={1}
                  value={customization.treeFontSize}
                  onChange={(e) => handleCustomizationChange('treeFontSize', parseInt(e.target.value))} />
                <span className="range-value">{customization.treeFontSize}px</span>
              </div>
            </div>
          </div>
        )}


        {activeTab === 'features' && (
          <div className="settings-section">
            <div className="settings-section-title">功能开关</div>
            {([ 
              ['breadcrumbEnabled', '面包屑导航'],              ['tabBarEnabled', '多标签页'],
              ['miniMapEnabled', '迷你地图'],
             ['imagePreviewEnabled', '图片预览'],
              ['richTextCopyEnabled', '富文本复制'],
             ['floatingToolbarEnabled', '悬浮工具栏'],
             ['readOnlyEnabled', '只读模式'],
            ] as [keyof FeatureFlags, string][]).map(([key, label]) => (
              <div key={key} className="customization-row">
                <label>{label}</label>
                <input type="checkbox" checked={features[key] as boolean}
                  onChange={() => toggleFeature(key)} />
              </div>
            ))}
            <div className="context-menu-separator" style={{ margin: '8px 0' }} />
            <div className="settings-section-title" style={{ marginTop: 8 }}>文件排序</div>
            <div className="customization-row">
              <label>排序方式</label>
              <select value={fileSort} onChange={(e) => setFileSort(e.target.value as FileSort)}
                style={{ padding: '2px 6px', borderRadius: 4, border: '1px solid var(--border-color)', background: 'var(--bg-sidebar)', color: 'var(--color-text)' }}>
                <option value="name">按名称</option>
                <option value="date">按日期</option>
              </select>
            </div>
          </div>
        )}        {activeTab === 'shortcuts' && (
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
                  value={recordingId === s.id ? '按下组合键...' : s.keys.replace(/Key/g, '').replace(/Slash/g, '/').replace(/-/g, ' + ')}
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
        {activeTab === 'about' && (
          <div className='settings-section'>
            <div className='settings-section-title'>关于本软件</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14, color: 'var(--color-text)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <img src="./icon.png" style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover' }} alt={APP_CONFIG.name} />
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700 }}>{APP_CONFIG.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--color-muted)' }}>版本 {APP_CONFIG.version}</div>
                </div>
              </div>
              <div style={{ lineHeight: 1.8 }}>
                <p style={{ margin: '0 0 8px' }}>一款 一款优雅的所见即所得 Markdown 编辑器。</p>
                <p style={{ margin: '0 0 8px', color: 'var(--color-muted)', fontSize: 13 }}>支持 Markdown 实时预览、数学公式、Mermaid 图表、代码高亮、多标签页、文件树浏览等功能。</p>
              </div>
              <div className='context-menu-separator' />
              <div style={{ fontSize: 13, color: 'var(--color-muted)' }}>
                <div>支持 Windows 10 64 位及以上系统</div>
                <div style={{ marginTop: 4 }}>许可证：MIT</div>
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  )
}



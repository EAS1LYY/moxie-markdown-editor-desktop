import { create } from 'zustand'

type GetMarkdownFn = () => string
type SetMarkdownFn = (markdown: string) => void
type InsertMarkdownFn = (markdown: string) => void

export interface ThemePreset {
  name: string
  label: string
  variables: Record<string, string>
}

export const themePresets: ThemePreset[] = [
  {
    name: 'light', label: '明亮',
    variables: {
      '--bg-window': '#ffffff', '--bg-body': '#ebebeb',
      '--bg-sidebar': '#fafaf9', '--bg-titlebar': '#f3f3f3',
      '--bg-hover': '#eaeaea', '--bg-active': '#e0e0e0',
      '--color-text': '#333333', '--color-muted': '#888888',
      '--border-color': '#e5e5e5', '--highlight-bg': '#fff59d'
    }
  },
  {
    name: 'dark', label: '暗色',
    variables: {
      '--bg-window': '#1e1e1e', '--bg-body': '#2d2d2d',
      '--bg-sidebar': '#252526', '--bg-titlebar': '#323233',
      '--bg-hover': '#3a3a3a', '--bg-active': '#444444',
      '--color-text': '#cccccc', '--color-muted': '#888888',
      '--border-color': '#404040', '--highlight-bg': '#5a4a00'
    }
  },
  {
    name: 'sepia', label: '护眼',
    variables: {
      '--bg-window': '#f4ecd8', '--bg-body': '#e8dcc8',
      '--bg-sidebar': '#efe6d5', '--bg-titlebar': '#e5d5bc',
      '--bg-hover': '#dcc8a0', '--bg-active': '#d4be8c',
      '--color-text': '#43341b', '--color-muted': '#8b7355',
      '--border-color': '#d4c4a0', '--highlight-bg': '#ffe08a'
    }
  },
  {
    name: 'nord', label: 'Nord',
    variables: {
      '--bg-window': '#2e3440', '--bg-body': '#3b4252',
      '--bg-sidebar': '#353b49', '--bg-titlebar': '#434c5e',
      '--bg-hover': '#4c566a', '--bg-active': '#5e81ac',
      '--color-text': '#d8dee9', '--color-muted': '#81a1c1',
      '--border-color': '#4c566a', '--highlight-bg': '#8fbcbb'
    }
  }
]

// --- Theme management ---
let _activeTheme = localStorage.getItem('md-editor-theme') || 'light'
let _themeMode: "manual" | "auto" = (localStorage.getItem("md-editor-theme-mode") || "manual") as "manual" | "auto"

export function getActiveTheme(): string { return _activeTheme }
export function getThemeMode(): "manual" | "auto" { return _themeMode }

export function setThemeMode(mode: "manual" | "auto") {
  _themeMode = mode
  localStorage.setItem("md-editor-theme-mode", mode)
  if (mode === "auto") followSystemTheme()
}

export function followSystemTheme() {
  if (_themeMode !== "auto") return
  const mq = window.matchMedia("(prefers-color-scheme: dark)")
  applyTheme(mq.matches ? "dark" : "light")
}

if (typeof window !== "undefined") {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => followSystemTheme())
}

export function applyTheme(name: string) {
  _activeTheme = name
  localStorage.setItem('md-editor-theme', name)
  const preset = themePresets.find((t) => t.name === name)
  if (!preset) return
  const root = document.documentElement
  Object.entries(preset.variables).forEach(([key, val]) => {
    root.style.setProperty(key, val)
  })
  root.setAttribute('data-theme', name)
  if (name === 'dark' || name === 'nord') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

export function initTheme() {
  if (_themeMode === "auto") followSystemTheme()
  else applyTheme(_activeTheme)
  const c = loadCustomization()
  const root = document.documentElement
  root.style.setProperty('--editor-font-size', c.editorFontSize + 'px')
  root.style.setProperty('--ui-font-size', c.uiFontSize + 'px')
  root.style.setProperty('--sidebar-width', c.sidebarWidth + 'px')
  root.style.setProperty('--editor-max-width', c.editorMaxWidth + 'px')
  root.style.setProperty('--editor-line-height', String(c.editorLineHeight))
  root.style.setProperty('--tree-indent', c.treeIndent + 'px')
  root.style.setProperty('--tree-font-size', c.treeFontSize + 'px')
}

// --- Customization ---
export interface CustomizationSettings {
  editorFontSize: number
  uiFontSize: number
  sidebarWidth: number
  editorMaxWidth: number
  editorLineHeight: number
  treeIndent: number
  treeFontSize: number
}

export const defaultCustomization: CustomizationSettings = {
  editorFontSize: 16, uiFontSize: 13, sidebarWidth: 260,
  editorMaxWidth: 850, editorLineHeight: 1.8, treeIndent: 14, treeFontSize: 13
}

function loadCustomization(): CustomizationSettings {
  try {
    const saved = localStorage.getItem('md-editor-customization')
    if (saved) return { ...defaultCustomization, ...JSON.parse(saved) }
  } catch {}
  return { ...defaultCustomization }
}
function saveCustomization(s: CustomizationSettings) {
  localStorage.setItem('md-editor-customization', JSON.stringify(s))
}

// --- Shortcuts ---
export interface ShortcutDef {
  id: string; label: string; keys: string; defaultKeys: string
}
export const defaultShortcuts: ShortcutDef[] = [
  { id: 'bold', label: '粗体', keys: 'Mod-KeyB', defaultKeys: 'Mod-KeyB' },
  { id: 'italic', label: '斜体', keys: 'Mod-KeyI', defaultKeys: 'Mod-KeyI' },
  { id: 'link', label: '插入链接', keys: 'Mod-KeyK', defaultKeys: 'Mod-KeyK' },
  { id: 'inlineCode', label: '行内代码', keys: 'Mod-Shift-KeyK', defaultKeys: 'Mod-Shift-KeyK' },
  { id: 'heading1', label: '一级标题', keys: 'Mod-Shift-Key1', defaultKeys: 'Mod-Shift-Key1' },
  { id: 'heading2', label: '二级标题', keys: 'Mod-Shift-Key2', defaultKeys: 'Mod-Shift-Key2' },
  { id: 'heading3', label: '三级标题', keys: 'Mod-Shift-Key3', defaultKeys: 'Mod-Shift-Key3' },
  { id: 'blockquote', label: '引用', keys: 'Mod-Shift-KeyB', defaultKeys: 'Mod-Shift-KeyB' },
  { id: 'bulletList', label: '无序列表', keys: 'Mod-Shift-Key8', defaultKeys: 'Mod-Shift-Key8' },
  { id: 'orderedList', label: '有序列表', keys: 'Mod-Shift-Key7', defaultKeys: 'Mod-Shift-Key7' },
  { id: 'taskList', label: '任务列表', keys: 'Mod-Shift-Key9', defaultKeys: 'Mod-Shift-Key9' },
  { id: 'hr', label: '水平分割线', keys: 'Mod-Shift-KeyH', defaultKeys: 'Mod-Shift-KeyH' },
  { id: 'editorSearch', label: '编辑器内搜索', keys: 'Mod-KeyF', defaultKeys: 'Mod-KeyF' },
  { id: 'globalSearch', label: '全局搜索', keys: 'Mod-Shift-KeyF', defaultKeys: 'Mod-Shift-KeyF' },
  { id: 'toggleSidebar', label: '切换侧边栏', keys: 'Mod-KeyE', defaultKeys: 'Mod-KeyE' },
  { id: 'toggleSourceView', label: '切换源码视图', keys: 'Mod-Slash', defaultKeys: 'Mod-Slash' },
  { id: 'toggleFocusMode', label: '专注模式', keys: 'Mod-Shift-KeyP', defaultKeys: 'Mod-Shift-KeyP' },
]
function loadShortcuts(): ShortcutDef[] {
  try {
    const saved = localStorage.getItem('md-editor-shortcuts')
    if (saved) {
      const parsed = JSON.parse(saved)
      // Merge saved shortcuts with defaults (handles newly added shortcuts)
      const merged = defaultShortcuts.map(d => {
        const found = parsed.find((p: any) => p.id === d.id)
        return found ? { ...d, keys: found.keys } : d
      })
    }
  } catch {}
  return defaultShortcuts.map(d => ({ ...d }))
}
function saveShortcuts(shortcuts: ShortcutDef[]) {
  localStorage.setItem('md-editor-shortcuts', JSON.stringify(shortcuts))
}

// --- Recent Files ---
export interface RecentFile { path: string; name: string }
const MAX_RECENT = 20

function loadRecentFiles(): RecentFile[] {
  try {
    const saved = localStorage.getItem('md-editor-recent')
    if (saved) return JSON.parse(saved)
  } catch {}
  return []
}
function saveRecentFiles(files: RecentFile[]) {
  localStorage.setItem('md-editor-recent', JSON.stringify(files))
}
export function getRecentFiles(): RecentFile[] { return loadRecentFiles() }
export function removeRecentFile(path: string) {
  const files = loadRecentFiles().filter(f => f.path !== path)
  saveRecentFiles(files)
}
export function addRecentFile(path: string, name: string) {
  const files = loadRecentFiles().filter(f => f.path !== path)
  files.unshift({ path, name })
  saveRecentFiles(files.slice(0, MAX_RECENT))
}

// --- Image Save Mode ---
export type ImageSaveMode = 'base64' | 'folder'
export interface TabInfo { path: string | null; name: string; content: string; isDirty: boolean }
export type FileSort = 'name' | 'date'

function loadFavorites(): string[] { try { const s = localStorage.getItem('md-editor-favorites'); if (s) return JSON.parse(s) } catch {} return [] }
function saveFavorites(favs: string[]) { localStorage.setItem('md-editor-favorites', JSON.stringify(favs)) }
function loadImageSaveMode(): ImageSaveMode {
  return (localStorage.getItem("md-editor-image-save-mode") || "base64") as ImageSaveMode
}
function saveImageSaveMode(mode: ImageSaveMode) {
  localStorage.setItem("md-editor-image-save-mode", mode)
}

// --- Spell Check ---

export interface FeatureFlags { breadcrumbEnabled: boolean; tabBarEnabled: boolean; miniMapEnabled: boolean; globalSearchEnabled: boolean; imagePreviewEnabled: boolean; richTextCopyEnabled: boolean; floatingToolbarEnabled: boolean }
function loadFeatures(): FeatureFlags { try { const s = localStorage.getItem('md-editor-features'); if (s) return JSON.parse(s) } catch {} return { breadcrumbEnabled: true, tabBarEnabled: true, miniMapEnabled: false, globalSearchEnabled: true, imagePreviewEnabled: true, richTextCopyEnabled: true, floatingToolbarEnabled: true } }
function saveFeatures(f: FeatureFlags) { localStorage.setItem('md-editor-features', JSON.stringify(f)) }
function loadSpellCheck(): boolean {
  return localStorage.getItem("md-editor-spell-check") !== "false"
}

function loadFileSort(): FileSort { return (localStorage.getItem('md-editor-file-sort') || 'name') as FileSort }
function saveFileSort(sort: FileSort) { localStorage.setItem('md-editor-file-sort', sort) }
function saveSpellCheck(enabled: boolean) {
  localStorage.setItem("md-editor-spell-check", String(enabled))
}

// --- Store ---
export interface EditorStore {
  activeFilePath: string | null
  activeFileName: string
  isDirty: boolean
  rootFolderPath: string | null
  showSettings: boolean
  showTableDialog: boolean
  sidebarVisible: boolean
  sourceView: boolean
  focusMode: boolean
  spellCheckEnabled: boolean
  imageSaveMode: ImageSaveMode
  features: FeatureFlags
  favorites: string[]
  fileSort: FileSort
  tabs: TabInfo[]
  activeTabIndex: number
  globalSearchQuery: string
  showGlobalSearch: boolean
  showCommandPalette: boolean
  toggleCommandPalette: () => void
  showImageViewer: string | null
  toggleFeature: (key: keyof FeatureFlags) => void
  setFeatures: (features: Partial<FeatureFlags>) => void
  toggleFavorite: (path: string) => void
  isFavorite: (path: string) => boolean
  setFileSort: (sort: FileSort) => void
  openTab: (path: string | null, name: string, content: string) => void
  closeTab: (index: number) => void
  setActiveTab: (index: number) => void
  switchToTab: (index: number) => void
  updateTabContent: (index: number, content: string) => void
  reorderTabs: (tabs: TabInfo[], activeIndex: number) => void
  renameTab: (index: number, newPath: string, newName: string) => void
  updateTabDirty: (index: number, isDirty: boolean) => void
  setShowGlobalSearch: (show: boolean) => void
  setShowImageViewer: (url: string | null) => void
  customization: CustomizationSettings
  shortcuts: ShortcutDef[]
  _suppressDirtyCount: number
  _suppressDirtySerial: number
  _pendingContent: string | null
  fileTreeVersion: number
  bumpFileTree: () => void

  setActiveFile: (path: string | null, name: string) => void
  loadFileContent: (path: string | null, name: string, content: string) => void
  markDirty: () => void
  markClean: () => void
  setRootFolder: (path: string) => void
  setShowSettings: (show: boolean) => void
  openTableDialog: () => void
  closeTableDialog: () => void

  // Sidebar
  toggleSidebar: () => void
  setSidebarVisible: (visible: boolean) => void
  // Source view
  toggleSourceView: () => void
  setSourceView: (on: boolean) => void
  // Focus mode
  toggleFocusMode: () => void
  setFocusMode: (on: boolean) => void
  // Spell check
  setSpellCheck: (enabled: boolean) => void
  // Image save mode
  setImageSaveMode: (mode: ImageSaveMode) => void

  openFolder: () => Promise<void>
  openFile: () => Promise<void>
  saveFile: () => Promise<void>
  saveFileAs: () => Promise<void>
  newFile: () => void

  getMarkdown: GetMarkdownFn
  setMarkdown: SetMarkdownFn
  insertMarkdown: InsertMarkdownFn
  registerEditor: (getter: GetMarkdownFn, setter: SetMarkdownFn, inserter?: InsertMarkdownFn) => void

  setCustomization: (partial: Partial<CustomizationSettings>) => void
  resetCustomization: () => void
  applyCustomization: () => void
  setShortcuts: (shortcuts: ShortcutDef[]) => void
  resetShortcuts: () => void
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  activeFilePath: null,
  activeFileName: '未命名',
  isDirty: false,
  rootFolderPath: null,
  showSettings: false,
  showTableDialog: false,
  sidebarVisible: true,
  sourceView: false,
  focusMode: false,
  spellCheckEnabled: loadSpellCheck(),
  imageSaveMode: loadImageSaveMode(),
  features: loadFeatures(),
  favorites: loadFavorites(),
  fileSort: loadFileSort(),
  tabs: [],
  activeTabIndex: -1,
  globalSearchQuery: '',
  showGlobalSearch: false,
  showImageViewer: null,
  customization: loadCustomization(),
  shortcuts: loadShortcuts(),
  _suppressDirtyCount: 0,
  _suppressDirtySerial: 0,
  _pendingContent: null,
  fileTreeVersion: 0,

  setActiveFile: (path, name) =>
    set({ activeFilePath: path, activeFileName: name, isDirty: false }),

  loadFileContent: (path, name, content) => {
    const serial = get()._suppressDirtySerial + 1
    set({
      activeFilePath: path,
      activeFileName: name,
      isDirty: false,
      _suppressDirtyCount: get()._suppressDirtyCount + 1,
      _suppressDirtySerial: serial
    })
    get().setMarkdown(content)
    // Add to recent files
    if (path) addRecentFile(path, name)
    get().openTab(path, name, content)
    set({ _pendingContent: content })
    setTimeout(() => {
      const current = get()._suppressDirtySerial
      if (current === serial) {
        const cnt = get()._suppressDirtyCount - 1
        set({ _suppressDirtyCount: Math.max(0, cnt), isDirty: false })
      }
    }, 500)
  },

  markDirty: () => {
    if (get()._suppressDirtyCount > 0) return
    const s = get()
    set({ isDirty: true })
    if (s.activeTabIndex >= 0) {
      s.updateTabDirty(s.activeTabIndex, true)
    }
  },
  markClean: () => {
    const s = get()
    set({ isDirty: false })
    if (s.activeTabIndex >= 0) {
      s.updateTabDirty(s.activeTabIndex, false)
    }
  },

  setRootFolder: (path) => set({ rootFolderPath: path }),
  setShowSettings: (show) => set({ showSettings: show }),
  openTableDialog: () => set({ showTableDialog: true }),
  closeTableDialog: () => set({ showTableDialog: false }),

  toggleSidebar: () => set(s => ({ sidebarVisible: !s.sidebarVisible })),
  setSidebarVisible: (visible) => set({ sidebarVisible: visible }),

  toggleSourceView: () => set(s => ({ sourceView: !s.sourceView })),
  setSourceView: (on) => set({ sourceView: on }),

  toggleFocusMode: () => set(s => ({ focusMode: !s.focusMode })),
  setFocusMode: (on) => set({ focusMode: on }),

  setSpellCheck: (enabled) => {
    set({ spellCheckEnabled: enabled })
    saveSpellCheck(enabled)
    // Sync to ProseMirror
    const pm = document.querySelector(".ProseMirror") as HTMLElement | null
    if (pm) pm.setAttribute("spellcheck", enabled ? "true" : "false")
    // Sync to Electron
    window.electronAPI?.setSpellCheck(enabled)
  },

  toggleFeature: (key) => set(s => { const features = { ...s.features, [key]: !s.features[key] }; saveFeatures(features); return { features } }),
  setFeatures: (partial) => set(s => { const features = { ...s.features, ...partial }; saveFeatures(features); return { features } }),
  toggleFavorite: (path) => set(s => { const favs = s.favorites.includes(path) ? s.favorites.filter(f => f !== path) : [...s.favorites, path]; saveFavorites(favs); return { favorites: favs } }),
  isFavorite: (path) => get().favorites.includes(path),
  setFileSort: (sort) => { set({ fileSort: sort }); saveFileSort(sort) },
  bumpFileTree: () => set(s => ({ fileTreeVersion: s.fileTreeVersion + 1 })),
  openTab: (path, name, content) => set(s => { const existing = s.tabs.findIndex(t => t.path === path && path !== null); if (existing >= 0) return { activeTabIndex: existing }; const tabs = [...s.tabs, { path, name, content, isDirty: false }]; return { tabs, activeTabIndex: tabs.length - 1 } }),
  closeTab: (index) => {
    const s = get()
    if (index < 0 || index >= s.tabs.length) return
    // Save current tab content if closing the active tab
    if (index === s.activeTabIndex) {
      const md = s.getMarkdown()
      s.updateTabContent(index, md)
      s.updateTabDirty(index, s.isDirty)
    }
    // Remove tab and compute new active index
    const tabs = s.tabs.filter((_: any, i: number) => i !== index)
    let ai = s.activeTabIndex
    if (index < ai || ai >= tabs.length) ai = Math.max(0, ai - 1)
    if (tabs.length === 0) {
      ai = -1
      set({ tabs, activeTabIndex: -1, activeFilePath: null, activeFileName: '', isDirty: false })
      s.setMarkdown('')
      return
    }
    // Load new active tab if changed
    if (ai !== s.activeTabIndex) {
      const tab = tabs[ai]
      set({
        tabs, activeTabIndex: ai,
        activeFilePath: tab.path, activeFileName: tab.name, isDirty: tab.isDirty,
      })
      s.setMarkdown(tab.content)
    } else {
      set({ tabs })
    }
  },
  switchToTab: (index) => {
    const s = get()
    if (index < 0 || index >= s.tabs.length) return
    // Save current tab content and dirty state
    if (s.activeTabIndex >= 0 && s.activeTabIndex < s.tabs.length) {
      const md = s.getMarkdown()
      s.updateTabContent(s.activeTabIndex, md)
      s.updateTabDirty(s.activeTabIndex, s.isDirty)
    }
    // Load new tab
    const tab = s.tabs[index]
    set({
      activeTabIndex: index,
      activeFilePath: tab.path,
      activeFileName: tab.name,
      isDirty: tab.isDirty,
    })
    s.setMarkdown(tab.content)
  },
  setActiveTab: (index) => set({ activeTabIndex: index }),
  updateTabContent: (index, content) => set(s => { const tabs = s.tabs.map((t, i) => i === index ? { ...t, content } : t); return { tabs } }),
  updateTabDirty: (index, isDirty) => set(s => { const tabs = s.tabs.map((t, i) => i === index ? { ...t, isDirty } : t); return { tabs } }),
  reorderTabs: (tabs, activeIndex) => set({ tabs, activeTabIndex: activeIndex }),
  renameTab: (index, newPath, newName) => set(s => {
    const tabs = s.tabs.map((t, i) => i === index ? { ...t, path: newPath, name: newName } : t)
    return { tabs, activeFilePath: newPath, activeFileName: newName, fileTreeVersion: s.fileTreeVersion + 1 }
  }),
  setShowGlobalSearch: (show) => set({ showGlobalSearch: show }),
  toggleCommandPalette: () => set(s => ({ showCommandPalette: !s.showCommandPalette })),
  setShowImageViewer: (url) => set({ showImageViewer: url }),
    setImageSaveMode: (mode) => {
    set({ imageSaveMode: mode })
    saveImageSaveMode(mode)
  },

  openFolder: async () => {
    const api = window.electronAPI
    if (!api) return
    const folder = await api.selectFolder()
    if (folder) { set({ rootFolderPath: folder }) }
  },

  openFile: async () => {
    const api = window.electronAPI
    if (!api) return
    const result = await api.openFile()
    if (result) {
      const name = result.path.split(/[/\\]/).pop() || '未命名'
      get().loadFileContent(result.path, name, result.content)
    }
  },

  saveFile: async () => {
    const api = window.electronAPI
    if (!api) return
    const { activeFilePath, getMarkdown } = get()
    const content = getMarkdown()
    const savedPath = await api.saveFile(activeFilePath, content)
    if (savedPath) {
      const name = savedPath.split(/[/\\]/).pop() || '未命名'
      const s2 = get()
      set({ activeFilePath: savedPath, activeFileName: name, isDirty: false })
      if (s2.activeTabIndex >= 0) {
        s2.updateTabContent(s2.activeTabIndex, content)
        s2.updateTabDirty(s2.activeTabIndex, false)
      }
      addRecentFile(savedPath, name)
    }
  },

  saveFileAs: async () => {
    const api = window.electronAPI
    if (!api) return
    const content = get().getMarkdown()
    const savedPath = await api.saveFile(null, content)
    if (savedPath) {
      const name = savedPath.split(/[/\\]/).pop() || '未命名'
      const s2 = get()
      set({ activeFilePath: savedPath, activeFileName: name, isDirty: false })
      if (s2.activeTabIndex >= 0) {
        s2.updateTabContent(s2.activeTabIndex, content)
        s2.updateTabDirty(s2.activeTabIndex, false)
      }
      addRecentFile(savedPath, name)
    }
  },

  newFile: () => {
    const serial = get()._suppressDirtySerial + 1
    set({
      activeFilePath: null,
      activeFileName: '未命名',
      isDirty: false,
      sourceView: false,
      _suppressDirtyCount: get()._suppressDirtyCount + 1,
      _suppressDirtySerial: serial
    })
    get().setMarkdown('')
    get().openTab(null, '未命名', '')
    setTimeout(() => {
      if (get()._suppressDirtySerial === serial) {
        const cnt = get()._suppressDirtyCount - 1
        set({ _suppressDirtyCount: Math.max(0, cnt), isDirty: false })
      }
    }, 500)
  },

  getMarkdown: () => '',
  setMarkdown: () => {},
  insertMarkdown: () => {},
  registerEditor: (getter, setter, inserter) =>
    set({
      getMarkdown: getter,
      setMarkdown: setter,
      insertMarkdown: inserter || (() => {})
    }),

  setCustomization: (partial) => {
    const next = { ...get().customization, ...partial }
    set({ customization: next })
    saveCustomization(next)
    get().applyCustomization()
  },
  resetCustomization: () => {
    set({ customization: { ...defaultCustomization } })
    saveCustomization({ ...defaultCustomization })
    get().applyCustomization()
  },
  applyCustomization: () => {
    const c = get().customization
    const root = document.documentElement
    root.style.setProperty('--editor-font-size', c.editorFontSize + 'px')
    root.style.setProperty('--ui-font-size', c.uiFontSize + 'px')
    root.style.setProperty('--sidebar-width', c.sidebarWidth + 'px')
    root.style.setProperty('--editor-max-width', c.editorMaxWidth + 'px')
    root.style.setProperty('--editor-line-height', String(c.editorLineHeight))
    root.style.setProperty('--tree-indent', c.treeIndent + 'px')
    root.style.setProperty('--tree-font-size', c.treeFontSize + 'px')
  },

  setShortcuts: (shortcuts) => {
    set({ shortcuts })
    saveShortcuts(shortcuts)
  },
  resetShortcuts: () => {
    const reset = defaultShortcuts.map(d => ({ ...d }))
    set({ shortcuts: reset })
    saveShortcuts(reset)
  }
}))









import { create } from 'zustand'

type GetMarkdownFn = () => string
type SetMarkdownFn = (markdown: string) => void

export interface ThemePreset {
  name: string
  label: string
  variables: Record<string, string>
}

export const themePresets: ThemePreset[] = [
  {
    name: 'light',
    label: '明亮',
    variables: {
      '--bg-window': '#ffffff', '--bg-body': '#ebebeb',
      '--bg-sidebar': '#fafaf9', '--bg-titlebar': '#f3f3f3',
      '--bg-hover': '#eaeaea', '--bg-active': '#e0e0e0',
      '--color-text': '#333333', '--color-muted': '#888888',
      '--border-color': '#e5e5e5', '--highlight-bg': '#fff59d'
    }
  },
  {
    name: 'dark',
    label: '暗色',
    variables: {
      '--bg-window': '#1e1e1e', '--bg-body': '#2d2d2d',
      '--bg-sidebar': '#252526', '--bg-titlebar': '#323233',
      '--bg-hover': '#3a3a3a', '--bg-active': '#444444',
      '--color-text': '#cccccc', '--color-muted': '#888888',
      '--border-color': '#404040', '--highlight-bg': '#5a4a00'
    }
  },
  {
    name: 'sepia',
    label: '护眼',
    variables: {
      '--bg-window': '#f4ecd8', '--bg-body': '#e8dcc8',
      '--bg-sidebar': '#efe6d5', '--bg-titlebar': '#e5d5bc',
      '--bg-hover': '#dcc8a0', '--bg-active': '#d4be8c',
      '--color-text': '#43341b', '--color-muted': '#8b7355',
      '--border-color': '#d4c4a0', '--highlight-bg': '#ffe08a'
    }
  },
  {
    name: 'nord',
    label: 'Nord',
    variables: {
      '--bg-window': '#2e3440', '--bg-body': '#3b4252',
      '--bg-sidebar': '#353b49', '--bg-titlebar': '#434c5e',
      '--bg-hover': '#4c566a', '--bg-active': '#5e81ac',
      '--color-text': '#d8dee9', '--color-muted': '#81a1c1',
      '--border-color': '#4c566a', '--highlight-bg': '#8fbcbb'
    }
  }
]

let _activeTheme = localStorage.getItem('md-editor-theme') || 'light'

export function getActiveTheme(): string {
  return _activeTheme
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
  // Update theme class for CSS scoping
  root.setAttribute('data-theme', name)
  // Keep dark class for backward compatibility
  if (name === 'dark' || name === 'nord') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

export function initTheme() {
  applyTheme(_activeTheme)
  // Apply customization on load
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
  editorFontSize: 16,
  uiFontSize: 13,
  sidebarWidth: 260,
  editorMaxWidth: 850,
  editorLineHeight: 1.8,
  treeIndent: 14,
  treeFontSize: 13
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

export interface ShortcutDef {
  id: string
  label: string
  keys: string  // e.g. "Mod-KeyB"
  defaultKeys: string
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
  { id: 'bulletList', label: '无序列表', keys: 'Mod-Shift-KeyU', defaultKeys: 'Mod-Shift-KeyU' },
  { id: 'orderedList', label: '有序列表', keys: 'Mod-Shift-KeyO', defaultKeys: 'Mod-Shift-KeyO' },
  { id: 'codeBlock', label: '代码块', keys: 'Mod-Shift-KeyC', defaultKeys: 'Mod-Shift-KeyC' },
  { id: 'horizontalRule', label: '水平线', keys: 'Mod-Shift-KeyH', defaultKeys: 'Mod-Shift-KeyH' },
]

function loadShortcuts(): ShortcutDef[] {
  try {
    const saved = localStorage.getItem('md-editor-shortcuts')
    if (saved) {
      const parsed = JSON.parse(saved)
      return defaultShortcuts.map(d => {
        const found = parsed.find((p: ShortcutDef) => p.id === d.id)
        return found ? { ...d, keys: found.keys } : d
      })
    }
  } catch {}
  return defaultShortcuts.map(d => ({ ...d }))
}

function saveShortcuts(shortcuts: ShortcutDef[]) {
  localStorage.setItem('md-editor-shortcuts', JSON.stringify(shortcuts))
}

interface EditorStore {
  activeFilePath: string | null
  activeFileName: string
  isDirty: boolean
  rootFolderPath: string | null
  showSettings: boolean
  showTableDialog: boolean
  _suppressDirtyCount: number
  _suppressDirtySerial: number
  customization: CustomizationSettings
  shortcuts: ShortcutDef[]

  setActiveFile: (path: string, name: string) => void
  loadFileContent: (path: string, name: string, content: string) => void
  markDirty: () => void
  markClean: () => void
  setRootFolder: (path: string) => void
  setShowSettings: (show: boolean) => void
  openTableDialog: () => void
  closeTableDialog: () => void

  openFile: () => Promise<void>
  saveFile: () => Promise<void>
  saveFileAs: () => Promise<void>
  newFile: () => void
  openFolder: () => Promise<void>

  getMarkdown: GetMarkdownFn
  setMarkdown: SetMarkdownFn
  insertMarkdown: (markdown: string) => void
  registerEditor: (getter: GetMarkdownFn, setter: SetMarkdownFn, inserter?: (md: string) => void) => void

  setCustomization: (s: Partial<CustomizationSettings>) => void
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
  _suppressDirtyCount: 0,
  _suppressDirtySerial: 0,
  customization: loadCustomization(),
  shortcuts: loadShortcuts(),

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
    // Deferred reset: wait for all async Milkdown listeners to settle
    setTimeout(() => {
      const current = get()._suppressDirtySerial
      // Only reset if no newer loadFileContent/loadFileContent was called
      if (current === serial) {
        const cnt = get()._suppressDirtyCount - 1
        set({ _suppressDirtyCount: Math.max(0, cnt), isDirty: false })
      }
    }, 500)
  },

  markDirty: () => {
    if (get()._suppressDirtyCount > 0) return
    set({ isDirty: true })
  },
  markClean: () => set({ isDirty: false }),

  setRootFolder: (path) => set({ rootFolderPath: path }),
  setShowSettings: (show) => set({ showSettings: show }),
  openTableDialog: () => set({ showTableDialog: true }),
  closeTableDialog: () => set({ showTableDialog: false }),

  openFolder: async () => {
    const api = window.electronAPI
    if (!api) return
    const folder = await api.selectFolder()
    if (folder) {
      set({ rootFolderPath: folder })
    }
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
      set({ activeFilePath: savedPath, activeFileName: name, isDirty: false })
    }
  },

  saveFileAs: async () => {
    const api = window.electronAPI
    if (!api) return
    const content = get().getMarkdown()
    const savedPath = await api.saveFile(null, content)
    if (savedPath) {
      const name = savedPath.split(/[/\\]/).pop() || '未命名'
      set({ activeFilePath: savedPath, activeFileName: name, isDirty: false })
    }
  },

  newFile: () => {
    const serial = get()._suppressDirtySerial + 1
    set({
      activeFilePath: null,
      activeFileName: '未命名',
      isDirty: false,
      _suppressDirtyCount: get()._suppressDirtyCount + 1,
      _suppressDirtySerial: serial
    })
    get().setMarkdown('')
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

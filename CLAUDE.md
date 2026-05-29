# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start Electron dev server with HMR
npm run build    # Build all targets (main, preload, renderer)
npm run pack     # Build + package to directory (no installer)
npm run dist     # Build + create distributable installer
```

There is no test suite or linter configured yet.

## Architecture

Typora-style WYSIWYG Markdown editor built on **Electron + React + Milkdown + Zustand + Tailwind CSS**.

### Three-layer Electron architecture

- **Main process** (`electron/main.ts`) — frameless `BrowserWindow`, native menu bar, all IPC handlers for file I/O, HTML export, and window controls.
- **Preload** (`electron/preload.ts`) — `contextBridge.exposeInMainWorld('electronAPI', …)` gates all main↔renderer communication.
- **Renderer** (`src/`) — React SPA loaded via `<script type="module" src="/src/main.tsx">`.

### App layout (renderer)

```
App
├── TitleBar          (frameless custom title bar, Mac-style traffic light buttons)
│   └── TitleBarDropdown   (菜单 dropdown: open, save, export submenu, theme cycle, settings)
├── div.main-layout
│   ├── Sidebar
│   │   ├── ExplorerPane   (folder file tree, lazy-loads children via IPC on expand)
│   │   │   └── FileTree   (recursive, renders from FileInfo[] tree)
│   │   └── OutlinePane    (scans DOM for h1-h6, scrolls to heading on click)
│   └── MarkdownEditor     (Milkdown editor instance, WordCount, TableToolbar, CodeBlockLanguage)
├── SettingsDialog    (modal: theme preset selector + keyboard shortcuts reference)
├── TableDialog       (modal: rows × cols input for table insertion)
└── ContextMenu       (portal to document.body: right-click formatting menu)
```

### State management (Zustand)

Single store `useEditorStore` (`src/store/editorStore.ts`):

- Tracks `activeFilePath`, `activeFileName`, `isDirty`, `rootFolderPath`, dialog visibility.
- The editor component calls `registerEditor(getter, setter)` to wire `getMarkdown()`/`setMarkdown(content)` into the store, so any component can read/write the editor's markdown without a direct ref.
- Theme presets (light, dark, sepia, nord) are defined here as `ThemePreset` objects with CSS variable maps. `applyTheme()` writes them to `document.documentElement.style` and persists to `localStorage`.
- `_suppressDirty` flag prevents transient dirty markers during programmatic content replacement (e.g., file loading).

### Milkdown editor & plugins

Set up in `MarkdownEditor.tsx`:

- `MilkdownProvider` + `useEditor()` hook creates the editor with presets: `commonmark`, `gfm`, `history`, `listener`.
- Custom ProseMirror plugins (defined in `src/editor-plugins/`):
  - `placeholderPlugin` — sets `data-placeholder` attribute when doc is empty.
  - `tripleEnterExitCodePlugin` — three consecutive Enter presses on an empty line exit a code block.
  - `contextMenuPlugin` — captures `contextmenu` DOM event and routes through `contextMenuBridge.ts`.
- `contextMenuBridge` is a singleton module (not React) that holds a mutable reference to the current `EditorView`/`Ctx` and notifies React listeners when the menu should show/hide. This bridges the imperative ProseMirror world with the React component tree.

### IPC communication pattern

- Renderer calls `window.electronAPI.someMethod(...)` (typed by `src/types/electron.d.ts`).
- Main handles via `ipcMain.handle('channel', handler)` for request/response (invoke) or `ipcMain.on('channel', handler)` for fire-and-forget (send).
- Menu events (open/save) flow: native menu → `mainWindow.webContents.send('menu:open-file')` → preload forwards to renderer callback via `ipcRenderer.on`.

### Styling notes

- The app theme is driven entirely by CSS custom properties (e.g., `--bg-window`, `--color-text`, `--border-color`). The `:root` selector sets light defaults; `:root.dark` overrides for dark themes.
- Tailwind CSS is installed and configured but components primarily use vanilla CSS classes from `global.css`. The theme system does not go through Tailwind's `dark:` variant — it uses CSS variables instead.
- The editor area has a fixed max-width (850px) centered within a scrollable wrapper, mimicking Typora's writing-focused layout.

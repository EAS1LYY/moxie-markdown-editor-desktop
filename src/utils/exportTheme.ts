/**
 * 从当前主题 CSS 变量生成导出用 CSS
 */
export function getExportThemeCSS(): string {
  const root = document.documentElement
  const style = getComputedStyle(root)

  const bgWindow = style.getPropertyValue('--bg-window').trim() || '#ffffff'
  const bgBody = style.getPropertyValue('--bg-body').trim() || '#ebebeb'
  const bgSidebar = style.getPropertyValue('--bg-sidebar').trim() || '#fafaf9'
  const colorText = style.getPropertyValue('--color-text').trim() || '#333333'
  const colorMuted = style.getPropertyValue('--color-muted').trim() || '#888888'
  const borderColor = style.getPropertyValue('--border-color').trim() || '#e5e5e5'

  const isDark = root.classList.contains('dark')

  return `
  body.export-body {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    max-width: 850px;
    margin: 40px auto;
    padding: 0 20px;
    line-height: 1.8;
    color: ${colorText};
    background: ${bgWindow};
  }
  .export-body h1, .export-body h2, .export-body h3,
  .export-body h4, .export-body h5, .export-body h6 {
    font-weight: 600;
    margin-top: 1.2em;
    margin-bottom: 0.5em;
    color: ${colorText};
  }
  .export-body h1 { font-size: 2.2em; border-bottom: 1px solid ${borderColor}; padding-bottom: 0.3em; }
  .export-body h2 { font-size: 1.8em; }
  .export-body h3 { font-size: 1.5em; }
  .export-body p { margin-bottom: 1em; }
  .export-body code {
    background: ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'};
    padding: 2px 6px;
    border-radius: 4px;
    font-family: Consolas, "Courier New", monospace;
    font-size: 0.9em;
  }
  .export-body pre {
    background: ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)'};
    border-radius: 8px;
    padding: 16px;
    overflow-x: auto;
    font-family: Consolas, "Courier New", monospace;
    font-size: 0.9em;
    margin: 1em 0;
  }
  .export-body pre code { background: none; padding: 0; font-size: inherit; }
  .export-body table {
    border-collapse: collapse;
    width: 100%;
    margin: 1em 0;
  }
  .export-body th, .export-body td {
    border: 1px solid ${borderColor};
    padding: 8px 12px;
    text-align: left;
  }
  .export-body th { background: ${isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)'}; font-weight: 600; }
  .export-body blockquote {
    border-left: 3px solid ${borderColor};
    padding-left: 1em;
    margin-left: 0;
    color: ${colorMuted};
  }
  .export-body img { max-width: 100%; border-radius: 6px; }
  .export-body a { color: ${isDark ? '#58a6ff' : '#0969da'}; text-decoration: none; }
  .export-body a:hover { text-decoration: underline; }
  .export-body ul, .export-body ol { padding-left: 1.5em; margin-bottom: 0.5em; }
  .export-body li { margin-bottom: 0.25em; }
  .export-body li[data-checked="true"] { text-decoration: line-through; color: ${colorMuted}; }
  .export-body hr { border: none; border-top: 1px solid ${borderColor}; margin: 2em 0; }
  .export-body del { color: ${colorMuted}; }

  /* Table of Contents */
  .export-toc {
    margin-bottom: 2.5em;
    padding: 20px 24px;
    border: 1px solid ${borderColor};
    border-radius: 8px;
    background: ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'};
  }
  .export-toc h2 {
    font-size: 1.2em;
    margin-top: 0;
    margin-bottom: 12px;
    border-bottom: none;
    padding-bottom: 0;
    color: ${colorText};
  }
  .export-toc ul {
    list-style: none;
    padding-left: 0;
    margin: 0;
  }
  .export-toc li {
    margin-bottom: 4px;
    line-height: 1.6;
  }
  .export-toc li.toc-level-1 { font-weight: 600; }
  .export-toc li.toc-level-2 { padding-left: 20px; }
  .export-toc li.toc-level-3 { padding-left: 40px; }
  .export-toc a {
    color: ${colorText};
    text-decoration: none;
  }
  .export-toc a:hover {
    text-decoration: underline;
    color: ${isDark ? '#58a6ff' : '#0969da'};
  }
`
}

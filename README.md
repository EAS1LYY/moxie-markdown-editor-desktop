# 墨写 (Moxie)

> 优雅的所见即所得 Markdown 编辑器

墨写是一款基于 Electron 的桌面端 Markdown 编辑器，提供优雅、沉浸式的写作体验。采用 WYSIWYG（所见即所得）渲染方式，让你专注于内容创作。

## 特性

### 编辑体验

- **所见即所得** —— 基于 Milkdown 实时渲染，编辑即预览
- **源码视图** —— 一键切换到 Markdown 源码编辑模式
- **专注模式** —— 隐藏所有干扰，只保留编辑区
- **语法高亮** —— 代码块支持 100+ 编程语言高亮
- **图表支持** —— Mermaid 流程图、时序图、甘特图等可视化渲染
- **数学公式** —— 支持 LaTeX 数学公式渲染
- **Emoji 自动补全** —— 输入 `:` 触发 emoji 提示
- **斜杠命令** —— 输入 `/` 快速插入表格、代码块等
- **浮动工具栏** —— 选中文本时自动出现格式化工具栏
- **表格编辑器** —— 可视化插入和编辑表格
- **图片拖拽调整大小** —— 直接拖拽图片控点调整尺寸

### 文件管理

- **文件树** —— 浏览文件、搜索工作区文件、新建文件/文件夹
- **多标签页** —— 同时编辑多个文件，支持拖拽排序
- **全局搜索** —— 递归搜索文件夹中所有 Markdown 文件
- **文件排序** —— 支持按名称或修改时间排序
- **右键菜单** —— 新建、重命名、删除文件/文件夹
- **收藏夹** —— 快速访问常用文件
- **最近文件** —— 菜单中查看最近打开的文件
- **文件树自动同步** —— 窗口获取焦点时自动刷新文件树

### 大纲与导航

- **自动大纲** —— 扫描文章标题生成可点击大纲
- **展开/收起** —— 支持层级展开和收起
- **滚动高亮** —— 滚动文章时大纲自动定位并高亮当前标题
- **自动展开** —— 滚动到收起层级时自动展开父级
- **迷你地图** —— 右侧缩略视图快速导航文章
- **面包屑** —— 显示当前文件路径

### 导出

- **HTML** —— 带主题样式和自动目录的 HTML 导出
- **PDF** —— 通过打印功能导出 PDF
- **Word** —— 导出为 .doc 格式，可用 Word 打开
- **图片** —— 截取编辑区为 PNG 图片
- **导出跟随主题** —— 导出时自动应用当前主题配色

### 主题与定制

- **四套主题** —— 明亮、暗色、护眼（类纸）、Nord
- **自动主题** —— 跟随系统主题自动切换明/暗
- **自定义设置** —— 编辑器字号、行高、最大宽度、侧边栏宽度、文件树字体大小
- **快捷键自定义** —— 支持自定义所有快捷键
- **拼写检查** —— 可开关拼写检查功能

### 其他

- **命令面板** —— `Ctrl+P` 快速执行各类操作
- **图片预览** —— 双击图片全屏预览
- **富文本复制** —— 复制时保留 HTML 格式，可直接粘贴到微信公众号等平台
- **自动更新** —— 启动时自动检查更新
- **多窗口** —— 支持多个编辑器窗口

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+O` | 打开文件 |
| `Ctrl+S` | 保存文件 |
| `Ctrl+E` | 开关侧边栏 |
| `Ctrl+/` | 开关源码视图 |
| `Ctrl+P` | 打开命令面板 |
| `Ctrl+Shift+F` | 全局搜索 |
| `Ctrl+F` | 编辑器内搜索 |
| `Ctrl+Shift+P` | 专注模式 |
| `Esc` | 退出源码视图 / 关闭搜索 |

## 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | Electron 42 |
| UI 层 | React 19 + TypeScript |
| 编辑器引擎 | Milkdown 7 (ProseMirror) |
| 状态管理 | Zustand 5 |
| 样式 | Tailwind CSS 3 + CSS Variables |
| 构建 | electron-vite + electron-builder |
| 更新 | electron-updater |

## 截图

- [编辑器主界面](0/?shortcuts/01.png)
- [大纲与侧边栏](0/?shortcuts/02.png)
- [导出选项](0/?shortcuts/03.png)

## 开发

### 环境要求

- Node.js ≥ 18
- npm ≥ 9

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

启动后 Electron 窗口会自动打开，支持热更新。

### 构建

```bash
# 仅构建（输出到 out/）
npm run build

# 构建并打包为未压缩目录
npm run pack

# 构建并打包为安装包（输出到 release/）
npm run dist
```

## 项目结构

```
electron/
  main.ts          // Electron 主进程
  preload.ts       // 预加载脚本
  menu.ts          // 原生菜单栏
  config.ts        // 主进程配置
src/
  main.tsx         // 渲染进程入口
  App.tsx          // 应用根组件
  config.ts        // 应用配置
  components/      // React 组件
    MarkdownEditor.tsx   // 编辑器主体
    Sidebar.tsx          // 侧边栏容器
    ExplorerPane.tsx     // 文件树面板
    FileTree.tsx         // 递归文件树
    OutlinePane.tsx      // 大纲面板
    TabBar.tsx           // 标签页栏
    TitleBar.tsx         // 自定义标题栏
    CommandPalette.tsx   // 命令面板
    GlobalSearch.tsx     // 全局搜索
    SettingsDialog.tsx   // 设置对话框
    MiniMap.tsx          // 迷你地图
    WordCount.tsx        // 字数统计
    ...
  store/
    editorStore.ts  // Zustand 状态管理
  editor-plugins/   // ProseMirror 插件
  types/
    electron.d.ts   // TypeScript 类型声明
  styles/
    global.css      // 全局样式与主题变量
  utils/
    exportTheme.ts  // 导出主题生成
```

## 许可证

MIT

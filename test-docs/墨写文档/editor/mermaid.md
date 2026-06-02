# Mermaid 图表

墨写集成 Mermaid 图表引擎，支持将文本描述渲染为专业图表。

## 语法

在 Markdown 中创建 `mermaid` 代码块：

````markdown
```mermaid
graph TD
  A[开始] --> B[处理]
  B --> C[结束]
```
````

## 支持的图表类型

| 类型 | 关键词 | 用途 |
|------|--------|------|
| 流程图 | `graph TD` / `flowchart` | 流程与逻辑 |
| 时序图 | `sequenceDiagram` | 对象间交互 |
| 类图 | `classDiagram` | UML 类关系 |
| 状态图 | `stateDiagram-v2` | 状态机 |
| 甘特图 | `gantt` | 项目进度 |
| 饼图 | `pie` | 数据占比 |
| ER 图 | `erDiagram` | 实体关系 |
| 用户旅程 | `journey` | 用户体验流程 |
| Git 图 | `gitGraph` | 分支流程 |

## 编辑图表

| 操作 | 方式 |
|------|------|
| 进入编辑 | 双击渲染后的图表 |
| 退出编辑 | 点击图表外区域 或 按 `Esc` |
| 编辑内容 | 直接修改 Mermaid 源码 |

编辑模式下图表切换为源码，修改完成后退出编辑即重新渲染。

## 注意事项

- 语法非常严格，建议在 [Mermaid Live Editor](https://mermaid.live/) 中在线验证
- 避免使用 `style`、`linkStyle`、`click` 等保留词作为节点 ID
- 节点 ID 中不要使用特殊字符
- 首次加载稍慢（动态加载 Mermaid 库），后续即时渲染

## 相关文档

- [常见问题](../faq.md)
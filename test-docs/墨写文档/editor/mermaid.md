# Mermaid 图表

墨写内置 **Mermaid** 图表渲染引擎，支持在 Markdown 中直接编写和预览多种图表。

## 使用方式

在代码块中指定语言为 `mermaid`：

````markdown
```mermaid
graph TD
    A[开始] --> B{判断}
    B -->|是| C[执行]
    B -->|否| D[跳过]
```
````

## 支持的图表类型

| 类型 | 语法 | 说明 |
|------|------|------|
| 流程图 | `graph TD` | 流程图/决策树 |
| 时序图 | `sequenceDiagram` | 参与者交互时序 |
| 类图 | `classDiagram` | 类和接口关系 |
| 状态图 | `stateDiagram-v2` | 状态机流转 |
| 甘特图 | `gantt` | 项目时间线 |
| 饼图 | `pie` | 数据占比 |
| ER 图 | `erDiagram` | 实体关系图 |
| 用户旅程图 | `journey` | 用户行为路径 |
| Git 分支图 | `gitGraph` | Git 分支可视化 |
| XY 图表 | `xychart-beta` | 柱状图+折线图 |
| 桑基图 | `sankey-beta` | 流量/能量流向 |
| 需求图 | `requirementDiagram` | 需求关联关系 |

## 图表缩放

渲染后的图表支持**缩放控制**：

- `＋` 放大图表
- `−` 缩小图表
- `1:1` 恢复原始大小

超宽图表可以在容器内横向滚动。

## 编辑图表

双击图表区域可编辑 Mermaid 源码，编辑完成后自动重新渲染。

## 中文语法注意事项

节点标签中的中文文字直接写在 `[ ]` 或 `( )` 内即可。但节点 ID/分支名等标识符仅支持英文字母、数字、下划线和连字符。

例如 Git 分支图中，分支名需用英文：

```mermaid
gitGraph
    commit
    branch dev
    checkout dev
    commit
    checkout main
    merge dev
```

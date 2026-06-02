# Mermaid 图表用法大全
# 单击 = 查看大图 | 双击 = 编辑源码 | Esc = 退出编辑

---

## 1. 流程图

```mermaid
graph TD
    A[开始] --> B{是否登录?}
    B -->|是| C[进入主页]
    B -->|否| D[跳转登录页]
    D --> E[输入账号密码]
    E --> B
    C --> F[结束]
```

---

## 2. 时序图

```mermaid
sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant B as 后端
    U->>F: 点击登录按钮
    F->>B: 发送 POST 请求
    B-->>F: 返回 Token
    F-->>U: 跳转主页
```

---

## 3. 类图

```mermaid
classDiagram
    class 用户 {
        +String 姓名
        +String 邮箱
        +登录()
        +登出()
    }
    class 管理员 {
        +String 角色
        +管理用户()
    }
    用户 <|-- 管理员
```

---

## 4. 状态图

```mermaid
stateDiagram-v2
    [*] --> 草稿
    草稿 --> 审核中 : 提交审核
    审核中 --> 已发布 : 审核通过
    审核中 --> 草稿 : 驳回修改
    已发布 --> [*]
```

---

## 5. 甘特图

```mermaid
gantt
    title 项目开发计划
    dateFormat  YYYY-MM-DD
    section 需求阶段
    需求调研      :a1, 2025-01-01, 7d
    需求评审      :a2, after a1, 3d
    section 开发阶段
    UI 设计       :b1, after a2, 10d
    前端开发      :b2, after b1, 20d
    后端开发      :b3, after a2, 25d
    section 测试阶段
    集成测试      :c1, after b2, 10d
    上线部署      :c2, after c1, 3d
```

---

## 6. 饼图

```mermaid
pie
    title 技术栈占比
    "React" : 35
    "TypeScript" : 25
    "Electron" : 20
    "CSS" : 15
    "其他" : 5
```

---

## 7. Git 分支图

```mermaid
gitGraph
    commit
    branch 开发分支
    checkout 开发分支
    commit
    branch 功能分支
    checkout 功能分支
    commit
    checkout 开发分支
    merge 功能分支
    checkout main
    merge 开发分支
    commit tag: "v1.0"
```

---

## 8. 思维导图

```mermaid
mindmap
  root((编辑器))
    核心功能
      实时预览
      WYSIWYG 编辑
      快捷键
    扩展功能
      数学公式
      Mermaid 图表
      代码高亮
    界面
      多标签页
      侧边栏
      迷你地图
```

---

## 9. 时间线

```mermaid
timeline
    title 产品迭代路线
    2024 Q4 : 项目启动 : 技术选型
    2025 Q1 : MVP 版本 : 基础编辑功能
    2025 Q2 : 1.0 发布 : 数学公式 + 图表
    2025 Q3 : 1.5 版本 : 主题系统
    2025 Q4 : 2.0 版本 : 协作编辑
```

---

## 10. 用户旅程图

```mermaid
journey
    title 新用户首次体验
    section 下载安装
      下载软件: 3: 用户
      安装完成: 4: 用户
    section 首次使用
      打开软件: 5: 用户
      创建文档: 4: 用户
      输入内容: 3: 用户
    section 持续使用
      保存文档: 5: 用户
      分享给同事: 5: 用户
```

---

## 11. 象限图

```mermaid
quadrantChart
    title 功能优先级矩阵
    x-axis 低价值 --> 高价值
    y-axis 低难度 --> 高难度
    quadrant-1 重点项目
    quadrant-2 快速收益
    quadrant-3 暂不考虑
    quadrant-4 需要评估
    实时协作: [0.8, 0.7]
    代码高亮: [0.6, 0.2]
    导出PDF: [0.7, 0.5]
    自动保存: [0.9, 0.3]
```

---

## 12. XY 图表

```mermaid
xychart-beta
    title "月度活跃用户数"
    x-axis [1月, 2月, 3月, 4月, 5月, 6月]
    y-axis "用户数" 0 --> 10000
    bar [2000, 3500, 5000, 4800, 7200, 9000]
    line [2000, 3500, 5000, 4800, 7200, 9000]
```

---

## 13. 桑基图

```mermaid
sankey-beta
    访问者, 首页, 1000
    首页, 产品页, 600
    首页, 关于页, 200
    首页, 联系页, 200
    产品页, 购物车, 400
    产品页, 离开, 200
    购物车, 结算, 300
    购物车, 离开, 100
    结算, 支付成功, 250
    结算, 支付失败, 50
```

---

## 14. 需求图

```mermaid
requirementDiagram
    requirement 用户认证 {
        id: REQ-001
        text: 支持用户名密码登录
        risk: low
    }
    requirement 数据安全 {
        id: REQ-002
        text: 所有接口使用 HTTPS 加密
        risk: high
    }
    requirement 离线模式 {
        id: REQ-003
        text: 支持离线编辑并自动同步
        risk: medium
    }
```

---

## 15. C4 架构图

```mermaid
C4Context
    title 系统架构图
    Person(用户, "编辑器用户")
    System(编辑器, "Markdown 编辑器", "Electron + React")
    System_Ext(仓库, "Git 代码仓库")
    Rel(用户, 编辑器, "编辑文档")
    Rel(编辑器, 仓库, "同步文件")
```

---

## 16. 块图

```mermaid
block-beta
    columns 3
    编辑器["Markdown 编辑器"]:3
    block:核心层:3
        编辑引擎["编辑引擎"] 渲染["渲染引擎"] 插件["插件系统"]
    end
    block:存储层:3
        本地["本地文件"] 云端["云端同步"] 缓存["缓存"]
    end
```

---

> **操作提示**：单击图表 = 查看大图 | 双击图表 = 编辑源码 | 点击遮罩外部 = 关闭大图 | Esc = 退出编辑

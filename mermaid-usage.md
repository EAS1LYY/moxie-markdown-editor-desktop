# Mermaid Chart Examples
# Click any chart to edit its source code. Press Esc or click outside to exit edit mode.

---

## 1. Flowchart

```mermaid
graph TD
    A[Start] --> B{Logged In?}
    B -->|Yes| C[Dashboard]
    B -->|No| D[Login Page]
    D --> E[Enter Credentials]
    E --> B
    C --> F[End]
```

---

## 2. Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant D as Database
    U->>F: Click Login
    F->>B: POST /api/login
    B->>D: Query User
    D-->>B: Return User Data
    B-->>F: Return Token
    F-->>U: Redirect to Dashboard
```

---

## 3. Class Diagram

```mermaid
classDiagram
    class User {
        +String name
        +String email
        +login()
        +logout()
    }
    class Admin {
        +String role
        +manageUsers()
    }
    class Post {
        +String title
        +String content
        +Date createdAt
        +publish()
        +edit()
    }
    User <|-- Admin
    User "1" --> "*" Post : publishes
```

---

## 4. State Diagram

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Review : submit
    Review --> Published : approve
    Review --> Draft : reject
    Published --> Archived : archive
    Published --> Draft : revise
    Archived --> [*]
```

---

## 5. ER Diagram

```mermaid
erDiagram
    USER ||--o{ ORDER : creates
    USER {
        int id PK
        string name
        string email
    }
    ORDER ||--|{ ORDER_ITEM : contains
    ORDER {
        int id PK
        int user_id FK
        date created_at
    }
    ORDER_ITEM {
        int id PK
        int order_id FK
        int product_id FK
        int quantity
    }
    PRODUCT ||--o{ ORDER_ITEM : ordered_in
    PRODUCT {
        int id PK
        string name
        float price
    }
```

---

## 6. Gantt Chart

```mermaid
gantt
    title Project Timeline
    dateFormat  YYYY-MM-DD
    section Planning
    Requirements       :a1, 2025-01-01, 7d
    Review              :a2, after a1, 3d
    section Development
    UI Design           :b1, after a2, 10d
    Frontend            :b2, after b1, 20d
    Backend             :b3, after a2, 25d
    section Testing
    Integration Test    :c1, after b2, 10d
    Deployment          :c2, after c1, 3d
```

---

## 7. Pie Chart

```mermaid
pie
    title Tech Stack
    "React" : 35
    "TypeScript" : 25
    "Electron" : 20
    "CSS/Tailwind" : 15
    "Other" : 5
```

---

## 8. Git Branch Graph

```mermaid
gitGraph
    commit
    commit
    branch develop
    checkout develop
    commit
    commit
    branch feature-login
    checkout feature-login
    commit
    commit
    checkout develop
    merge feature-login
    checkout main
    merge develop
    commit tag: "v1.0.0"
```

---

## 9. Mind Map

```mermaid
mindmap
  root((Markdown Editor))
    Core Features
      Live Preview
      WYSIWYG Editing
      Shortcuts
    Extensions
      Math KaTeX
      Mermaid Charts
      Code Highlighting
    UI
      Multi-tab
      Sidebar
      Minimap
      Breadcrumb
```

---

## 10. Timeline

```mermaid
timeline
    title Product Iterations
    2024 Q4 : Project Start : Tech Stack Selection
    2025 Q1 : MVP Release : Basic Editing
    2025 Q2 : v1.0 Launch : Math + Charts
    2025 Q3 : v1.5 : Theme System + Settings
    2025 Q4 : v2.0 : Collaboration
```

---

## 11. User Journey

```mermaid
journey
    title First-time User Experience
    section Download
      Download App: 3: User
      Install Complete: 4: User
    section First Use
      Open App: 5: User
      Create Document: 4: User
      Type Content: 3: User
      Discover Features: 4: User
    section Retention
      Save Document: 5: User
      Share with Team: 5: User
```

---

## 12. Quadrant Chart

```mermaid
quadrantChart
    title Feature Priority Matrix
    x-axis Low Value --> High Value
    y-axis Low Effort --> High Effort
    quadrant-1 Key Projects
    quadrant-2 Quick Wins
    quadrant-3 Skip
    quadrant-4 Evaluate
    "Real-time Collab": [0.8, 0.7]
    "Code Highlight": [0.6, 0.2]
    "Export PDF": [0.7, 0.5]
    "Voice Input": [0.2, 0.8]
    "Auto Save": [0.9, 0.3]
    "Theme Switch": [0.5, 0.1]
```

---

## 13. XY Chart

```mermaid
xychart-beta
    title "Monthly Active Users"
    x-axis [Jan, Feb, Mar, Apr, May, Jun]
    y-axis "Users" 0 --> 10000
    bar [2000, 3500, 5000, 4800, 7200, 9000]
    line [2000, 3500, 5000, 4800, 7200, 9000]
```

---

## 14. Sankey Diagram

```mermaid
sankey-beta
    Visitors, Homepage, 1000
    Homepage, Products, 600
    Homepage, About, 200
    Homepage, Contact, 200
    Products, Cart, 400
    Products, Exit, 200
    Cart, Checkout, 300
    Cart, Exit, 100
    Checkout, Success, 250
    Checkout, Failed, 50
```

---

## 15. Requirement Diagram

```mermaid
requirementDiagram
    requirement Auth {
        id: REQ-001
        text: support username+password login
        risk: low
    }
    requirement Security {
        id: REQ-002
        text: all APIs use HTTPS
        risk: high
    }
    requirement Offline {
        id: REQ-003
        text: support offline editing with sync
        risk: medium
    }
    requirement Collaboration {
        id: REQ-004
        text: multi-user real-time editing
        risk: high
    }
```

---

## 16. C4 Architecture

```mermaid
C4Context
    title System Architecture
    Person(User, "Markdown User")
    System(Editor, "Markdown Editor", "Electron + React")
    System_Ext(GitHub, "Code Repository")
    System_Ext(CDN, "Image Storage")
    Rel(User, Editor, "Edit Document")
    Rel(Editor, GitHub, "Sync Document")
    Rel(Editor, CDN, "Upload Images")
```

---

## 17. Block Diagram

```mermaid
block-beta
    columns 3
    Editor["Markdown Editor"]:3
    block:Layers:3
        Engine["Edit Engine"] Render["Render Engine"] Plugins["Plugin System"]
    end
    block:Storage:3
        Local["Local Files"] Cloud["Cloud Sync"] Cache["Cache"]
    end
```

---

> Tip: Click any chart to edit its source code. Changes auto-render.

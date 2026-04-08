# 技术架构设计文档

**产品名称：** 个人工作台（Personal Workbench）
**文档版本：** v1.0.0
**创建日期：** 2026-04-06
**关联文档：** [PRD.md](./PRD.md)

---

## 目录

1. [技术选型总览](#一技术选型总览)
2. [整体架构设计](#二整体架构设计)
3. [前端架构](#三前端架构)
4. [后端架构](#四后端架构)
5. [数据库设计方案](#五数据库设计方案)
6. [前后端交互规范](#六前后端交互规范)
7. [前端项目目录结构](#七前端项目目录结构)
8. [后端项目目录结构](#八后端项目目录结构)
9. [关键数据流说明](#九关键数据流说明)
10. [部署方案](#十部署方案)

---

## 一、技术选型总览

### 1.1 技术栈选型表

| 分层 | 技术 | 版本建议 | 选型理由 |
|---|---|---|---|
| **前端框架** | Vue.js | 3.x | Composition API 组合式逻辑复用，TypeScript 原生支持，生态成熟 |
| **前端构建** | Vite | 5.x | 极速冷启动，原生 ESM，HMR 热更新优于 webpack |
| **前端语言** | TypeScript | 5.x | 强类型约束，与 IDE 深度配合，提升工程质量 |
| **UI 组件库** | Element Plus | 2.x | Vue 3 原生支持，组件覆盖完整，主题定制灵活 |
| **状态管理** | Pinia | 2.x | Vue 官方推荐，比 Vuex 更轻量，完整 TypeScript 推导 |
| **路由管理** | Vue Router | 4.x | Vue 官方路由，支持组合式 API |
| **富文本编辑** | TipTap | 2.x | 基于 ProseMirror，高度可扩展，适合邮件正文编辑 |
| **HTTP 客户端** | Axios | 1.x | 拦截器机制完善，易于统一封装请求/响应处理 |
| **国际化** | Vue I18n | 9.x | Vue 官方国际化方案，支持懒加载语言包 |
| **后端框架** | Midway.js | 3.x | 阿里系 Node.js 框架，IoC 容器 + 装饰器，工程规范好 |
| **后端语言** | TypeScript | 5.x | 与 Midway.js 深度集成，全栈类型一致 |
| **ORM** | TypeORM | 0.3.x | Midway.js 官方集成，支持 SQLite，装饰器定义实体 |
| **数据库** | SQLite 3 | 3.x | 无服务端进程，单文件存储，支持 WAL 模式，适合本地应用 |
| **SQLite 驱动** | better-sqlite3 | 9.x | 同步 API，性能优于异步驱动，适合本地高频读写 |
| **邮件发送** | Nodemailer | 6.x | Node.js 最成熟的 SMTP 发送库 |
| **邮件接收** | imapflow | 1.x | 现代 IMAP 客户端，支持 IDLE 推送，API 简洁 |
| **参数校验** | class-validator | 0.14.x | 配合 Midway DTO，装饰器式校验规则 |
| **日志** | midway-logger | 内置 | Midway 内置日志模块，支持按级别和日期滚动 |
| **桌面封装** | Electron | 30.x | 跨平台桌面打包，承载前端渲染与后端本地服务 |

### 1.2 数据库选型说明

> **最终选型：SQLite 3**

轻量化数据库方案对比：

| 方案 | 优点 | 缺点 | 适用场景 |
|---|---|---|---|
| **SQLite 3** ✅ | 无需独立进程、单文件、ACID 事务、支持全文检索 FTS5、WAL 并发读 | 高并发写入性能有限 | 本地应用，读多写少 |
| LowDB | 极简、JSON 文件 | 无 SQL 能力，不支持复杂查询和事务 | 简单键值配置 |
| PouchDB | 离线同步能力强 | 基于 CouchDB 模型，查询能力弱 | 需要同步的离线场景 |
| Realm | 移动端性能优异 | Node.js 支持有限，生态较窄 | 移动端优先 |

SQLite 满足本项目所有核心需求：本地存储、ACID 事务、复杂查询（邮件归档搜索）、FTS5 全文检索，并通过 SQLCipher 扩展支持数据库文件级加密（对应 NFR-S-04）。

---

## 二、整体架构设计

### 2.1 架构分层图

```
┌─────────────────────────────────────────────────────────┐
│                    Electron 桌面壳层                      │
│  ┌────────────────────────┐  ┌────────────────────────┐  │
│  │     渲染进程（前端）    │  │    主进程（Electron）  │  │
│  │   Vue 3 + TypeScript   │  │   窗口管理 / 系统通知  │  │
│  │   Pinia + Vue Router   │  │   托盘图标 / 系统快捷键 │  │
│  │   Element Plus + Vite  │  │                        │  │
│  └───────────┬────────────┘  └──────────────┬─────────┘  │
│              │ HTTP (localhost)              │ IPC        │
│  ┌───────────▼────────────────────────────────────────┐  │
│  │              后端服务层（Midway.js）                │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │  │
│  │  │Controller│ │ Service  │ │   Schedule Task  │   │  │
│  │  │  (路由)  │ │ (业务逻辑)│ │  (定时邮件同步)  │   │  │
│  │  └──────────┘ └──────────┘ └──────────────────┘   │  │
│  │  ┌─────────────────────────────────────────────┐   │  │
│  │  │              TypeORM（数据访问层）           │   │  │
│  │  └──────────────────────┬──────────────────────┘   │  │
│  └─────────────────────────┼──────────────────────────┘  │
│                             │                            │
│  ┌──────────────────────────▼──────────────────────────┐  │
│  │              本地 SQLite 数据库（单文件）             │  │
│  │   tasks / tags / mail_accounts / mails /            │  │
│  │   mail_templates / mail_archives                    │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                          │
              ┌───────────▼────────────┐
              │    外部邮件服务器       │
              │  IMAPS(993) / SMTPS(465)│
              └────────────────────────┘
```

### 2.2 模块划分

| 模块 | 前端模块 | 后端模块 | 数据库表 |
|---|---|---|---|
| 任务管理 | `views/todo` | `todo/` Controller+Service | `tasks`, `tags`, `task_tags` |
| 邮件管理 | `views/mail` | `mail/` Controller+Service | `mail_accounts`, `mails` |
| 邮件模板 | `views/mail/template` | `mail/template` | `mail_templates` |
| 邮件归档 | `views/mail/archive` | `mail/archive` | `mail_archives` |
| 系统设置 | `views/settings` | `settings` Controller+Service | `settings` |

---

## 三、前端架构

### 3.1 分层设计

```
View 层（.vue 文件）
    ↕ 调用
Store 层（Pinia）
    ↕ 调用
API 层（axios 封装）
    ↕ HTTP 请求
后端 REST API
```

### 3.2 状态管理策略

- **服务端状态**（列表、详情）：由各模块 Store 管理，调 API 后写入 store，组件从 store 读取。
- **UI 状态**（弹窗开关、加载状态）：使用组件内部 `ref/reactive`，不污染全局 store。
- **用户偏好**（主题、语言）：持久化至 `localStorage`，由 `settings store` 管理。

### 3.3 路由设计

```
/                     → 重定向至 /todo
/todo                 → TodoList 主页
/todo/:id             → 任务详情（侧边面板形式）
/mail                 → 邮件主页（默认收件箱）
/mail/:accountId      → 指定账户收件箱
/mail/archive         → 归档邮件列表
/mail/templates       → 邮件模板管理
/settings             → 系统设置
/settings/accounts    → 邮箱账户管理
```

---

## 四、后端架构

### 4.1 分层职责

| 层次 | 文件 | 职责 |
|---|---|---|
| **Controller** | `*.controller.ts` | 接收 HTTP 请求，参数校验（DTO），调用 Service，返回标准响应 |
| **Service** | `*.service.ts` | 核心业务逻辑，编排多个 Repository 操作，处理事务 |
| **Entity** | `*.entity.ts` | TypeORM 数据库表结构映射，定义字段、关系、索引 |
| **DTO** | `*.dto.ts` | 请求参数结构定义 + class-validator 校验规则 |
| **Middleware** | `*.middleware.ts` | 全局日志、请求耗时记录 |
| **Filter** | `*.filter.ts` | 全局异常捕获，统一错误响应格式 |
| **Schedule** | `*.schedule.ts` | 定时任务（邮件自动同步、逾期任务检测） |

### 4.2 统一响应格式

所有接口返回统一 JSON 结构：

```json
{
  "code": 0,
  "message": "success",
  "data": { ... },
  "timestamp": 1712345678000
}
```

错误场景：

```json
{
  "code": 40001,
  "message": "任务标题不能为空",
  "data": null,
  "timestamp": 1712345678000
}
```

### 4.3 错误码规范

| 范围 | 说明 |
|---|---|
| `0` | 成功 |
| `40001 ~ 40099` | 参数校验错误 |
| `40401 ~ 40499` | 资源不存在 |
| `50001 ~ 50099` | 服务端内部错误 |
| `60001 ~ 60099` | 邮件服务相关错误（连接失败、认证失败等） |

---

## 五、数据库设计方案

### 5.1 核心表结构（概览）

```sql
-- 任务表
tasks (id, title, description, priority, status, due_date, created_at, updated_at)

-- 标签表
tags (id, name, color, created_at)

-- 任务-标签关联表（多对多）
task_tags (task_id, tag_id)

-- 邮箱账户表（凭证 AES-256 加密存储）
mail_accounts (id, name, email, imap_host, imap_port, smtp_host, smtp_port,
               encrypted_password, is_active, sync_interval, created_at)

-- 邮件表（已同步的邮件元数据）
mails (id, account_id, message_id, subject, from_address, to_addresses,
       cc_addresses, body_text, body_html, is_read, is_starred,
       received_at, synced_at)

-- 邮件模板表
mail_templates (id, name, category, subject, body_html, variables, created_at, updated_at)

-- 邮件归档表（本地永久存储）
mail_archives (id, original_mail_id, account_id, subject, from_address,
               to_addresses, body_html, raw_eml, archived_at)

-- 系统设置表
settings (key, value, updated_at)
```

### 5.2 数据库文件规划

```
backend/database/
├── workbench.db          # 主数据库（任务、邮件、归档）
└── workbench.db-wal      # WAL 日志文件（自动生成）
```

启用 WAL 模式（Write-Ahead Logging），支持前端读取 + 后端写入的并发场景，避免读写锁冲突。

---

## 六、前后端交互规范

### 6.1 接口规范

- **协议：** HTTP/1.1，本地 `localhost:7001`
- **格式：** JSON（`Content-Type: application/json`）
- **方法：** 遵循 RESTful 语义（GET/POST/PUT/PATCH/DELETE）
- **分页：** 列表接口统一支持 `?page=1&pageSize=20` 查询参数

### 6.2 主要接口清单

**TodoList 模块**

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/tasks` | 获取任务列表（支持筛选参数） |
| POST | `/api/tasks` | 创建任务 |
| GET | `/api/tasks/:id` | 获取任务详情 |
| PUT | `/api/tasks/:id` | 更新任务 |
| DELETE | `/api/tasks/:id` | 删除任务 |
| PATCH | `/api/tasks/:id/status` | 更新任务状态 |
| GET | `/api/tags` | 获取标签列表 |
| POST | `/api/tags` | 创建标签 |
| PUT | `/api/tags/:id` | 更新标签 |
| DELETE | `/api/tags/:id` | 删除标签 |

**邮件管理模块**

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/mail/accounts` | 获取绑定账户列表 |
| POST | `/api/mail/accounts` | 添加邮箱账户 |
| POST | `/api/mail/accounts/test` | 测试账户连接 |
| DELETE | `/api/mail/accounts/:id` | 解绑账户 |
| GET | `/api/mail/mails` | 获取邮件列表 |
| POST | `/api/mail/mails/sync` | 手动同步收件箱 |
| POST | `/api/mail/send` | 发送邮件 |
| GET | `/api/mail/templates` | 获取模板列表 |
| POST | `/api/mail/templates` | 创建模板 |
| PUT | `/api/mail/templates/:id` | 更新模板 |
| DELETE | `/api/mail/templates/:id` | 删除模板 |
| GET | `/api/mail/archives` | 获取归档邮件列表 |
| POST | `/api/mail/archives` | 归档邮件 |
| POST | `/api/mail/archives/export` | 导出归档邮件 |
| POST | `/api/mail/archives/backup` | 备份数据库 |

---

## 七、前端项目目录结构

```
frontend/
│
├── public/                          # 公共静态资源（不经 Vite 处理，直接复制到构建产物）
│   ├── favicon.ico
│   └── logo.png
│
├── src/
│   │
│   ├── assets/                      # 需经 Vite 处理的静态资源
│   │   ├── images/                  # 图片资源
│   │   └── styles/                  # 全局样式
│   │       ├── variables.scss       # CSS/SCSS 变量（颜色、间距、字体等设计 Token）
│   │       ├── mixins.scss          # SCSS 复用 Mixin
│   │       ├── reset.scss           # 样式重置
│   │       └── global.scss          # 全局基础样式，在 main.ts 中引入
│   │
│   ├── components/                  # 全局公共组件（跨模块复用）
│   │   ├── base/                    # 基础原子组件（对 Element Plus 的二次封装）
│   │   │   ├── AppButton/
│   │   │   │   ├── index.vue
│   │   │   │   └── index.ts         # 组件对外导出
│   │   │   ├── AppInput/
│   │   │   ├── AppModal/
│   │   │   ├── AppTag/              # 标签徽章组件
│   │   │   └── RichEditor/          # TipTap 富文本编辑器封装
│   │   │       ├── index.vue
│   │   │       ├── Toolbar.vue      # 编辑器工具栏
│   │   │       └── extensions.ts    # TipTap 扩展配置
│   │   └── layout/                  # 布局骨架组件
│   │       ├── AppLayout.vue        # 整体布局容器（侧边栏 + 主内容区）
│   │       ├── AppSidebar.vue       # 主导航侧边栏
│   │       └── AppHeader.vue        # 顶部标题栏（搜索框、用户设置入口）
│   │
│   ├── views/                       # 页面级组件（与路由一一对应）
│   │   │
│   │   ├── todo/                    # ── TodoList 模块 ──
│   │   │   ├── index.vue            # TodoList 主页（任务列表 + 筛选面板）
│   │   │   └── components/          # 模块私有组件
│   │   │       ├── TaskList.vue     # 任务列表容器（管理排序和空状态）
│   │   │       ├── TaskItem.vue     # 单条任务行（支持拖拽排序）
│   │   │       ├── TaskDetail.vue   # 任务详情侧边面板（抽屉形式）
│   │   │       ├── TaskForm.vue     # 创建/编辑任务表单
│   │   │       ├── TaskFilter.vue   # 组合筛选面板（状态、优先级、标签、日期）
│   │   │       ├── TagManager.vue   # 标签管理弹窗
│   │   │       ├── PriorityBadge.vue # 优先级颜色标识徽章
│   │   │       └── DueDateBadge.vue # 截止日期标识（含逾期样式）
│   │   │
│   │   ├── mail/                    # ── 邮件管理模块 ──
│   │   │   ├── index.vue            # 邮件主页（三栏布局：账户列表+邮件列表+邮件正文）
│   │   │   └── components/
│   │   │       ├── AccountSidebar.vue   # 左侧邮箱账户列表面板
│   │   │       ├── MailList.vue         # 中间邮件列表
│   │   │       ├── MailItem.vue         # 单条邮件摘要行
│   │   │       ├── MailDetail.vue       # 右侧邮件正文阅读区
│   │   │       ├── ComposeModal.vue     # 撰写/回复/转发邮件弹窗
│   │   │       ├── TemplateSelector.vue # 模板选择下拉面板
│   │   │       ├── TemplateForm.vue     # 模板创建/编辑表单
│   │   │       ├── TemplatePage.vue     # 模板管理页面（完整列表+增删改）
│   │   │       ├── ArchivePage.vue      # 归档邮件页面（列表+搜索+导出）
│   │   │       └── ArchiveRuleForm.vue  # 自动归档规则配置表单
│   │   │
│   │   └── settings/                # ── 设置模块 ──
│   │       ├── index.vue            # 设置页主容器（左侧设置分类菜单）
│   │       └── components/
│   │           ├── AccountSettings.vue  # 邮箱账户绑定管理
│   │           ├── AccountForm.vue      # 账户添加/编辑表单（IMAP/SMTP 配置）
│   │           ├── GeneralSettings.vue  # 通用设置（主题、语言、同步频率）
│   │           └── DataSettings.vue     # 数据设置（数据库备份、导出路径）
│   │
│   ├── router/                      # 路由配置
│   │   └── index.ts                 # 路由定义、路由守卫（懒加载 + 动态导入）
│   │
│   ├── stores/                      # Pinia 状态管理
│   │   ├── index.ts                 # store 统一导出
│   │   ├── todo.ts                  # 任务 & 标签状态（列表缓存、筛选条件）
│   │   ├── mail.ts                  # 邮件状态（账户列表、当前邮件、收件箱缓存）
│   │   └── settings.ts              # 用户偏好设置（主题、语言）
│   │
│   ├── api/                         # HTTP 请求层（统一封装，与 Store 解耦）
│   │   ├── request.ts               # Axios 实例：基础 URL、拦截器、错误统一处理
│   │   ├── todo.ts                  # 任务相关接口定义
│   │   ├── mail.ts                  # 邮件相关接口定义
│   │   └── settings.ts              # 设置相关接口定义
│   │
│   ├── composables/                 # 可复用 Composition API Hooks
│   │   ├── useDebounce.ts           # 防抖 Hook（搜索框输入防抖）
│   │   ├── usePagination.ts         # 分页逻辑 Hook
│   │   ├── useNotification.ts       # 应用内通知（任务逾期提醒）
│   │   ├── useDragSort.ts           # 任务列表拖拽排序
│   │   └── useTheme.ts              # 主题切换 Hook（跟随系统/手动切换）
│   │
│   ├── utils/                       # 纯工具函数（无副作用，易于单测）
│   │   ├── date.ts                  # 日期格式化、相对时间、逾期判断
│   │   ├── file.ts                  # 文件下载、路径处理
│   │   └── validator.ts             # 前端通用校验规则（邮件地址格式等）
│   │
│   ├── types/                       # TypeScript 类型定义（全局共享类型）
│   │   ├── todo.ts                  # Task, Tag, Priority, TaskStatus 类型
│   │   ├── mail.ts                  # MailAccount, Mail, Template, Archive 类型
│   │   ├── api.ts                   # ApiResponse<T> 通用响应类型、分页类型
│   │   └── settings.ts              # 设置相关类型
│   │
│   ├── constants/                   # 常量定义（枚举值、配置常量）
│   │   ├── priority.ts              # 优先级枚举 + 颜色映射
│   │   ├── taskStatus.ts            # 任务状态枚举
│   │   └── mail.ts                  # 邮件端口、协议默认值等
│   │
│   ├── locales/                     # 国际化语言包
│   │   ├── index.ts                 # Vue I18n 初始化配置
│   │   ├── zh-CN.ts                 # 中文文案
│   │   └── en-US.ts                 # 英文文案
│   │
│   ├── App.vue                      # 根组件（路由出口 + 全局通知容器）
│   └── main.ts                      # 应用入口（插件注册：Pinia/Router/I18n/ElementPlus）
│
├── tests/                           # 测试目录
│   ├── unit/                        # 单元测试（Vitest）
│   │   ├── utils/                   # util 函数测试
│   │   └── composables/             # composable Hook 测试
│   └── e2e/                         # E2E 测试（Playwright）
│
├── .env                             # 公共环境变量（VITE_ 前缀才会注入前端）
├── .env.development                 # 开发环境变量
├── .env.production                  # 生产环境变量
├── index.html                       # Vite HTML 入口
├── vite.config.ts                   # Vite 配置（别名、代理、插件）
├── tsconfig.json                    # TypeScript 编译配置
├── tsconfig.app.json                # 应用代码 TS 配置
├── tsconfig.test.json               # 测试代码 TS 配置
├── vitest.config.ts                 # Vitest 单元测试配置
├── .eslintrc.cjs                    # ESLint 规则（Vue + TypeScript）
├── .prettierrc                      # Prettier 格式化配置
├── package.json
└── README.md
```

---

## 八、后端项目目录结构

```
backend/
│
├── src/
│   │
│   ├── config/                      # 多环境配置（Midway 配置层）
│   │   ├── config.default.ts        # 默认配置（端口、数据库路径、日志等）
│   │   ├── config.local.ts          # 本地开发配置（覆盖默认值）
│   │   └── config.prod.ts           # 生产构建配置
│   │
│   ├── controller/                  # 控制器层：接收请求、参数校验、返回响应
│   │   ├── todo/
│   │   │   ├── task.controller.ts   # 任务 CRUD 接口（GET/POST/PUT/DELETE /api/tasks）
│   │   │   └── tag.controller.ts    # 标签管理接口（/api/tags）
│   │   ├── mail/
│   │   │   ├── account.controller.ts   # 邮箱账户管理接口（/api/mail/accounts）
│   │   │   ├── mail.controller.ts      # 邮件读取、同步、发送接口（/api/mail/mails）
│   │   │   ├── template.controller.ts  # 邮件模板 CRUD（/api/mail/templates）
│   │   │   └── archive.controller.ts   # 归档邮件接口（/api/mail/archives）
│   │   └── settings.controller.ts   # 系统设置接口（/api/settings）
│   │
│   ├── service/                     # 业务逻辑层：核心业务实现，编排 Entity 操作
│   │   ├── todo/
│   │   │   ├── task.service.ts      # 任务增删改查、状态流转、逾期检测逻辑
│   │   │   └── tag.service.ts       # 标签管理、任务-标签关联逻辑
│   │   ├── mail/
│   │   │   ├── account.service.ts   # 账户增删改、连接测试、凭证加解密
│   │   │   ├── imap.service.ts      # IMAP 协议封装（连接/同步/监听）
│   │   │   ├── smtp.service.ts      # SMTP 协议封装（邮件发送、附件处理）
│   │   │   ├── template.service.ts  # 模板 CRUD、变量渲染（占位符替换）
│   │   │   └── archive.service.ts   # 邮件归档、规则匹配、导出、数据库备份
│   │   ├── encrypt.service.ts       # AES-256 加解密服务（账户凭证加密）
│   │   └── notification.service.ts  # 应用内通知发送（逾期任务推送至前端）
│   │
│   ├── entity/                      # TypeORM 实体（数据库表结构定义）
│   │   ├── todo/
│   │   │   ├── task.entity.ts       # Task 实体（字段、索引、与 Tag 的多对多关系）
│   │   │   └── tag.entity.ts        # Tag 实体
│   │   ├── mail/
│   │   │   ├── account.entity.ts    # MailAccount 实体（加密凭证字段）
│   │   │   ├── mail.entity.ts       # Mail 实体（邮件元数据 + 正文）
│   │   │   ├── template.entity.ts   # MailTemplate 实体
│   │   │   └── archive.entity.ts    # MailArchive 实体（含 raw_eml 字段）
│   │   └── settings.entity.ts       # Settings 实体（Key-Value 结构）
│   │
│   ├── dto/                         # 数据传输对象（请求体参数类型 + 校验规则）
│   │   ├── todo/
│   │   │   ├── task.dto.ts          # CreateTaskDTO、UpdateTaskDTO、TaskQueryDTO
│   │   │   └── tag.dto.ts           # CreateTagDTO、UpdateTagDTO
│   │   └── mail/
│   │       ├── account.dto.ts       # CreateAccountDTO（含 IMAP/SMTP 校验）
│   │       ├── send-mail.dto.ts     # SendMailDTO（收件人、主题、正文、附件）
│   │       ├── template.dto.ts      # CreateTemplateDTO、UpdateTemplateDTO
│   │       └── archive.dto.ts       # ArchiveMailDTO、ArchiveRuleDTO、ExportDTO
│   │
│   ├── middleware/                  # Midway 中间件
│   │   ├── access-log.middleware.ts # 请求日志记录（请求方法、路径、耗时）
│   │   └── cors.middleware.ts       # CORS 配置（开发环境允许 Vite devServer 跨域）
│   │
│   ├── filter/                      # 全局异常过滤器
│   │   └── global-exception.filter.ts # 捕获所有未处理异常，统一转换为标准错误响应
│   │
│   ├── guard/                       # 请求守卫（扩展点，预留本地访问来源校验）
│   │   └── local-only.guard.ts      # 校验请求来源为 localhost，拒绝外部访问
│   │
│   ├── schedule/                    # 定时任务（Midway @Schedule 装饰器）
│   │   ├── mail-sync.schedule.ts    # 定时同步各账户收件箱（可配置间隔）
│   │   └── due-check.schedule.ts    # 每日检查逾期任务，生成应用内通知
│   │
│   ├── migration/                   # TypeORM 数据库迁移脚本（版本化 Schema 变更）
│   │   ├── 1712300000000-InitSchema.ts    # 初始建表脚本
│   │   └── 1712300000001-AddArchiveRule.ts # 示例：新增归档规则表
│   │
│   └── configuration.ts             # Midway 应用配置入口（注册插件、中间件、过滤器）
│
├── database/                        # 本地 SQLite 数据库文件存放目录
│   └── .gitkeep                     # 保留空目录（database 文件不纳入版本控制）
│
├── logs/                            # 日志文件（按日期自动滚动）
│   └── .gitkeep
│
├── test/                            # 后端测试（Jest + Midway 测试工具）
│   ├── todo/
│   │   ├── task.service.test.ts     # 任务 Service 单元测试
│   │   └── task.controller.test.ts  # 任务 Controller 集成测试
│   └── mail/
│       ├── encrypt.service.test.ts  # 加密服务单元测试
│       └── template.service.test.ts # 模板变量渲染单元测试
│
├── bootstrap.js                     # 应用启动入口（生产环境 CommonJS 入口）
├── package.json
├── tsconfig.json
├── jest.config.ts                   # Jest 测试配置
├── .eslintrc.cjs
├── .prettierrc
└── README.md
```

---

## 九、关键数据流说明

### 9.1 创建任务

```
用户填写表单 → TaskForm.vue
  → 调用 todo store.createTask()
    → 调用 api/todo.ts createTask(dto)
      → POST /api/tasks
        → TaskController.create(dto)
          → class-validator 校验 CreateTaskDTO
            → TaskService.create(dto)
              → TypeORM 写入 tasks 表（事务）
                → 返回新任务实体
        ← 返回标准响应 {code:0, data: Task}
  ← store 更新本地任务列表
← 列表视图响应式刷新
```

### 9.2 邮件同步流程

```
定时触发 / 手动点击同步
  → MailSyncSchedule / mail.controller.sync()
    → AccountService.getActiveAccounts()
      → 遍历各账户，调用 ImapService.syncInbox(account)
        → 建立 IMAPS 连接（TLS）
          → 拉取最新邮件（对比本地最大 UID）
            → 解析 MIME 格式（主题、正文、附件）
              → TypeORM 批量写入 mails 表（事务）
    ← 通知前端 mail store 刷新列表
```

### 9.3 邮件归档

```
用户选中邮件 → 点击"归档"
  → POST /api/mail/archives { mailIds: [...] }
    → ArchiveController → ArchiveService.archive(mailIds)
      → 查询 mails 表获取完整邮件数据
        → 将 raw_eml 原始数据写入 mail_archives 表（SQLite 事务）
          → 可选：触发归档规则检查
    ← 返回归档成功响应
← 前端归档列表刷新
```

---

## 十、部署方案

### 10.1 开发环境

```bash
# 后端（Midway.js 开发服务器，http://localhost:7001）
cd backend && npm run dev

# 前端（Vite 开发服务器，http://localhost:5173，代理 /api 至 7001）
cd frontend && npm run dev
```

### 10.2 生产构建（Electron 桌面打包）

```
electron/                        # Electron 主进程（根目录，独立于 frontend/backend）
├── main.ts                      # 主进程入口：创建窗口、启动本地 Midway 服务
├── preload.ts                   # 预加载脚本：安全桥接 IPC
└── package.json

构建产物目录：
dist/
├── frontend/                    # Vite 静态构建产物（由 Electron 渲染进程加载）
├── backend/                     # Midway.js 编译后 JS（由 Electron 主进程启动）
└── workbench-setup.exe          # 最终打包的桌面安装程序
```

打包流程：
1. `npm run build:frontend` → Vite 构建静态资源至 `dist/frontend/`
2. `npm run build:backend` → TypeScript 编译后端至 `dist/backend/`
3. `npm run build:electron` → Electron Builder 打包成平台安装包（.exe / .dmg / .AppImage）

### 10.3 目录与模块关系速查表

| 目录 / 文件 | 所属层 | 作用一句话总结 |
|---|---|---|
| `frontend/src/views/` | 前端视图层 | 页面级组件，与路由一一对应，组织业务 UI |
| `frontend/src/components/base/` | 前端组件层 | Element Plus 二次封装，全局复用的原子组件 |
| `frontend/src/stores/` | 前端状态层 | Pinia Store，管理服务端数据缓存和全局 UI 状态 |
| `frontend/src/api/` | 前端请求层 | Axios 封装，所有后端接口调用的唯一入口 |
| `frontend/src/composables/` | 前端逻辑层 | 可复用的 Composition API 逻辑封装 |
| `frontend/src/types/` | 前端类型层 | TypeScript 接口/类型声明，前后端共享数据结构 |
| `frontend/src/constants/` | 前端常量层 | 枚举值、配置常量，避免魔法字符串 |
| `backend/src/controller/` | 后端控制层 | 接收 HTTP 请求，DTO 校验，调用 Service |
| `backend/src/service/` | 后端业务层 | 核心业务逻辑实现，是后端最重要的层 |
| `backend/src/entity/` | 后端数据层 | TypeORM 实体，数据库表结构的唯一事实来源 |
| `backend/src/dto/` | 后端校验层 | 请求参数的类型定义和校验规则 |
| `backend/src/middleware/` | 后端横切层 | 全局日志、CORS 等横切关注点 |
| `backend/src/filter/` | 后端异常层 | 统一异常捕获，保证响应格式一致 |
| `backend/src/schedule/` | 后端定时层 | 邮件定时同步、逾期任务检测等后台任务 |
| `backend/src/migration/` | 后端迁移层 | 数据库 Schema 版本化变更记录 |
| `backend/database/` | 持久化层 | SQLite 数据库文件存放目录 |

---

*文档结束 — 目录结构已针对 Vue 3 + Midway.js + SQLite 技术栈的工程规范与可扩展性进行设计，可在此基础上执行初始化脚手架搭建。*

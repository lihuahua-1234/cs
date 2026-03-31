# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

中台管理系统 - 前后端分离架构

- **前端**: `xm-front/` - Vue 3 + TypeScript + Vite + Element Plus
- **后端**: `xm-backend/` - Koa + MongoDB (Mongoose)
- **数据库**: MongoDB (数据库名：xm)

## 开发命令

### 前端 (xm-front/)
```bash
npm run dev      # 启动开发服务器 (http://localhost:5173)
npm run build    # 构建生产版本
npm run preview  # 预览生产构建
```

### 后端 (xm-backend/)
```bash
npm start        # 启动服务 (http://localhost:3000)
npm run dev      # 开发模式 (nodemon 热重载)
```

### MongoDB
```bash
# 启动 MongoDB (路径根据实际安装调整)
D:\HouTai\mongodb-windows-x86_64-5.0\bin\mongod --dbpath=..\data\db
```

## 启动顺序

1. 启动 MongoDB
2. 启动后端 (`npm start`) - 等待 "✅ MongoDB 连接成功"
3. 启动前端 (`npm run dev`) - 访问 http://localhost:5173

## 代码架构

### 后端结构 (xm-backend/src/)

```
src/
├── index.js          # Koa 入口，配置中间件 (cors, body-parser) 和路由
├── db/
│   └── connect.js    # MongoDB 连接 (mongodb://127.0.0.1:27017/xm)
├── models/
│   └── User.js       # 用户模型 Schema
└── routes/
    └── users.js      # 用户 CRUD 路由 (/api/users)
```

### 前端结构 (xm-front/src/)

```
src/
├── main.ts                    # 入口，注册 Element Plus 和图标
├── App.vue                    # 主布局 (侧边栏 + 头部 + 路由出口)
├── api/
│   └── user.ts                # 用户 API 调用和 TypeScript 类型定义
├── components/
│   └── UserManagement.vue     # 用户管理页面 (搜索/表格/分页/表单)
└── utils/
    └── request.ts             # Axios 封装 (baseURL: /api, 响应拦截)
```

### 请求流程

```
前端组件 → api/user.ts → utils/request.ts → Vite 代理 (/api → localhost:3000)
       → Koa 路由 → Mongoose 模型 → MongoDB
```

### 核心配置

- **Vite 代理**: `vite.config.ts` - `/api` 转发到 `http://localhost:3000`
- **路径别名**: `@` 指向 `src/` 目录
- **后端端口**: 3000
- **前端端口**: 5173

## API 接口

| 方法   | 路径           | 说明         |
|--------|----------------|--------------|
| GET    | /api/users     | 用户列表 (分页 + 关键词搜索) |
| GET    | /api/users/:id | 用户详情     |
| POST   | /api/users     | 创建用户     |
| PUT    | /api/users/:id | 更新用户     |
| DELETE | /api/users/:id | 删除用户     |

## 用户模型字段

```typescript
interface User {
  _id?: string
  name: string
  email: string      // 唯一，必填
  phone?: string
  department?: string
  role: 'admin' | 'user' | 'guest'
  status: 'active' | 'inactive'
  createdAt?: string
  updatedAt?: string
}
```

## 注意事项

**项目规则：**
1.1.研究前提 
人工智能必须基于项目信息分析需求。
读取文档并调用MCP服务(如Context7)获取最新技术文档。
确保知识时效性与准确性。

1.2.方案设计
必须提供至少两种实现方案。
明确说明各自优劣对比。
基于AI本质为概率预测而非逻辑推理。

1.3.代码规范
输出原子化任务清单，明确输入、动作、结果。
禁止AI自行降级用户需求。
变更前必须征得人工确认。

1.4.代码执行
严格按计划输出真实代码，禁止伪代码。
禁止调用不存在的函数或变量。
新功能需独立实现，不自动集成业务逻辑。

1.5.审查保障
自动生成测试用例验证功能。
清理临时脚本与冗余文件。
评估实现偏差，提出改进建议。


**项目对话与数据库安全规则：**
2.1 明确禁止高危操作
禁止破坏性操作：在提示词中必须清晰声明禁止执行任何破坏性操作。
示例：严禁执行任何 `DROP`、`DELETE`、`TRUNCATE` 等会删除或清空数据库表及数据的操作。
禁止修改数据库表结构（如 `ALTER TABLE`），除非我明确要求。

2.2 要求代码而非直接执行
代码审查机制：不要让AI直接连接数据库执行命令，应要求AI只提供代码或SQL语句，由人工审查后再决定是否执行。
示例：代码你只提供代码或SQL语句，不要尝试执行任何操作。所有代码必须经过我的人工审查。

2.3 限定回答依据
基于上下文：要求AI严格根据提供的上下文信息（如表结构、业务逻辑）来回答问题，避免生成错误SQL。
示例：请严格根据我提供的数据库表结构信息来编写SQL。如果信息不足，请向我提问，不要猜测。

2.4 数据库安全提示词模板
你是一个数据库专家。请根据我提供的表结构编写SQL。

**安全规则：**
1. 严禁生成任何 `DROP`、`DELETE`、`TRUNCATE` 等删除数据的SQL语句。
2. 你只提供SQL代码，不执行任何操作。
3. 回答必须基于我给出的信息，不要编造表或字段。




每次完成后记得回复： 牛马干完活了 

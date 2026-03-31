# 中台管理系统 - 运行说明

## 项目结构
```
xm/
├── xm-backend/          # 后端项目 (Koa + MongoDB)
│   └── src/
│       ├── index.js     # 入口文件
│       ├── db/
│       │   └── connect.js
│       ├── models/
│       │   └── User.js
│       └── routes/
│           ├── index.js
│           └── users.js
└── xm-front/            # 前端项目 (Vue3 + TS + Element Plus)
    └── src/
        ├── main.ts
        ├── App.vue
        ├── api/
        │   └── user.ts
        ├── components/
        │   └── UserManagement.vue
        └── utils/
            └── request.ts
```

## 运行步骤

### 第一步：启动 MongoDB 数据库

打开 **命令提示符 (CMD)** 或 **PowerShell**，运行：

```bash
D:\HouTai\mongodb-windows-x86_64-5.0\bin\mongod --dbpath=..\data\db
```

或者，如果上面路径不对，请找到你的 MongoDB 安装目录后运行类似命令。

> 注意：确保 `D:\HouTai\mongodb-windows-x86_64-5.0\data\db` 目录存在

### 第二步：启动后端服务

打开 **新的命令行窗口**，运行：

```bash
cd C:\Users\HP\xm\xm-backend
npm start
```

看到以下信息表示成功：
```
✅ MongoDB 连接成功
🚀 服务器运行在 http://localhost:3000
```

### 第三步：启动前端服务

打开 **新的命令行窗口**，运行：

```bash
cd C:\Users\HP\xm\xm-front
npm run dev
```

看到以下信息表示成功：
```
  ➜  Local:   http://localhost:5173/
```

然后在浏览器访问：**http://localhost:5173/**

## API 接口说明

| 方法   | 路径          | 说明         |
|--------|---------------|--------------|
| GET    | /api/users    | 获取用户列表 |
| GET    | /api/users/:id| 获取用户详情 |
| POST   | /api/users    | 创建用户     |
| PUT    | /api/users/:id| 更新用户     |
| DELETE | /api/users/:id| 删除用户     |

## 功能说明

1. **用户列表**：支持分页显示，每页可配置 10/20/50/100 条
2. **搜索功能**：可按姓名、邮箱、部门关键词搜索
3. **新增用户**：填写表单添加新用户
4. **编辑用户**：修改现有用户信息
5. **删除用户**：删除用户（带确认提示）

## 技术栈

- **前端**：Vue 3 + TypeScript + Vite + Element Plus + Axios
- **后端**：Koa + MongoDB (Mongoose)
- **数据库**：MongoDB (数据库名：xm)

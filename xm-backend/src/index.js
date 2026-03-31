import Koa from 'koa';
import bodyParser from 'koa-bodyparser';
import cors from '@koa/cors';
import Router from 'koa-router';
import connectDB from './db/connect.js';
import usersRouter from './routes/users.js';
import financeRouter from './routes/finance.js';
import authRouter from './routes/auth.js';
import teamProjectsRouter from './routes/team-projects.js';
import teamMembersRouter from './routes/team-members.js';
import teamCategoriesRouter from './routes/team-categories.js';
import teamTransactionsRouter from './routes/team-transactions.js';
import teamStatsRouter from './routes/team-stats.js';
import { authMiddleware } from './middleware/auth.js';

const app = new Koa();
const router = new Router();

// 健康检查
router.get('/', (ctx) => {
  ctx.body = { success: true, message: '中台管理系统 API 运行正常' };
});

// 中间件配置
app.use(cors()); // 允许跨域
app.use(bodyParser()); // 解析请求体

// 路由
app.use(router.routes());
app.use(router.allowedMethods());
app.use(authRouter.routes());
app.use(authRouter.allowedMethods());
app.use(usersRouter.routes());
app.use(usersRouter.allowedMethods());
app.use(financeRouter.routes());
app.use(financeRouter.allowedMethods());
app.use(teamProjectsRouter.routes());
app.use(teamProjectsRouter.allowedMethods());
app.use(teamMembersRouter.routes());
app.use(teamMembersRouter.allowedMethods());
app.use(teamCategoriesRouter.routes());
app.use(teamCategoriesRouter.allowedMethods());
app.use(teamTransactionsRouter.routes());
app.use(teamTransactionsRouter.allowedMethods());
app.use(teamStatsRouter.routes());
app.use(teamStatsRouter.allowedMethods());

// 启动服务器
const PORT = 3000;

const startServer = async () => {
  // 连接数据库
  await connectDB();

  app.listen(PORT, () => {
    console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
  });
};

startServer();

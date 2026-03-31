import Router from 'koa-router';
import usersRouter from './users.js';
import financeRouter from './finance.js';

const router = new Router();

// 健康检查
router.get('/', (ctx) => {
  ctx.body = { success: true, message: '中台管理系统 API 运行正常' };
});

export default router;
export { usersRouter, financeRouter };

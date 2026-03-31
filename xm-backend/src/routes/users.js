import Router from 'koa-router';
import User from '../models/User.js';

const router = new Router({
  prefix: '/api/users',
});

/**
 * 获取用户列表（支持分页和搜索）
 * GET /api/users
 */
router.get('/', async (ctx) => {
  try {
    const { page = 1, pageSize = 10, keyword = '' } = ctx.query;

    const query = keyword
      ? {
          $or: [
            { name: { $regex: keyword, $options: 'i' } },
            { email: { $regex: keyword, $options: 'i' } },
            { department: { $regex: keyword, $options: 'i' } },
          ],
        }
      : {};

    const [total, users] = await Promise.all([
      User.countDocuments(query),
      User.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(parseInt(pageSize)),
    ]);

    ctx.body = {
      success: true,
      data: {
        list: users,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取单个用户
 * GET /api/users/:id
 */
router.get('/:id', async (ctx) => {
  try {
    const user = await User.findById(ctx.params.id);
    if (!user) {
      ctx.status = 404;
      ctx.body = { success: false, message: '用户不存在' };
      return;
    }
    ctx.body = { success: true, data: user };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 创建用户
 * POST /api/users
 */
router.post('/', async (ctx) => {
  try {
    const { name, email, phone, department, gender, role, status } = ctx.request.body;

    // 检查邮箱是否已存在
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      ctx.status = 400;
      ctx.body = { success: false, message: '邮箱已被使用' };
      return;
    }

    const user = await User.create({
      name,
      email,
      phone,
      department,
      gender,
      role,
      status,
    });

    ctx.status = 201;
    ctx.body = { success: true, data: user, message: '创建成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 更新用户
 * PUT /api/users/:id
 */
router.put('/:id', async (ctx) => {
  try {
    const { name, email, phone, department, gender, role, status } = ctx.request.body;

    console.log('更新用户 - 接收到的数据:', ctx.request.body);
    console.log('gender 字段:', gender);

    // 如果修改邮箱，检查是否已被其他用户使用
    if (email) {
      const existingUser = await User.findOne({ email, _id: { $ne: ctx.params.id } });
      if (existingUser) {
        ctx.status = 400;
        ctx.body = { success: false, message: '邮箱已被使用' };
        return;
      }
    }

    const user = await User.findByIdAndUpdate(
      ctx.params.id,
      { name, email, phone, department, gender, role, status },
      { new: true, runValidators: true }
    );

    if (!user) {
      ctx.status = 404;
      ctx.body = { success: false, message: '用户不存在' };
      return;
    }

    ctx.body = { success: true, data: user, message: '更新成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 删除用户
 * DELETE /api/users/:id
 */
router.delete('/:id', async (ctx) => {
  try {
    const user = await User.findByIdAndDelete(ctx.params.id);
    if (!user) {
      ctx.status = 404;
      ctx.body = { success: false, message: '用户不存在' };
      return;
    }
    ctx.body = { success: true, message: '删除成功' };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

export default router;

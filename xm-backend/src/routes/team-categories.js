import Router from 'koa-router';
import Category from '../models/Category.js';
import Project from '../models/Project.js';
import { authMiddleware } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/team/categories',
});

// 所有路由都需要认证
router.use(authMiddleware);

/**
 * 获取分类列表
 * GET /api/team/categories?projectId=xxx&type=expense
 */
router.get('/', async (ctx) => {
  try {
    const { projectId, type } = ctx.query;

    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID 参数' };
      return;
    }

    const query = { projectId };
    if (type) {
      query.type = type;
    }

    const categories = await Category.find(query)
      .sort({ type: 1, name: 1 });

    ctx.body = {
      success: true,
      data: categories,
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 添加分类
 * POST /api/team/categories
 */
router.post('/', async (ctx) => {
  try {
    const { projectId, name, type = 'expense', icon, color } = ctx.request.body;
    const userId = ctx.state.user.userId;

    // 验证项目存在
    const project = await Project.findById(projectId);
    if (!project) {
      ctx.status = 404;
      ctx.body = { success: false, message: '项目不存在' };
      return;
    }

    // 检查分类是否已存在
    const existingCategory = await Category.findOne({ projectId, name });
    if (existingCategory) {
      ctx.status = 409;
      ctx.body = { success: false, message: '分类已存在' };
      return;
    }

    const category = await Category.create({
      projectId,
      name,
      type,
      icon,
      color,
      createdBy: userId,
      isPreset: false,
    });

    ctx.status = 201;
    ctx.body = { success: true, data: category, message: '分类添加成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 更新分类
 * PUT /api/team/categories/:id
 */
router.put('/:id', async (ctx) => {
  try {
    const { name, icon, color } = ctx.request.body;
    const userId = ctx.state.user.userId;

    const category = await Category.findById(ctx.params.id).populate('projectId');
    if (!category) {
      ctx.status = 404;
      ctx.body = { success: false, message: '分类不存在' };
      return;
    }

    // 权限检查：只有创建者可以编辑，预设分类不可编辑
    if (category.isPreset || category.createdBy.toString() !== userId) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限操作' };
      return;
    }

    const updatedCategory = await Category.findByIdAndUpdate(
      ctx.params.id,
      { name, icon, color },
      { new: true, runValidators: true }
    );

    ctx.body = { success: true, data: updatedCategory, message: '更新成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 删除分类
 * DELETE /api/team/categories/:id
 */
router.delete('/:id', async (ctx) => {
  try {
    const userId = ctx.state.user.userId;

    const category = await Category.findById(ctx.params.id);
    if (!category) {
      ctx.status = 404;
      ctx.body = { success: false, message: '分类不存在' };
      return;
    }

    // 预设分类不能删除
    if (category.isPreset) {
      ctx.status = 403;
      ctx.body = { success: false, message: '预设分类不能删除' };
      return;
    }

    // 权限检查
    if (category.createdBy.toString() !== userId) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限操作' };
      return;
    }

    // 检查是否有账目使用该分类
    const TeamTransaction = (await import('../models/TeamTransaction.js')).default;
    const transactionCount = await TeamTransaction.countDocuments({ categoryId: ctx.params.id });
    if (transactionCount > 0) {
      ctx.status = 400;
      ctx.body = { success: false, message: '该分类下有账目，无法删除' };
      return;
    }

    await Category.findByIdAndDelete(ctx.params.id);

    ctx.body = { success: true, message: '分类已删除' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 批量初始化预设分类（项目创建时调用）
 * POST /api/team/categories/init-preset
 */
router.post('/init-preset', async (ctx) => {
  try {
    const { projectId } = ctx.request.body;
    const userId = ctx.state.user.userId;

    const presetCategories = [
      { name: '餐饮', type: 'expense', icon: 'Food', color: '#FF6B6B' },
      { name: '交通', type: 'expense', icon: 'Van', color: '#4ECDC4' },
      { name: '住宿', type: 'expense', icon: 'Home', color: '#45B7D1' },
      { name: '门票', type: 'expense', icon: 'Ticket', color: '#96CEB4' },
      { name: '购物', type: 'expense', icon: 'ShoppingCart', color: '#FFEAA7' },
      { name: '娱乐', type: 'expense', icon: 'Film', color: '#DDA0DD' },
      { name: '其他', type: 'expense', icon: 'More', color: '#98D8C8' },
    ];

    // 检查是否已初始化
    const existingCount = await Category.countDocuments({ projectId, isPreset: true });
    if (existingCount > 0) {
      ctx.body = { success: true, message: '预设分类已初始化' };
      return;
    }

    const categories = await Category.insertMany(
      presetCategories.map(cat => ({
        ...cat,
        projectId,
        createdBy: userId,
        isPreset: true,
      }))
    );

    ctx.status = 201;
    ctx.body = { success: true, data: categories, message: '预设分类初始化成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

export default router;

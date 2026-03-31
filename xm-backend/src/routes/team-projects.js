import Router from 'koa-router';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import Category from '../models/Category.js';
import TeamTransaction from '../models/TeamTransaction.js';
import { authMiddleware } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/team/projects',
});

// 所有路由都需要认证
router.use(authMiddleware);

/**
 * 获取项目列表（支持关键词搜索和状态过滤）
 * GET /api/team/projects
 */
router.get('/', async (ctx) => {
  try {
    const { page = 1, pageSize = 10, keyword = '', status = '' } = ctx.query;
    const userId = ctx.state.user.userId;

    const query = {};

    // 关键词搜索
    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
      ];
    }

    // 状态过滤
    if (status) {
      query.status = status;
    }

    const [total, projects] = await Promise.all([
      Project.countDocuments(query),
      Project.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(parseInt(pageSize))
        .populate('createdBy', 'name email'),
    ]);

    // 获取每个项目的成员数量
    const projectsWithMemberCount = await Promise.all(
      projects.map(async (project) => {
        const memberCount = await ProjectMember.countDocuments({ projectId: project._id });
        return {
          ...project.toObject(),
          memberCount,
        };
      })
    );

    ctx.body = {
      success: true,
      data: {
        list: projectsWithMemberCount,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      },
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取用户参与的所有项目（简化版）
 * GET /api/team/projects/my
 */
router.get('/my', async (ctx) => {
  try {
    const userId = ctx.state.user.userId;

    // 查找用户创建的项目
    const projects = await Project.find({ createdBy: userId })
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email');

    ctx.body = {
      success: true,
      data: projects,
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取单个项目详情
 * GET /api/team/projects/:id
 */
router.get('/:id', async (ctx) => {
  try {
    const project = await Project.findById(ctx.params.id)
      .populate('createdBy', 'name email');

    if (!project) {
      ctx.status = 404;
      ctx.body = { success: false, message: '项目不存在' };
      return;
    }

    // 获取成员数量
    const memberCount = await ProjectMember.countDocuments({ projectId: project._id });
    // 获取交易数量
    const transactionCount = await TeamTransaction.countDocuments({ projectId: project._id });
    // 获取分类数量
    const categoryCount = await Category.countDocuments({ projectId: project._id });

    ctx.body = {
      success: true,
      data: {
        ...project.toObject(),
        memberCount,
        transactionCount,
        categoryCount,
      },
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 创建项目
 * POST /api/team/projects
 */
router.post('/', async (ctx) => {
  try {
    const { name, description, budget, startDate, endDate } = ctx.request.body;
    const userId = ctx.state.user.userId;

    const project = await Project.create({
      name,
      description,
      budget,
      startDate,
      endDate,
      createdBy: userId,
      status: 'active',
    });

    // 创建者自动成为项目管理员
    const user = await ctx.state.user;
    await ProjectMember.create({
      projectId: project._id,
      userId: userId,
      name: user.name,
      email: user.email,
      role: 'admin',
    });

    ctx.status = 201;
    ctx.body = { success: true, data: project, message: '项目创建成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 更新项目
 * PUT /api/team/projects/:id
 */
router.put('/:id', async (ctx) => {
  try {
    const { name, description, budget, status, startDate, endDate } = ctx.request.body;
    const userId = ctx.state.user.userId;

    const project = await Project.findById(ctx.params.id);
    if (!project) {
      ctx.status = 404;
      ctx.body = { success: false, message: '项目不存在' };
      return;
    }

    // 权限检查：只有创建者可以编辑
    if (project.createdBy.toString() !== userId) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限操作' };
      return;
    }

    const updatedProject = await Project.findByIdAndUpdate(
      ctx.params.id,
      { name, description, budget, status, startDate, endDate },
      { new: true, runValidators: true }
    );

    ctx.body = { success: true, data: updatedProject, message: '更新成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 删除项目
 * DELETE /api/team/projects/:id
 */
router.delete('/:id', async (ctx) => {
  try {
    const userId = ctx.state.user.userId;

    const project = await Project.findById(ctx.params.id);
    if (!project) {
      ctx.status = 404;
      ctx.body = { success: false, message: '项目不存在' };
      return;
    }

    // 权限检查：只有创建者可以删除
    if (project.createdBy.toString() !== userId) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限操作' };
      return;
    }

    // 级联删除：成员、分类、交易
    await Promise.all([
      ProjectMember.deleteMany({ projectId: ctx.params.id }),
      Category.deleteMany({ projectId: ctx.params.id }),
      TeamTransaction.deleteMany({ projectId: ctx.params.id }),
    ]);

    await Project.findByIdAndDelete(ctx.params.id);

    ctx.body = { success: true, message: '项目已删除' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

export default router;

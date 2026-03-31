import Router from 'koa-router';
import mongoose from 'mongoose';
import ProjectMember from '../models/ProjectMember.js';
import Project from '../models/Project.js';
import { authMiddleware } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/team/members',
});

// 所有路由都需要认证
router.use(authMiddleware);

/**
 * 获取项目成员列表
 * GET /api/team/members?projectId=xxx
 */
router.get('/', async (ctx) => {
  try {
    const { projectId } = ctx.query;

    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID 参数' };
      return;
    }

    const members = await ProjectMember.find({ projectId })
      .populate('userId', 'name email avatar')
      .sort({ role: -1, joinedAt: -1 });

    ctx.body = {
      success: true,
      data: members,
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 添加项目成员
 * POST /api/team/members
 */
router.post('/', async (ctx) => {
  try {
    const { projectId, name, email, phone, role = 'member' } = ctx.request.body;

    // 参数验证
    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID' };
      return;
    }
    if (!name || name.trim() === '') {
      ctx.status = 400;
      ctx.body = { success: false, message: '成员姓名不能为空' };
      return;
    }

    // 验证项目 ID 格式
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      ctx.status = 400;
      ctx.body = { success: false, message: '无效的项目 ID 格式' };
      return;
    }

    // 验证项目存在且用户有权限
    const project = await Project.findById(new mongoose.Types.ObjectId(projectId));
    if (!project) {
      ctx.status = 404;
      ctx.body = { success: false, message: '项目不存在' };
      return;
    }

    if (project.createdBy.toString() !== ctx.state.user.userId) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限操作（只有项目创建者可以添加成员）' };
      return;
    }

    // 检查成员是否已存在（按名称）
    const existingMember = await ProjectMember.findOne({ projectId, name });
    if (existingMember) {
      ctx.status = 409;
      ctx.body = { success: false, message: `成员"${name}"已存在` };
      return;
    }

    const member = await ProjectMember.create({
      projectId,
      name,
      email,
      phone,
      role,
    });

    ctx.status = 201;
    ctx.body = { success: true, data: member, message: '成员添加成功' };
  } catch (error) {
    console.error('添加成员错误:', error);
    ctx.status = 400;
    ctx.body = {
      success: false,
      message: error.message || '添加失败',
      details: error.toString()
    };
  }
});

/**
 * 更新成员信息
 * PUT /api/team/members/:id
 */
router.put('/:id', async (ctx) => {
  try {
    const { name, email, phone, role } = ctx.request.body;
    const userId = ctx.state.user.userId;

    const member = await ProjectMember.findById(ctx.params.id).populate('projectId');
    if (!member) {
      ctx.status = 404;
      ctx.body = { success: false, message: '成员不存在' };
      return;
    }

    // 权限检查
    const project = member.projectId;
    if (project.createdBy.toString() !== userId) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限操作' };
      return;
    }

    const updatedMember = await ProjectMember.findByIdAndUpdate(
      ctx.params.id,
      { name, email, phone, role },
      { new: true, runValidators: true }
    );

    ctx.body = { success: true, data: updatedMember, message: '更新成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 删除成员
 * DELETE /api/team/members/:id
 */
router.delete('/:id', async (ctx) => {
  try {
    const userId = ctx.state.user.userId;

    const member = await ProjectMember.findById(ctx.params.id).populate('projectId');
    if (!member) {
      ctx.status = 404;
      ctx.body = { success: false, message: '成员不存在' };
      return;
    }

    // 权限检查
    const project = member.projectId;
    if (project.createdBy.toString() !== userId) {
      ctx.status = 403;
      ctx.body = { success: false, message: '无权限操作' };
      return;
    }

    // 不能删除管理员（创建者）
    if (member.role === 'admin') {
      ctx.status = 400;
      ctx.body = { success: false, message: '不能删除项目管理员' };
      return;
    }

    await ProjectMember.findByIdAndDelete(ctx.params.id);

    ctx.body = { success: true, message: '成员已删除' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

export default router;

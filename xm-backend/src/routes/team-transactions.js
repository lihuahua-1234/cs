import Router from 'koa-router';
import TeamTransaction from '../models/TeamTransaction.js';
import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import { authMiddleware } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/team/transactions',
});

// 所有路由都需要认证
router.use(authMiddleware);

/**
 * 获取账目列表
 */
router.get('/', async (ctx) => {
  try {
    const { projectId, page = 1, pageSize = 10, categoryId, startDate, endDate, type } = ctx.query;

    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID 参数' };
      return;
    }

    const query = { projectId };

    if (categoryId) query.categoryId = categoryId;
    if (type) query.type = type;

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const [total, transactions] = await Promise.all([
      TeamTransaction.countDocuments(query),
      TeamTransaction.find(query)
        .sort({ date: -1, createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(parseInt(pageSize))
        .populate('categoryId', 'name type color')
        .populate('payerId', 'name'),
    ]);

    ctx.body = {
      success: true,
      data: {
        list: transactions,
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
 * 获取单个账目详情
 * GET /api/team/transactions/:id
 */
router.get('/:id', async (ctx) => {
  try {
    const transaction = await TeamTransaction.findById(ctx.params.id)
      .populate('categoryId', 'name type color')
      .populate('payerId', 'name email')
      .populate('participantIds', 'name')
      .populate('splitDetails.memberId', 'name');

    if (!transaction) {
      ctx.status = 404;
      ctx.body = { success: false, message: '账目不存在' };
      return;
    }

    ctx.body = {
      success: true,
      data: transaction,
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 创建账目
 * POST /api/team/transactions
 */
router.post('/', async (ctx) => {
  try {
    const {
      projectId,
      categoryId,
      type,
      amount,
      description,
      date,
      payerId,
      payerName,
      participantIds,
      splitType,
      splitDetails,
      receiptImage,
      remark,
    } = ctx.request.body;

    const userId = ctx.state.user.userId;

    // 验证项目存在
    const project = await Project.findById(projectId);
    if (!project) {
      ctx.status = 404;
      ctx.body = { success: false, message: '项目不存在' };
      return;
    }

    // 验证支付人
    const payer = await ProjectMember.findById(payerId);
    if (!payer) {
      ctx.status = 400;
      ctx.body = { success: false, message: '支付人不存在' };
      return;
    }

    // 验证分摊详情
    if (!splitDetails || splitDetails.length === 0) {
      ctx.status = 400;
      ctx.body = { success: false, message: '分摊详情不能为空' };
      return;
    }

    // 验证分摊金额总和（允许小误差）
    const totalSplitAmount = splitDetails.reduce((sum, item) => sum + item.amount, 0);
    if (Math.abs(totalSplitAmount - amount) > 0.01) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: `分摊金额总和 (${totalSplitAmount.toFixed(2)}) 与总金额 (${amount}) 不一致`
      };
      return;
    }

    const transaction = await TeamTransaction.create({
      projectId,
      categoryId,
      type,
      amount,
      description,
      date: date || new Date(),
      payerId,
      payerName,
      participantIds,
      splitType,
      splitDetails,
      receiptImage,
      remark,
    });

    ctx.status = 201;
    ctx.body = { success: true, data: transaction, message: '账目创建成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 更新账目
 * PUT /api/team/transactions/:id
 */
router.put('/:id', async (ctx) => {
  try {
    const {
      categoryId,
      type,
      amount,
      description,
      date,
      payerId,
      payerName,
      participantIds,
      splitType,
      splitDetails,
      receiptImage,
      remark,
    } = ctx.request.body;

    const transaction = await TeamTransaction.findById(ctx.params.id);
    if (!transaction) {
      ctx.status = 404;
      ctx.body = { success: false, message: '账目不存在' };
      return;
    }

    // 验证分摊详情
    if (splitDetails && splitDetails.length > 0) {
      const totalSplitAmount = splitDetails.reduce((sum, item) => sum + item.amount, 0);
      if (Math.abs(totalSplitAmount - amount) > 0.01) {
        ctx.status = 400;
        ctx.body = {
          success: false,
          message: `分摊金额总和 (${totalSplitAmount.toFixed(2)}) 与总金额 (${amount}) 不一致`
        };
        return;
      }
    }

    const updatedTransaction = await TeamTransaction.findByIdAndUpdate(
      ctx.params.id,
      {
        categoryId,
        type,
        amount,
        description,
        date,
        payerId,
        payerName,
        participantIds,
        splitType,
        splitDetails,
        receiptImage,
        remark,
      },
      { new: true, runValidators: true }
    );

    ctx.body = { success: true, data: updatedTransaction, message: '更新成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 删除账目
 * DELETE /api/team/transactions/:id
 */
router.delete('/:id', async (ctx) => {
  try {
    const transaction = await TeamTransaction.findById(ctx.params.id);
    if (!transaction) {
      ctx.status = 404;
      ctx.body = { success: false, message: '账目不存在' };
      return;
    }

    await TeamTransaction.findByIdAndDelete(ctx.params.id);

    ctx.body = { success: true, message: '账目已删除' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

export default router;

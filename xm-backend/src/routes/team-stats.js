import Router from 'koa-router';
import mongoose from 'mongoose';
import TeamTransaction from '../models/TeamTransaction.js';
import ProjectMember from '../models/ProjectMember.js';
import { authMiddleware } from '../middleware/auth.js';

const router = new Router({
  prefix: '/api/team/stats',
});

// 所有路由都需要认证
router.use(authMiddleware);

/**
 * 获取项目总览统计
 * GET /api/team/stats/overview?projectId=xxx
 */
router.get('/overview', async (ctx) => {
  try {
    const { projectId } = ctx.query;

    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID 参数' };
      return;
    }

    const projectIdObj = new mongoose.Types.ObjectId(projectId);

    // 总支出
    const expenseAgg = await TeamTransaction.aggregate([
      { $match: { projectId: projectIdObj, type: 'expense' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    // 总收入
    const incomeAgg = await TeamTransaction.aggregate([
      { $match: { projectId: projectIdObj, type: 'income' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    // 成员数量
    const memberCount = await ProjectMember.countDocuments({ projectId: projectIdObj });

    // 账目数量
    const transactionCount = await TeamTransaction.countDocuments({ projectId: projectIdObj });

    const totalExpense = expenseAgg[0]?.total || 0;
    const totalIncome = incomeAgg[0]?.total || 0;

    ctx.body = {
      success: true,
      data: {
        totalExpense,
        totalIncome,
        balance: totalIncome - totalExpense,
        memberCount,
        transactionCount,
        avgPerPerson: memberCount > 0 ? totalExpense / memberCount : 0,
      },
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取分类统计
 * GET /api/team/stats/by-category?projectId=xxx
 */
router.get('/by-category', async (ctx) => {
  try {
    const { projectId } = ctx.query;

    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID 参数' };
      return;
    }

    const projectIdObj = new mongoose.Types.ObjectId(projectId);

    // 按分类聚合支出
    const expenseByCategory = await TeamTransaction.aggregate([
      { $match: { projectId: projectIdObj, type: 'expense' } },
      {
        $group: {
          _id: '$categoryId',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      {
        $project: {
          categoryId: '$_id',
          name: '$category.name',
          color: '$category.color',
          icon: '$category.icon',
          total: 1,
          count: 1,
        },
      },
    ]);

    // 按分类聚合收入
    const incomeByCategory = await TeamTransaction.aggregate([
      { $match: { projectId: projectIdObj, type: 'income' } },
      {
        $group: {
          _id: '$categoryId',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      {
        $project: {
          categoryId: '$_id',
          name: '$category.name',
          color: '$category.color',
          icon: '$category.icon',
          total: 1,
          count: 1,
        },
      },
    ]);

    ctx.body = {
      success: true,
      data: {
        expense: expenseByCategory,
        income: incomeByCategory,
      },
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取成员消费排行
 * GET /api/team/stats/by-member?projectId=xxx
 */
router.get('/by-member', async (ctx) => {
  try {
    const { projectId } = ctx.query;

    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID 参数' };
      return;
    }

    const projectIdObj = new mongoose.Types.ObjectId(projectId);

    // 获取所有成员
    const members = await ProjectMember.find({ projectId: projectIdObj });

    // 按支付人聚合
    const paidByMember = await TeamTransaction.aggregate([
      { $match: { projectId: projectIdObj, type: 'expense' } },
      {
        $group: {
          _id: '$payerId',
          payerName: { $first: '$payerName' },
          totalPaid: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalPaid: -1 } },
    ]);

    // 按参与人计算每人应承担的金额
    const paidByParticipant = await TeamTransaction.aggregate([
      { $match: { projectId: projectIdObj, type: 'expense' } },
      { $unwind: '$splitDetails' },
      {
        $group: {
          _id: '$splitDetails.memberId',
          memberName: { $first: '$splitDetails.memberName' },
          totalAmount: { $sum: '$splitDetails.amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalAmount: -1 } },
    ]);

    // 合并数据
    const memberStats = members.map(member => {
      const memberId = member._id.toString();
      const paidRecord = paidByMember.find(p => p._id.toString() === memberId);
      const participantRecord = paidByParticipant.find(p => p._id && p._id.toString() === memberId);

      return {
        memberId,
        name: member.name,
        role: member.role,
        totalPaid: paidRecord?.totalPaid || 0,
        paidCount: paidRecord?.count || 0,
        totalConsumed: participantRecord?.totalAmount || 0,
        consumedCount: participantRecord?.count || 0,
        balance: (paidRecord?.totalPaid || 0) - (participantRecord?.totalAmount || 0),
      };
    });

    // 按代付金额排序
    memberStats.sort((a, b) => b.totalPaid - a.totalPaid);

    ctx.body = {
      success: true,
      data: memberStats,
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取结算建议
 * GET /api/team/stats/settlement?projectId=xxx
 */
router.get('/settlement', async (ctx) => {
  try {
    const { projectId } = ctx.query;

    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID 参数' };
      return;
    }

    const projectIdObj = new mongoose.Types.ObjectId(projectId);

    // 获取所有成员
    const members = await ProjectMember.find({ projectId: projectIdObj });

    // 计算每人的代付和消费
    const memberStats = await Promise.all(
      members.map(async (member) => {
        const memberId = member._id.toString();

        // 代付总额
        const paidAgg = await TeamTransaction.aggregate([
          { $match: { projectId: projectIdObj, type: 'expense', payerId: memberId } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]);

        // 消费总额（从 splitDetails 计算）
        const consumedAgg = await TeamTransaction.aggregate([
          { $match: { projectId: projectIdObj, type: 'expense' } },
          { $unwind: '$splitDetails' },
          { $match: { 'splitDetails.memberId': memberId } },
          { $group: { _id: null, total: { $sum: '$splitDetails.amount' } } },
        ]);

        const totalPaid = paidAgg[0]?.total || 0;
        const totalConsumed = consumedAgg[0]?.total || 0;

        return {
          memberId,
          name: member.name,
          totalPaid,
          totalConsumed,
          balance: totalPaid - totalConsumed,
        };
      })
    );

    // 计算总支出和人均应付
    const totalExpense = memberStats.reduce((sum, m) => sum + m.totalConsumed, 0);
    const avgPerPerson = memberStats.length > 0 ? totalExpense / memberStats.length : 0;

    // 生成结算建议
    const settlements = [];
    const debtors = memberStats.filter(m => m.balance < 0).sort((a, b) => a.balance - b.balance);
    const creditors = memberStats.filter(m => m.balance > 0).sort((a, b) => b.balance - a.balance);

    // 简化结算算法：欠款的人还给代付的人
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];
      const amount = Math.min(Math.abs(debtor.balance), creditor.balance);

      if (amount > 0.01) {
        settlements.push({
          from: debtor.name,
          fromId: debtor.memberId,
          to: creditor.name,
          toId: creditor.memberId,
          amount: Math.round(amount * 100) / 100,
        });
      }

      debtor.balance += amount;
      creditor.balance -= amount;

      if (debtor.balance >= -0.01) i++;
      if (creditor.balance <= 0.01) j++;
    }

    ctx.body = {
      success: true,
      data: {
        totalExpense,
        avgPerPerson,
        memberStats,
        settlements,
      },
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取趋势统计
 * GET /api/team/stats/trend?projectId=xxx&period=day|week|month
 */
router.get('/trend', async (ctx) => {
  try {
    const { projectId, period = 'day' } = ctx.query;

    if (!projectId) {
      ctx.status = 400;
      ctx.body = { success: false, message: '缺少项目 ID 参数' };
      return;
    }

    const projectIdObj = new mongoose.Types.ObjectId(projectId);

    // 计算日期范围
    const now = new Date();
    let startDate;
    let dateFormat;

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateFormat = '%m/%d';
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        dateFormat = '%m/%d';
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        dateFormat = '%Y-%m';
        break;
      default: // day - 最近 7 天
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        dateFormat = '%m/%d';
    }

    const trendData = await TeamTransaction.aggregate([
      {
        $match: {
          projectId: projectIdObj,
          type: 'expense',
          date: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    ctx.body = {
      success: true,
      data: trendData,
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

export default router;

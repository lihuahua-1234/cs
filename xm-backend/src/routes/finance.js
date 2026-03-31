import Router from 'koa-router';
import Transaction from '../models/Transaction.js';

const router = new Router({
  prefix: '/api/finance',
});

/**
 * 获取统计数据
 * GET /api/finance/stats
 */
router.get('/stats', async (ctx) => {
  try {
    const { startDate, endDate } = ctx.query;

    const query = {};
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // 计算总收入
    const incomeAgg = await Transaction.aggregate([
      { $match: { type: 'income', ...query } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    // 计算总支出
    const expenseAgg = await Transaction.aggregate([
      { $match: { type: 'expense', ...query } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const income = incomeAgg[0]?.total || 0;
    const expense = expenseAgg[0]?.total || 0;
    const balance = income - expense;
    const profit = income - expense;

    ctx.body = {
      success: true,
      data: {
        income,
        expense,
        balance,
        profit,
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取趋势数据
 * GET /api/finance/trend
 */
router.get('/trend', async (ctx) => {
  try {
    const { period = 'month' } = ctx.query;

    let dateGroups = [];
    let matchQuery = {};

    if (period === 'week') {
      const today = new Date();
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      matchQuery = { date: { $gte: weekAgo } };
      dateGroups = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(weekAgo.getTime() + i * 24 * 60 * 60 * 1000);
        return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
      });
    } else if (period === 'month') {
      const today = new Date();
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
      matchQuery = { date: { $gte: monthAgo } };
      dateGroups = Array.from({ length: 30 }, (_, i) => {
        const d = new Date(monthAgo.getTime() + i * 24 * 60 * 60 * 1000);
        return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
      });
    } else {
      const year = new Date().getFullYear();
      matchQuery = { date: { $gte: new Date(`${year}-01-01`) } };
      dateGroups = ['1 月', '2 月', '3 月', '4 月', '5 月', '6 月', '7 月', '8 月', '9 月', '10 月', '11 月', '12 月'];
    }

    // 按日期分组聚合
    const incomeData = await Transaction.aggregate([
      { $match: { type: 'income', ...matchQuery } },
      {
        $group: {
          _id: {
            $dateToString: { format: period === 'year' ? '%m月' : '%m/%d', date: '$date' },
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const expenseData = await Transaction.aggregate([
      { $match: { type: 'expense', ...matchQuery } },
      {
        $group: {
          _id: {
            $dateToString: { format: period === 'year' ? '%m月' : '%m/%d', date: '$date' },
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // 填充缺失的日期数据
    const incomeMap = new Map(incomeData.map(item => [item._id, item.total]));
    const expenseMap = new Map(expenseData.map(item => [item._id, item.total]));

    const incomeResult = dateGroups.map(key => incomeMap.get(key) || 0);
    const expenseResult = dateGroups.map(key => expenseMap.get(key) || 0);

    ctx.body = {
      success: true,
      data: {
        xAxis: dateGroups,
        income: incomeResult,
        expense: expenseResult,
      },
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取收支构成数据
 * GET /api/finance/composition
 */
router.get('/composition', async (ctx) => {
  try {
    const { type = 'expense' } = ctx.query;

    const data = await Transaction.aggregate([
      { $match: { type } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
        },
      },
      { $sort: { total: -1 } },
    ]);

    ctx.body = {
      success: true,
      data: data.map(item => ({
        name: item._id,
        value: item.total,
      })),
    };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取交易列表
 * GET /api/finance/transactions
 */
router.get('/transactions', async (ctx) => {
  try {
    const { page = 1, pageSize = 10, keyword = '', type = '', startDate, endDate } = ctx.query;

    const query = {};
    if (keyword) {
      query.$or = [
        { description: { $regex: keyword, $options: 'i' } },
        { category: { $regex: keyword, $options: 'i' } },
        { remark: { $regex: keyword, $options: 'i' } },
      ];
    }
    if (type) {
      query.type = type;
    }
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const [total, transactions] = await Promise.all([
      Transaction.countDocuments(query),
      Transaction.find(query)
        .sort({ date: -1 })
        .skip((page - 1) * pageSize)
        .limit(parseInt(pageSize)),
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
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 获取单个交易
 * GET /api/finance/transactions/:id
 */
router.get('/transactions/:id', async (ctx) => {
  try {
    const transaction = await Transaction.findById(ctx.params.id);
    if (!transaction) {
      ctx.status = 404;
      ctx.body = { success: false, message: '交易记录不存在' };
      return;
    }
    ctx.body = { success: true, data: transaction };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 创建交易
 * POST /api/finance/transactions
 */
router.post('/transactions', async (ctx) => {
  try {
    const { type, category, description, amount, date, status, remark } = ctx.request.body;

    const transaction = await Transaction.create({
      type,
      category,
      description,
      amount,
      date,
      status,
      remark,
    });

    ctx.status = 201;
    ctx.body = { success: true, data: transaction, message: '创建成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 更新交易
 * PUT /api/finance/transactions/:id
 */
router.put('/transactions/:id', async (ctx) => {
  try {
    const { type, category, description, amount, date, status, remark } = ctx.request.body;

    const transaction = await Transaction.findByIdAndUpdate(
      ctx.params.id,
      { type, category, description, amount, date, status, remark },
      { new: true, runValidators: true }
    );

    if (!transaction) {
      ctx.status = 404;
      ctx.body = { success: false, message: '交易记录不存在' };
      return;
    }

    ctx.body = { success: true, data: transaction, message: '更新成功' };
  } catch (error) {
    ctx.status = 400;
    ctx.body = { success: false, message: error.message };
  }
});

/**
 * 删除交易
 * DELETE /api/finance/transactions/:id
 */
router.delete('/transactions/:id', async (ctx) => {
  try {
    const transaction = await Transaction.findByIdAndDelete(ctx.params.id);
    if (!transaction) {
      ctx.status = 404;
      ctx.body = { success: false, message: '交易记录不存在' };
      return;
    }
    ctx.body = { success: true, message: '删除成功' };
  } catch (error) {
    ctx.status = 500;
    ctx.body = { success: false, message: error.message };
  }
});

export default router;

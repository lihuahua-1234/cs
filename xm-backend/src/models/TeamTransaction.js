import mongoose from 'mongoose';

/**
 * 团队记账交易模型 Schema - 支持多种分摊方式
 */
const transactionSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    type: {
      type: String,
      enum: ['expense', 'income'], // 支出/收入
      required: true,
      default: 'expense',
    },
    amount: {
      type: Number,
      required: [true, '金额不能为空'],
      min: [0, '金额必须大于 0'],
    },
    description: {
      type: String,
      required: [true, '描述不能为空'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, '日期不能为空'],
      default: Date.now,
    },
    // 支付人信息
    payerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectMember',
      required: true,
    },
    payerName: {
      type: String, // 冗余字段，方便显示
      required: true,
    },
    // 参与人列表
    participantIds: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectMember',
    }],
    // 分摊方式：equal(均摊) / fixed(指定金额) / percent(按比例) / single(一人承担)
    splitType: {
      type: String,
      enum: ['equal', 'fixed', 'percent', 'single'],
      required: true,
      default: 'equal',
    },
    // 分摊详情
    splitDetails: [{
      memberId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ProjectMember',
        required: true,
      },
      memberName: {
        type: String,
        required: true,
      },
      amount: {
        type: Number,
        required: true,
      },
      percent: {
        type: Number,
        min: 0,
        max: 100,
      },
    }],
    // 消费凭证图片（可选）
    receiptImage: {
      type: String,
    },
    remark: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// 索引优化查询
transactionSchema.index({ projectId: 1, date: -1 });
transactionSchema.index({ projectId: 1, categoryId: 1 });
transactionSchema.index({ projectId: 1, payerId: 1 });

const TeamTransaction = mongoose.model('TeamTransaction', transactionSchema);

export default TeamTransaction;

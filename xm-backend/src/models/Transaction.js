import mongoose from 'mongoose';

/**
 * 财务交易模型 Schema
 */
const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: [true, '类型不能为空'],
    },
    category: {
      type: String,
      required: [true, '类别不能为空'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, '描述不能为空'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, '金额不能为空'],
      min: [0, '金额必须大于 0'],
    },
    date: {
      type: Date,
      required: [true, '日期不能为空'],
    },
    status: {
      type: String,
      enum: ['completed', 'pending', 'cancelled'],
      default: 'completed',
    },
    remark: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true, // 自动添加 createdAt 和 updatedAt
  }
);

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;

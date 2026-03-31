import mongoose from 'mongoose';

/**
 * 分类模型 Schema - 消费/收入分类
 */
const categorySchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    name: {
      type: String,
      required: [true, '分类名称不能为空'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['expense', 'income'], // 支出/收入
      required: true,
      default: 'expense',
    },
    icon: {
      type: String,
      default: '',
    },
    color: {
      type: String,
      default: '#409EFF',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isPreset: {
      type: Boolean,
      default: false, // 是否为系统预设分类
    },
  },
  {
    timestamps: true,
  }
);

// 同一项目下分类名称唯一
categorySchema.index({ projectId: 1, name: 1 }, { unique: true });

const Category = mongoose.model('Category', categorySchema);

export default Category;

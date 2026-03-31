import mongoose from 'mongoose';

/**
 * 项目模型 Schema - 团队记账项目（如团队旅游、团队活动等）
 */
const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, '项目名称不能为空'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'archived'], // 进行中/已结束/已归档
      default: 'active',
    },
    budget: {
      type: Number,
      min: [0, '预算必须大于 0'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

const Project = mongoose.model('Project', projectSchema);

export default Project;

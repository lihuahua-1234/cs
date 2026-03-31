import mongoose from 'mongoose';

/**
 * 项目成员模型 Schema - 每个项目独立的成员列表
 */
const projectMemberSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    name: {
      type: String,
      required: [true, '成员姓名不能为空'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ['admin', 'member'], // 管理员/普通成员
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// 复合索引：同一项目中 userId 唯一（仅当 userId 存在且为 ObjectId 时）
// 允许同一项目有多个 userId=null 的成员（非系统用户的 external member）
projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true, partialFilterExpression: { userId: { $exists: true, $type: 'objectId' } } });

const ProjectMember = mongoose.model('ProjectMember', projectMemberSchema);

export default ProjectMember;

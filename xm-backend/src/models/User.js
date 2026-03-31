import mongoose from 'mongoose';

/**
 * 用户模型 Schema
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, '姓名不能为空'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, '邮箱不能为空'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, '请输入有效的邮箱地址'],
    },
    password: {
      type: String,
      required: [true, '密码不能为空'],
      minlength: [8, '密码长度必须至少 8 位'],
      select: false, // 默认不查询密码字段
    },
    phone: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
    },
    gender: {
      type: String,
      enum: ['male', 'female'],
      required: [true, '性别不能为空'],
      default: 'male',
    },
    role: {
      type: String,
      enum: ['admin', 'user', 'guest'],
      default: 'user',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    // 单点登录支持
    currentToken: {
      type: String,
      select: false,
    },
    tokenExpiresAt: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true, // 自动添加 createdAt 和 updatedAt
  }
);

const User = mongoose.model('User', userSchema);

export default User;

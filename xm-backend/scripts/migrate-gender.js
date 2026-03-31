import mongoose from 'mongoose';

/**
 * 迁移脚本：为现有用户数据添加 gender 字段
 * 运行方式：node scripts/migrate-gender.js
 */

const connectDB = async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/xm', {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  console.log('✅ MongoDB 连接成功');
};

const migrateGender = async () => {
  try {
    await connectDB();

    // 获取 User 模型
    const userSchema = new mongoose.Schema({
      name: String,
      email: String,
      phone: String,
      department: String,
      gender: { type: String, enum: ['male', 'female'], default: 'male' },
      role: String,
      status: String,
    }, { timestamps: true });

    const User = mongoose.model('User', userSchema);

    // 查找所有没有 gender 字段的用户
    const usersWithoutGender = await User.find({
      $or: [
        { gender: { $exists: false } },
        { gender: null }
      ]
    });

    console.log(`📊 找到 ${usersWithoutGender.length} 个需要迁移的用户`);

    if (usersWithoutGender.length === 0) {
      console.log('✅ 所有用户已有 gender 字段，无需迁移');
      process.exit(0);
    }

    // 批量更新，设置默认性别为 'male'
    const result = await User.updateMany(
      {
        $or: [
          { gender: { $exists: false } },
          { gender: null }
        ]
      },
      { $set: { gender: 'male' } }
    );

    console.log(`✅ 迁移完成！更新了 ${result.modifiedCount} 个用户`);
    process.exit(0);
  } catch (error) {
    console.error('❌ 迁移失败:', error.message);
    process.exit(1);
  }
};

migrateGender();

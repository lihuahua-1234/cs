import mongoose from 'mongoose';

/**
 * 连接 MongoDB 数据库
 * 数据库名称：xm
 */
const connectDB = async () => {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/xm', {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB 连接成功');
  } catch (error) {
    console.error('❌ MongoDB 连接失败:', error.message);
    process.exit(1);
  }
};

export default connectDB;

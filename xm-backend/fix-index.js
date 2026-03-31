import mongoose from 'mongoose';

const fixIndex = async () => {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/xm');
    console.log('✅ MongoDB 连接成功');

    const db = mongoose.connection;
    const collection = db.collection('projectmembers');

    // 先检查索引是否存在
    const indexes = await collection.listIndexes().toArray();
    console.log('当前索引:', indexes.map(i => i.name));

    const indexExists = indexes.some(i => i.name === 'projectId_1_userId_1');

    if (indexExists) {
      await collection.dropIndex('projectId_1_userId_1');
      console.log('✅ 已删除旧索引 projectId_1_userId_1');
    }

    // 创建新索引（使用 partialFilterExpression，只对 userId 存在的文档生效）
    // 注意：不能使用 $ne 或 $not，只能用简单的存在性检查
    await collection.createIndex(
      { projectId: 1, userId: 1 },
      {
        unique: true,
        partialFilterExpression: { userId: { $exists: true, $type: 'objectId' } }
      }
    );
    console.log('✅ 已创建新索引（允许同一项目有多个 userId=null 的成员）');

    await mongoose.disconnect();
    console.log('✅ 完成');
  } catch (error) {
    console.error('❌ 错误:', error);
    process.exit(1);
  }
};

fixIndex();

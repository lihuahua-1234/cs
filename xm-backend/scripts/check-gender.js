import mongoose from 'mongoose';

const connectDB = async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/xm', {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  console.log('✅ MongoDB 连接成功');
};

const checkGender = async () => {
  try {
    await connectDB();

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

    // 查找所有用户
    const allUsers = await User.find({}).select('name email gender');

    console.log('\n📊 所有用户的性别字段：');
    allUsers.forEach(user => {
      console.log(`  ${user.name} (${user.email}): gender = "${user.gender}"`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ 查询失败:', error.message);
    process.exit(1);
  }
};

checkGender();

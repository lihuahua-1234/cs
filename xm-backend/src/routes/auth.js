import Router from 'koa-router';
import User from '../models/User.js';
import { generateToken, hashPassword, comparePassword, getTokenExpiry, verifyToken } from '../utils/jwt.js';

const router = new Router({
  prefix: '/api/auth',
});

/**
 * 用户注册
 * POST /api/auth/register
 */
router.post('/register', async (ctx) => {
  try {
    const { name, email, password, phone, department, gender } = ctx.request.body;

    // 参数校验
    if (!name || !email || !password) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '姓名、邮箱和密码为必填项',
      };
      return;
    }

    // 密码长度校验
    if (password.length < 8 || password.length > 10) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '密码长度必须为 8-10 位',
      };
      return;
    }

    // 检查邮箱是否已存在
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      ctx.status = 409;
      ctx.body = {
        success: false,
        message: '该邮箱已被注册',
      };
      return;
    }

    // 密码加密
    const hashedPassword = await hashPassword(password);

    // 创建用户
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      department,
      gender: gender || 'male',
    });

    ctx.status = 201;
    ctx.body = {
      success: true,
      message: '注册成功',
      data: {
        userId: user._id,
        email: user.email,
        name: user.name,
      },
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = {
      success: false,
      message: error.message,
    };
  }
});

/**
 * 用户登录
 * POST /api/auth/login
 */
router.post('/login', async (ctx) => {
  try {
    const { email, password } = ctx.request.body;

    // 参数校验
    if (!email || !password) {
      ctx.status = 400;
      ctx.body = {
        success: false,
        message: '邮箱和密码不能为空',
      };
      return;
    }

    // 查找用户（包含密码字段）
    const user = await User.findOne({ email }).select('+password +currentToken +tokenExpiresAt');
    if (!user) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        message: '邮箱或密码错误',
      };
      return;
    }

    // 验证密码
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        message: '邮箱或密码错误',
      };
      return;
    }

    // 生成新 Token（单点登录：每次登录生成新 Token，旧 Token 失效）
    const token = generateToken({ userId: user._id.toString(), email: user.email });
    const tokenExpiresAt = getTokenExpiry(token);

    // 更新用户的 Token 到数据库
    user.currentToken = token;
    user.tokenExpiresAt = tokenExpiresAt;
    await user.save();

    ctx.body = {
      success: true,
      message: '登录成功',
      data: {
        token,
        tokenExpiresAt,
        user: {
          userId: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = {
      success: false,
      message: error.message,
    };
  }
});

/**
 * 用户注销
 * POST /api/auth/logout
 */
router.post('/logout', async (ctx) => {
  try {
    const authHeader = ctx.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyToken(token);

      if (decoded) {
        // 清除数据库中的 Token，使当前 Token 失效
        await User.findByIdAndUpdate(decoded.userId, {
          currentToken: null,
          tokenExpiresAt: null,
        });
      }
    }

    ctx.body = {
      success: true,
      message: '注销成功',
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = {
      success: false,
      message: error.message,
    };
  }
});

/**
 * 刷新 Token
 * POST /api/auth/refresh
 */
router.post('/refresh', async (ctx) => {
  try {
    const authHeader = ctx.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        message: '未提供认证令牌',
      };
      return;
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (!decoded) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        message: '认证令牌已过期，请重新登录',
      };
      return;
    }

    // 检查用户是否存在且 Token 有效
    const user = await User.findById(decoded.userId).select('+currentToken +tokenExpiresAt');
    if (!user || user.currentToken !== token) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        message: '认证令牌无效，请重新登录',
      };
      return;
    }

    // 生成新 Token
    const newToken = generateToken({ userId: user._id.toString(), email: user.email });
    const tokenExpiresAt = getTokenExpiry(newToken);

    // 更新数据库
    user.currentToken = newToken;
    user.tokenExpiresAt = tokenExpiresAt;
    await user.save();

    ctx.body = {
      success: true,
      message: '刷新成功',
      data: {
        token: newToken,
        tokenExpiresAt,
      },
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = {
      success: false,
      message: error.message,
    };
  }
});

/**
 * 获取当前用户信息
 * GET /api/auth/me
 */
router.get('/me', async (ctx) => {
  try {
    const authHeader = ctx.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        message: '未提供认证令牌',
      };
      return;
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (!decoded) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        message: '认证令牌无效或已过期',
      };
      return;
    }

    const user = await User.findById(decoded.userId).select('-password -currentToken -tokenExpiresAt');
    if (!user) {
      ctx.status = 404;
      ctx.body = {
        success: false,
        message: '用户不存在',
      };
      return;
    }

    ctx.body = {
      success: true,
      data: user,
    };
  } catch (error) {
    ctx.status = 400;
    ctx.body = {
      success: false,
      message: error.message,
    };
  }
});

export default router;

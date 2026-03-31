import { verifyToken } from '../utils/jwt.js';
import User from '../models/User.js';

/**
 * JWT 认证中间件
 * 验证 Token 有效性并检查是否为当前有效 Token（单点登录支持）
 */
export async function authMiddleware(ctx, next) {
  // 从 Header 获取 Token
  const authHeader = ctx.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    ctx.status = 401;
    ctx.body = {
      success: false,
      message: '未提供认证令牌',
      code: 'UNAUTHORIZED'
    };
    return;
  }

  const token = authHeader.substring(7); // 移除 'Bearer ' 前缀

  // 验证 Token 格式和有效期
  const decoded = verifyToken(token);
  if (!decoded) {
    ctx.status = 401;
    ctx.body = {
      success: false,
      message: '认证令牌无效或已过期',
      code: 'TOKEN_INVALID'
    };
    return;
  }

  // 检查用户是否存在
  const user = await User.findById(decoded.userId).select('+currentToken +tokenExpiresAt');
  if (!user) {
    ctx.status = 401;
    ctx.body = {
      success: false,
      message: '用户不存在',
      code: 'USER_NOT_FOUND'
    };
    return;
  }

  // 单点登录检查：比对当前 Token 与数据库存储的 Token
  if (!user.currentToken || user.currentToken !== token) {
    ctx.status = 401;
    ctx.body = {
      success: false,
      message: '该账号已在其他设备登录，当前登录已失效',
      code: 'TOKEN_OUTDATED'
    };
    return;
  }

  // 检查 Token 是否过期（双重检查）
  if (user.tokenExpiresAt && new Date() > user.tokenExpiresAt) {
    ctx.status = 401;
    ctx.body = {
      success: false,
      message: '认证令牌已过期',
      code: 'TOKEN_EXPIRED'
    };
    return;
  }

  // 将用户信息挂载到 ctx 上供后续使用
  ctx.state.user = {
    userId: user._id.toString(),
    email: user.email,
    name: user.name,
    role: user.role,
  };

  await next();
}

/**
 * 可选认证中间件
 * Token 存在则验证，不存在则跳过（用于公开但支持登录态的接口）
 */
export async function optionalAuthMiddleware(ctx, next) {
  const authHeader = ctx.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const decoded = verifyToken(token);

    if (decoded) {
      const user = await User.findById(decoded.userId);
      if (user && user.currentToken === token) {
        ctx.state.user = {
          userId: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
        };
      }
    }
  }

  await next();
}

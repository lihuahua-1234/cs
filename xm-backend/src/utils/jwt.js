import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'xm-team-accounting-secret-key-2026';
const TOKEN_EXPIRES_IN = '1h'; // 1 小时有效期

/**
 * 生成 JWT Token
 * @param {Object} payload - 要编码的 payload（通常包含 userId）
 * @returns {string} JWT Token
 */
export function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });
}

/**
 * 验证 JWT Token
 * @param {string} token - JWT Token
 * @returns {Object|null} 解码后的 payload，验证失败返回 null
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * 解析 Token 获取过期时间
 * @param {string} token - JWT Token
 * @returns {Date|null} 过期时间，解析失败返回 null
 */
export function getTokenExpiry(token) {
  try {
    const decoded = jwt.decode(token);
    if (decoded && decoded.exp) {
      return new Date(decoded.exp * 1000);
    }
    return null;
  } catch (error) {
    return null;
  }
}

/**
 * 密码加密
 * @param {string} password - 明文密码
 * @returns {Promise<string>} 加密后的密码 hash
 */
export async function hashPassword(password) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * 密码验证
 * @param {string} password - 明文密码
 * @param {string} hashPassword - 加密后的密码
 * @returns {Promise<boolean>} 验证结果
 */
export async function comparePassword(password, hashPassword) {
  return bcrypt.compare(password, hashPassword);
}

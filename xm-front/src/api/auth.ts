import request from '@/utils/request'

export interface LoginParams {
  email: string
  password: string
}

export interface RegisterParams {
  name: string
  email: string
  password: string
  phone?: string
  department?: string
  gender?: 'male' | 'female'
}

export interface LoginResponse {
  token: string
  tokenExpiresAt: string
  user: {
    userId: string
    email: string
    name: string
    role: 'admin' | 'user' | 'guest'
  }
}

export interface UserInfo {
  _id: string
  name: string
  email: string
  phone?: string
  department?: string
  gender: 'male' | 'female'
  role: 'admin' | 'user' | 'guest'
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

/**
 * 用户登录
 */
export const login = (data: LoginParams) => {
  return request<any, { data: LoginResponse }>({
    url: '/auth/login',
    method: 'post',
    data,
  })
}

/**
 * 用户注册
 */
export const register = (data: RegisterParams) => {
  return request<any, { data: { userId: string; email: string; name: string } }>({
    url: '/auth/register',
    method: 'post',
    data,
  })
}

/**
 * 用户注销
 */
export const logout = () => {
  return request({
    url: '/auth/logout',
    method: 'post',
  })
}

/**
 * 刷新 Token
 */
export const refreshToken = () => {
  return request<any, { data: { token: string; tokenExpiresAt: string } }>({
    url: '/auth/refresh',
    method: 'post',
  })
}

/**
 * 获取当前用户信息
 */
export const getCurrentUser = () => {
  return request<any, { data: UserInfo }>({
    url: '/auth/me',
    method: 'get',
  })
}

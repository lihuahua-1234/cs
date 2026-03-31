import request from '@/utils/request'

export interface User {
  _id?: string
  name: string
  email: string
  phone?: string
  department?: string
  gender?: 'male' | 'female'
  role: 'admin' | 'user' | 'guest'
  status: 'active' | 'inactive'
  createdAt?: string
  updatedAt?: string
}

export interface UserListParams {
  page?: number
  pageSize?: number
  keyword?: string
}

export interface UserListData {
  list: User[]
  total: number
  page: number
  pageSize: number
}

/**
 * 获取用户列表
 */
export const getUserList = (params: UserListParams) => {
  return request<any, { data: UserListData }>({
    url: '/users',
    method: 'get',
    params,
  })
}

/**
 * 获取用户详情
 */
export const getUserDetail = (id: string) => {
  return request<any, { data: User }>({
    url: `/users/${id}`,
    method: 'get',
  })
}

/**
 * 创建用户
 */
export const createUser = (data: User) => {
  return request<any, { data: User }>({
    url: '/users',
    method: 'post',
    data,
  })
}

/**
 * 更新用户
 */
export const updateUser = (id: string, data: User) => {
  return request<any, { data: User }>({
    url: `/users/${id}`,
    method: 'put',
    data,
  })
}

/**
 * 删除用户
 */
export const deleteUser = (id: string) => {
  return request({
    url: `/users/${id}`,
    method: 'delete',
  })
}

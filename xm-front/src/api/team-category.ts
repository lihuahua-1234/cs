import request from '@/utils/request'

export interface Category {
  _id?: string
  projectId: string
  name: string
  type: 'expense' | 'income'
  icon?: string
  color?: string
  createdBy?: string
  isPreset?: boolean
  createdAt?: string
  updatedAt?: string
}

/**
 * 获取分类列表
 */
export const getCategoryList = (projectId: string, type?: string) => {
  return request<any, { data: Category[] }>({
    url: '/team/categories',
    method: 'get',
    params: { projectId, type },
  })
}

/**
 * 添加分类
 */
export const addCategory = (data: { projectId: string; name: string; type?: string; icon?: string; color?: string }) => {
  return request<any, { data: Category }>({
    url: '/team/categories',
    method: 'post',
    data,
  })
}

/**
 * 更新分类
 */
export const updateCategory = (id: string, data: { name?: string; icon?: string; color?: string }) => {
  return request<any, { data: Category }>({
    url: `/team/categories/${id}`,
    method: 'put',
    data,
  })
}

/**
 * 删除分类
 */
export const deleteCategory = (id: string) => {
  return request({
    url: `/team/categories/${id}`,
    method: 'delete',
  })
}

/**
 * 初始化预设分类
 */
export const initPresetCategories = (projectId: string) => {
  return request<any, { data: Category[] }>({
    url: '/team/categories/init-preset',
    method: 'post',
    data: { projectId },
  })
}

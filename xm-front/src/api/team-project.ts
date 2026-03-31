import request from '@/utils/request'

export interface Project {
  _id?: string
  name: string
  description?: string
  status: 'active' | 'completed' | 'archived'
  budget?: number
  createdBy?: string
  startDate?: string
  endDate?: string
  memberCount?: number
  transactionCount?: number
  categoryCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface ProjectListParams {
  page?: number
  pageSize?: number
  keyword?: string
  status?: string
}

export interface ProjectListData {
  list: Project[]
  total: number
  page: number
  pageSize: number
}

/**
 * 获取项目列表
 */
export const getProjectList = (params: ProjectListParams) => {
  return request<any, { data: ProjectListData }>({
    url: '/team/projects',
    method: 'get',
    params,
  })
}

/**
 * 获取我的项目
 */
export const getMyProjects = () => {
  return request<any, { data: Project[] }>({
    url: '/team/projects/my',
    method: 'get',
  })
}

/**
 * 获取项目详情
 */
export const getProjectDetail = (id: string) => {
  return request<any, { data: Project }>({
    url: `/team/projects/${id}`,
    method: 'get',
  })
}

/**
 * 创建项目
 */
export const createProject = (data: Project) => {
  return request<any, { data: Project }>({
    url: '/team/projects',
    method: 'post',
    data,
  })
}

/**
 * 更新项目
 */
export const updateProject = (id: string, data: Project) => {
  return request<any, { data: Project }>({
    url: `/team/projects/${id}`,
    method: 'put',
    data,
  })
}

/**
 * 删除项目
 */
export const deleteProject = (id: string) => {
  return request({
    url: `/team/projects/${id}`,
    method: 'delete',
  })
}

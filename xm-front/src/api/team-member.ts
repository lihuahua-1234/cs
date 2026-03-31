import request from '@/utils/request'

export interface ProjectMember {
  _id?: string
  projectId: string
  userId: string
  name: string
  email?: string
  phone?: string
  role: 'admin' | 'member'
  joinedAt?: string
  createdAt?: string
  updatedAt?: string
}

/**
 * 获取项目成员列表
 */
export const getMemberList = (projectId: string) => {
  return request<any, { data: ProjectMember[] }>({
    url: '/team/members',
    method: 'get',
    params: { projectId },
  })
}

/**
 * 添加项目成员
 */
export const addMember = (data: { projectId: string; name: string; email?: string; phone?: string; role?: string }) => {
  return request<any, { data: ProjectMember }>({
    url: '/team/members',
    method: 'post',
    data,
  })
}

/**
 * 更新成员信息
 */
export const updateMember = (id: string, data: { name?: string; email?: string; phone?: string; role?: string }) => {
  return request<any, { data: ProjectMember }>({
    url: `/team/members/${id}`,
    method: 'put',
    data,
  })
}

/**
 * 删除成员
 */
export const deleteMember = (id: string) => {
  return request({
    url: `/team/members/${id}`,
    method: 'delete',
  })
}

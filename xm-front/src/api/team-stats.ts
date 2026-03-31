import request from '@/utils/request'

export interface OverviewStats {
  totalExpense: number
  totalIncome: number
  balance: number
  memberCount: number
  transactionCount: number
  avgPerPerson: number
}

export interface CategoryStats {
  categoryId: string
  name: string
  color: string
  icon: string
  total: number
  count: number
}

export interface MemberStats {
  memberId: string
  name: string
  role: string
  totalPaid: number
  paidCount: number
  totalConsumed: number
  consumedCount: number
  balance: number
}

export interface Settlement {
  from: string
  fromId: string
  to: string
  toId: string
  amount: number
}

export interface SettlementStats {
  totalExpense: number
  avgPerPerson: number
  memberStats: MemberStats[]
  settlements: Settlement[]
}

/**
 * 获取项目总览统计
 */
export const getOverviewStats = (projectId: string) => {
  return request<any, { data: OverviewStats }>({
    url: '/team/stats/overview',
    method: 'get',
    params: { projectId },
  })
}

/**
 * 获取分类统计
 */
export const getCategoryStats = (projectId: string) => {
  return request<any, { data: { expense: CategoryStats[]; income: CategoryStats[] } }>({
    url: '/team/stats/by-category',
    method: 'get',
    params: { projectId },
  })
}

/**
 * 获取成员消费排行
 */
export const getMemberStats = (projectId: string) => {
  return request<any, { data: MemberStats[] }>({
    url: '/team/stats/by-member',
    method: 'get',
    params: { projectId },
  })
}

/**
 * 获取结算建议
 */
export const getSettlementStats = (projectId: string) => {
  return request<any, { data: SettlementStats }>({
    url: '/team/stats/settlement',
    method: 'get',
    params: { projectId },
  })
}

/**
 * 获取趋势统计
 */
export const getTrendStats = (projectId: string, period: string) => {
  return request<any, { data: { _id: string; total: number; count: number }[] }>({
    url: '/team/stats/trend',
    method: 'get',
    params: { projectId, period },
  })
}

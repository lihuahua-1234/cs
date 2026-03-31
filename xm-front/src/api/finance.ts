import request from '@/utils/request'

export interface Transaction {
  _id?: string
  type: 'income' | 'expense'
  category: string
  description: string
  amount: number
  date: string
  status: 'completed' | 'pending' | 'cancelled'
  remark?: string
  createdAt?: string
  updatedAt?: string
}

export interface TransactionListParams {
  page?: number
  pageSize?: number
  keyword?: string
  type?: string
  startDate?: string
  endDate?: string
}

export interface TransactionListData {
  list: Transaction[]
  total: number
  page: number
  pageSize: number
}

export interface StatsData {
  income: number
  expense: number
  balance: number
  profit: number
}

export interface TrendData {
  xAxis: string[]
  income: number[]
  expense: number[]
}

export interface CompositionData {
  name: string
  value: number
}

/**
 * 获取统计数据
 */
export const getStats = (params?: { startDate?: string; endDate?: string }) => {
  return request<any, { data: StatsData }>({
    url: '/finance/stats',
    method: 'get',
    params,
  })
}

/**
 * 获取趋势数据
 */
export const getTrend = (params?: { period?: string }) => {
  return request<any, { data: TrendData }>({
    url: '/finance/trend',
    method: 'get',
    params,
  })
}

/**
 * 获取收支构成数据
 */
export const getComposition = (params?: { type?: string }) => {
  return request<any, { data: CompositionData[] }>({
    url: '/finance/composition',
    method: 'get',
    params,
  })
}

/**
 * 获取交易列表
 */
export const getTransactionList = (params: TransactionListParams) => {
  return request<any, { data: TransactionListData }>({
    url: '/finance/transactions',
    method: 'get',
    params,
  })
}

/**
 * 获取交易详情
 */
export const getTransactionDetail = (id: string) => {
  return request<any, { data: Transaction }>({
    url: `/finance/transactions/${id}`,
    method: 'get',
  })
}

/**
 * 创建交易
 */
export const createTransaction = (data: Transaction) => {
  return request<any, { data: Transaction }>({
    url: '/finance/transactions',
    method: 'post',
    data,
  })
}

/**
 * 更新交易
 */
export const updateTransaction = (id: string, data: Transaction) => {
  return request<any, { data: Transaction }>({
    url: `/finance/transactions/${id}`,
    method: 'put',
    data,
  })
}

/**
 * 删除交易
 */
export const deleteTransaction = (id: string) => {
  return request({
    url: `/finance/transactions/${id}`,
    method: 'delete',
  })
}

import request from '@/utils/request'

export interface SplitDetail {
  memberId: string
  memberName: string
  amount: number
  percent?: number
}

export interface Transaction {
  _id?: string
  projectId: string
  categoryId: string
  type: 'expense' | 'income'
  amount: number
  description: string
  date: string
  payerId: string
  payerName: string
  participantIds: string[]
  splitType: 'equal' | 'fixed' | 'percent' | 'single'
  splitDetails: SplitDetail[]
  receiptImage?: string
  remark?: string
  createdAt?: string
  updatedAt?: string
}

export interface TransactionListParams {
  projectId: string
  page?: number
  pageSize?: number
  categoryId?: string
  startDate?: string
  endDate?: string
  type?: string
}

export interface TransactionListData {
  list: Transaction[]
  total: number
  page: number
  pageSize: number
}

/**
 * 获取账目列表
 */
export const getTransactionList = (params: TransactionListParams) => {
  return request<any, { data: TransactionListData }>({
    url: '/team/transactions',
    method: 'get',
    params,
  })
}

/**
 * 获取账目详情
 */
export const getTransactionDetail = (id: string) => {
  return request<any, { data: Transaction }>({
    url: `/team/transactions/${id}`,
    method: 'get',
  })
}

/**
 * 创建账目
 */
export const createTransaction = (data: Transaction) => {
  return request<any, { data: Transaction }>({
    url: '/team/transactions',
    method: 'post',
    data,
  })
}

/**
 * 更新账目
 */
export const updateTransaction = (id: string, data: Transaction) => {
  return request<any, { data: Transaction }>({
    url: `/team/transactions/${id}`,
    method: 'put',
    data,
  })
}

/**
 * 删除账目
 */
export const deleteTransaction = (id: string) => {
  return request({
    url: `/team/transactions/${id}`,
    method: 'delete',
  })
}

import axios from 'axios'
import { ElMessage } from 'element-plus'

// 创建 axios 实例
const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

// 请求拦截器 - 自动携带 Token
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    const res = response.data
    if (!res.success) {
      ElMessage.error(res.message || '请求失败')
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    return res
  },
  (error) => {
    // Token 过期或无效，跳转登录页
    if (error.response && (error.response.status === 401)) {
      const message = error.response.data?.message || '认证失败，请重新登录'
      ElMessage.error(message)
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      // 跳转登录页
      window.location.href = '/login'
    } else if (error.response && error.response.data) {
      // 有后端响应，显示后端返回的错误信息
      const message = error.response.data.message || error.message || '请求失败'
      ElMessage.error(message)
      return Promise.reject(new Error(message))
    } else {
      ElMessage.error(error.message || '网络错误')
      return Promise.reject(error)
    }
  }
)

export default request

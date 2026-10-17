import axios from 'axios'

// 🌟 极简配置：不需要任何环境变量
const request = axios.create({
  baseURL: '', // 留空即可
  timeout: 10000
})

// 请求拦截器 (保持你的 Token 逻辑)
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

export default request
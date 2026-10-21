// src/utils/request.ts
import axios from 'axios'
import router from '../router'
// 从 casdoor.js 里引入那个负责拉取 config.json 的 Promise
import { casdoorSdkReady } from '../casdoor'

const request = axios.create({
  // 这里千万不要写 baseURL，留空，我们要动态拼接绝对路径
  timeout: 10000
})

// 一个专门保存后端地址的变量
let runtimeBackendUrl = ''

// 请求拦截器
request.interceptors.request.use(
  async (config) => {
    // 1. 动态获取真正的后端 URL
    if (!runtimeBackendUrl) {
      try {
        // 等待 config.json 加载完毕（利用 casdoor.js 里的现成逻辑）
        // 因为 fetch 有缓存机制，且这个 Promise 是单例，所以不会重复发网络请求
        const res = await fetch('/config.json')
        const configData = await res.json()
        runtimeBackendUrl = configData.backendApiUrl || 'http://localhost:8080'
      } catch (err) {
        console.error('加载 config.json 失败，使用默认后端地址', err)
        runtimeBackendUrl = 'http://localhost:8080'
      }
    }

    // 2. 动态拼接真正的绝对路径 URL！
    // 比如你代码里写的是 request.get('/api/user/me')
    // 这里就会把它变成 'http://192.168.0.101:8080/api/user/me'
    if (config.url && config.url.startsWith('/api')) {
      config.url = runtimeBackendUrl + config.url
    }

    // 3. 携带 Token
    const token = localStorage.getItem('token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器 (保持不变)
request.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token')
      router.push('/login')
    }
    return Promise.reject(error)
  }
)

export default request
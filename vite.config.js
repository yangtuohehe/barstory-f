// vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173
    // proxy 代理配置已经被彻底干掉！
    // 因为现在 Axios 发出的直接是 http://192.168.0.101:8080/api/... 这样的绝对路径
  }
})
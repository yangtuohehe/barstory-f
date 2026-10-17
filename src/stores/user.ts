// src/stores/user.ts
import { defineStore } from 'pinia'
import request from '../utils/request'

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: null as any,
    anonymousName: '' // 🌟 新增：存放在内存中的匿名昵称（一刷新就清空）
  }),
  actions: {
    async fetchUser() {
      // 🌟 拦截重复请求：如果有数据就不发网络请求了
      if (this.userInfo) return true

      try {
        const res = await request.get('/api/user/me')
        if (res.data.code === 200 && res.data.data) {
          this.userInfo = res.data.data
          return true
        }
        return false
      } catch (error) {
        return false
      }
    },
    
    // 🌟 新增：修改内存中的匿名昵称
    setAnonymousName(name: string) {
      this.anonymousName = name
    },

    clearUser() {
      this.userInfo = null
      this.anonymousName = '' // 退出时顺便清空内存
      localStorage.removeItem('token')
    }
  }
})
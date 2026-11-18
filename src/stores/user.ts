import { defineStore } from 'pinia'
import request from '../utils/request'

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: null as any,
    anonymousName: ''
  }),
  actions: {
    async fetchUser() {
      if (this.userInfo) return true

      try {
        const res = await request.get('/api/user/me')
        if (res.data.code === 200 && res.data.data) {
          this.userInfo = res.data.data
          // 🌟 登录/拉取用户信息成功后，立即自动恢复本地持久化的匿名昵称
          this.restoreAnonymousName()
          return true
        }
        return false
      } catch (error) {
        return false
      }
    },

    restoreAnonymousName() {
      const username = this.userInfo?.username
      if (!username) return
      const storedStr = localStorage.getItem(`anon_limit_${username}`)
      if (storedStr) {
        try {
          const storedData = JSON.parse(storedStr)
          if (storedData.name) {
            this.anonymousName = storedData.name
          }
        } catch (e) {}
      }
    },
    
    setAnonymousName(name: string) {
      this.anonymousName = name
    },

    clearUser() {
      this.userInfo = null
      this.anonymousName = ''
      localStorage.removeItem('token')
    }
  }
})
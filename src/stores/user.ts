// src/stores/user.ts
import { defineStore } from 'pinia'
import request from '../utils/request'

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: null as any,
    anonymousName: ''
  }),
  getters: {
    userRoles(state): string[] {
      if (!state.userInfo) return []
      if (Array.isArray(state.userInfo.roles)) {
        return state.userInfo.roles
      }
      if (typeof state.userInfo.role === 'string' && state.userInfo.role) {
        return state.userInfo.role.split(',').map((r: string) => r.trim())
      }
      return []
    },
    isTweetAuditor(): boolean {
      return this.userRoles.includes('TWEET_AUDITOR') || this.userRoles.includes('ADMIN')
    },
    isCommentAuditor(): boolean {
      return this.userRoles.includes('COMMENT_AUDITOR') || this.userRoles.includes('ADMIN')
    }
  },
  actions: {
    async fetchUser() {
      if (this.userInfo) return true

      try {
        const res = await request.get('/api/user/me')
        if (res.data.code === 200 && res.data.data) {
          this.userInfo = res.data.data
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
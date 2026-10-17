<!-- src/components/Header.vue -->
<template>
  <header class="header">
    <div class="header-left">
      <!-- 🌟 给 Logo 也加上回首页的点击事件，这是非常符合用户习惯的设计 -->
      <span class="logo-text" @click="goHome" style="cursor: pointer;">Logo</span>
    </div>

    <div class="header-center">
      <h1>BarStory</h1>
    </div>

    <div class="header-right">
      <div
        v-if="userStore.userInfo"
        class="user-profile"
        @click="toggleProfile"
        title="切换个人信息/首页"
      >
        <div class="avatar">
          {{ (userStore.userInfo.username || userStore.userInfo.preferred_username || 'U').charAt(0).toUpperCase() }}
        </div>
        <span class="username">
          {{ userStore.userInfo.username || userStore.userInfo.preferred_username || '用户' }}
        </span>
      </div>

      <div v-else class="unauth-status">
        <span>未登录</span>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '../stores/user'

const userStore = useUserStore()
const router = useRouter()
const route = useRoute()

// 🌟 新增逻辑：判断当前路由，实现来回切换
const toggleProfile = () => {
  if (route.path === '/profile') {
    router.push('/') // 如果已经在个人页，就回到首页
  } else {
    router.push('/profile') // 否则去个人页
  }
}

// 点击 Logo 回首页
const goHome = () => {
  if (route.path !== '/') {
    router.push('/')
  }
}
</script>

<style scoped>
/* 保持你原来的样式不变 */
.header {
  height: 60px;
  background-color: #ffffff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  position: sticky;
  top: 0;
  z-index: 100;
}
.header-left, .header-right { width: 200px; display: flex; align-items: center; }
.header-right { justify-content: flex-end; }
.logo-text { font-weight: bold; color: #409eff; font-size: 18px; }
.header-center h1 { margin: 0; font-size: 24px; color: #333; letter-spacing: 2px; }
.user-profile {
  display: flex; align-items: center; gap: 12px; cursor: pointer; padding: 4px 8px; border-radius: 20px; transition: background-color 0.2s ease;
}
.user-profile:hover { background-color: #f0f2f5; }
.avatar { width: 36px; height: 36px; background-color: #409eff; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; font-weight: bold; }
.username { font-weight: 500; color: #333; }
</style>
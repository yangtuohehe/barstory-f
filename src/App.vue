<!-- src/App.vue -->
<template>
  <div id="app">
    <!-- 全局导航栏（在 AR 全屏扫描页中隐藏） -->
    <header v-if="route.path !== '/ar'" class="app-header">
      <div class="logo" @click="router.push('/map')">
        BarStory
      </div>
      
      <div class="user-section">
        <template v-if="userStore.userInfo">
          <div class="user-info-btn" @click="togglePage">
            <img 
              :src="userStore.userInfo.avatar || 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'" 
              class="nav-avatar" 
              alt="avatar"
            />
            <span class="nav-nickname">
              {{ userStore.userInfo.displayName || userStore.userInfo.username }}
            </span>
          </div>
        </template>
      </div>
    </header>

    <!-- 路由出口 -->
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import { watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from './stores/user'

const router = useRouter()
const route = useRoute() 
const userStore = useUserStore()

const togglePage = () => {
  if (route.path === '/profile') {
    router.push('/map') 
  } else {
    router.push('/profile') 
  }
}

watch(
  () => route.path,
  async () => {
    if (localStorage.getItem('token') && !userStore.userInfo) {
      const success = await userStore.fetchUser()
      if (!success) {
        userStore.clearUser()
      }
    }
  },
  { immediate: true }
)
</script>

<style>
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background-color: #050a14; 
}
</style>

<style scoped>
#app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-header {
  height: 60px;
  background-color: #ffffff;
  box-shadow: 0 1px 4px rgba(0,21,41,0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 40px;
  position: relative; 
  z-index: 1000;
}

.logo {
  font-size: 22px;
  font-weight: bold;
  color: #409EFF;
  cursor: pointer;
}

.user-section {
  display: flex;
  align-items: center;
}

.user-info-btn {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 4px 12px;
  border-radius: 20px;
  background-color: #f4f4f5;
  transition: all 0.3s;
}

.user-info-btn:hover {
  background-color: #e9e9eb;
  transform: translateY(-1px);
}

.nav-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
  margin-right: 8px;
}

.nav-nickname {
  font-size: 14px;
  color: #606266;
}

.app-main {
  flex: 1;
  position: relative;
}
</style>
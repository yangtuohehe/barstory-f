<!-- src/App.vue -->
<template>
  <div id="app">
    <!-- 全局导航栏 -->
    <header class="app-header">
      <div class="logo" @click="router.push('/')">
        BarStory
      </div>
      
      <div class="user-section">
        <!-- 🌟 核心要求 1：登录了才显示，未登录什么都不显示（连按钮都没有） -->
        <template v-if="userStore.userInfo">
          <div class="user-info-btn" @click="togglePage">
            <img 
              :src="userStore.userInfo.avatar || 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'" 
              class="nav-avatar" 
              alt="avatar"
            />
            <!-- 🌟 核心要求 2：如果有昵称显示昵称，没有就显示账号，绝不显示“未设置”这种废话 -->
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

// 🌟 1. 右上角点击逻辑：在首页和个人页之间来回切换
const togglePage = () => {
  if (route.path === '/profile') {
    router.push('/map') 
  } else {
    router.push('/profile') 
  }
}

// 🌟 2. 终极杀手锏：抛弃 onMounted，直接监听路由！
// 只要你登录后跳回首页（哪怕 App.vue 没刷新），这里的 watch 也会瞬间捕捉到路径变化，立刻去内存/后端拿数据！
watch(
  () => route.path,
  async () => {
    // 如果本地有 token，但是 store 的内存里还是空的
    if (localStorage.getItem('token') && !userStore.userInfo) {
      const success = await userStore.fetchUser()
      // 如果后端说 token 假了/过期了，立刻把内存清空
      if (!success) {
        userStore.clearUser()
      }
    }
  },
  { immediate: true } // immediate: true 代表网页刚打开时也立刻执行一次
)
</script>

<style>
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background-color: #f5f7fa; 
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
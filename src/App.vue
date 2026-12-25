<!-- src/App.vue -->
<template>
  <div id="app">
    <header v-if="route.path !== '/ar'" class="app-header">
      <div class="logo" @click="router.push('/map')">
        BarStory
      </div>

      <div class="user-section">
        <template v-if="userStore.userInfo">
          <!-- 仅帖子审核员可见 -->
          <el-button
            v-if="userStore.isTweetAuditor"
            :type="route.path === '/audit/tweets' ? 'primary' : 'default'"
            size="small"
            round
            class="audit-nav-btn"
            @click="router.push('/audit/tweets')"
          >
            帖子审核
          </el-button>

          <!-- 仅评论审核员可见 -->
          <el-button
            v-if="userStore.isCommentAuditor"
            :type="route.path === '/audit/comments' ? 'primary' : 'default'"
            size="small"
            round
            class="audit-nav-btn"
            @click="router.push('/audit/comments')"
          >
            评论审核
          </el-button>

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

    <main class="app-main">
      <!-- 地图页常驻 DOM，切页时仅隐藏不拔出，解决手机端切回无法拖拽 -->
      <div
        v-if="hasVisitedMap && route.path !== '/login' && route.path !== '/callback'"
        class="map-persistent-layer"
        :class="{ 'map-hidden': route.path !== '/map' }"
      >
        <MapSquare />
      </div>

      <!-- 非地图页正常走路由渲染 -->
      <router-view v-if="route.path !== '/map'" />
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from './stores/user'
import MapSquare from './views/MapSquare.vue'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const hasVisitedMap = ref(false)

const togglePage = () => {
  if (route.path === '/profile') {
    router.push('/map')
  } else {
    router.push('/profile')
  }
}

watch(
  () => route.path,
  async (newPath) => {
    if (newPath === '/map') {
      hasVisitedMap.value = true
    } else if (newPath === '/login') {
      hasVisitedMap.value = false
    }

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
html,
body {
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
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 40px;
  position: relative;
  z-index: 1000;
  box-sizing: border-box;
}

.logo {
  font-size: 22px;
  font-weight: bold;
  color: #409EFF;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}

.user-section {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.audit-nav-btn {
  margin-left: 0 !important;
  flex-shrink: 0;
}

.user-info-btn {
  display: flex;
  align-items: center;
  cursor: pointer;
  padding: 4px 10px;
  border-radius: 20px;
  background-color: #f4f4f5;
  transition: all 0.3s;
  white-space: nowrap;
  flex-shrink: 0;
}

.nav-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
  margin-right: 6px;
  flex-shrink: 0;
}

.nav-nickname {
  font-size: 14px;
  color: #606266;
  white-space: nowrap;
  max-width: 90px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-main {
  flex: 1;
  position: relative;
}

.map-persistent-layer {
  position: fixed;
  top: 60px;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1;
}

.map-persistent-layer.map-hidden {
  visibility: hidden;
  pointer-events: none;
  z-index: -1;
}

@media (max-width: 768px) {
  .app-header {
    padding: 0 12px;
  }

  .logo {
    font-size: 17px;
  }

  .user-section {
    gap: 6px;
  }

  .audit-nav-btn {
    padding: 5px 8px !important;
    font-size: 12px !important;
  }

  .user-info-btn {
    padding: 3px 6px;
  }

  .nav-avatar {
    margin-right: 0;
  }

  /* 手机端顶栏空间紧，仅展示头像圆形按钮（如需保留文字可删掉下面这行，改为 max-width: 48px） */
  .nav-nickname {
    display: none;
  }
}
</style>
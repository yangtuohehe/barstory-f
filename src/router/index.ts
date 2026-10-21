// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Profile from '../views/Profile.vue'
import Callback from '../views/Callback.vue' // 确保引入了 Callback 组件
import MapSquare from '../views/MapSquare.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'Home', component: Home },
    { path: '/login', name: 'Login', component: Login },
    { path: '/profile', name: 'Profile', component: Profile },
    { path: '/callback', name: 'Callback', component: Callback }, // 添加回调路由
    { path: '/map', name: 'MapSquare', component: MapSquare }
  ]
})

// 🌟 新版无状态路由守卫
router.beforeEach((to, from, next) => {
  if (to.path === '/login' || to.path === '/callback') {
    return next()
  }

  // 直接在本地判断是否有 Token
  const token = localStorage.getItem('token')
  if (token) {
    next()
  } else {
    next('/login')
  }
})

export default router
// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/Login.vue'
import Profile from '../views/Profile.vue'
import Callback from '../views/Callback.vue'
import MapSquare from '../views/MapSquare.vue'
import ArScanner from '../views/ArScanner.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/map' },
    { path: '/login', name: 'Login', component: Login },
    { path: '/profile', name: 'Profile', component: Profile },
    { path: '/callback', name: 'Callback', component: Callback },
    { path: '/map', name: 'MapSquare', component: MapSquare },
    { path: '/ar', name: 'ArScanner', component: ArScanner }
  ]
})

// 🌟 严格路由守卫：未登录用户禁止访问地图与 AR 探索模式
router.beforeEach((to, _from, next) => {
  // 仅放行登录页与 Casdoor 授权回调页
  if (to.path === '/login' || to.path === '/callback') {
    return next()
  }

  const token = localStorage.getItem('token')
  if (token) {
    next()
  } else {
    next('/login')
  }
})

export default router
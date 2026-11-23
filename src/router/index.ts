// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'
import Login from '../views/Login.vue'
import Profile from '../views/Profile.vue'
import Callback from '../views/Callback.vue'
import MapSquare from '../views/MapSquare.vue'
import ArScanner from '../views/ArScanner.vue'
import TweetAudit from '../views/TweetAudit.vue'
import CommentAudit from '../views/CommentAudit.vue'
import { useUserStore } from '../stores/user'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/map' },
    { path: '/login', name: 'Login', component: Login },
    { path: '/profile', name: 'Profile', component: Profile },
    { path: '/callback', name: 'Callback', component: Callback },
    { path: '/map', name: 'MapSquare', component: MapSquare },
    { path: '/ar', name: 'ArScanner', component: ArScanner },
    {
      path: '/audit/tweets',
      name: 'TweetAudit',
      component: TweetAudit,
      meta: { requiredRole: 'TWEET_AUDITOR' }
    },
    {
      path: '/audit/comments',
      name: 'CommentAudit',
      component: CommentAudit,
      meta: { requiredRole: 'COMMENT_AUDITOR' }
    }
  ]
})

router.beforeEach(async (to, _from, next) => {
  if (to.path === '/login' || to.path === '/callback') {
    return next()
  }

  const token = localStorage.getItem('token')
  if (!token) {
    return next('/login')
  }

  const requiredRole = to.meta.requiredRole as string | undefined
  if (requiredRole) {
    const userStore = useUserStore()
    if (!userStore.userInfo) {
      const ok = await userStore.fetchUser()
      if (!ok) {
        userStore.clearUser()
        return next('/login')
      }
    }

    const allowed =
      (requiredRole === 'TWEET_AUDITOR' && userStore.isTweetAuditor) ||
      (requiredRole === 'COMMENT_AUDITOR' && userStore.isCommentAuditor)

    if (!allowed) {
      ElMessage.error('无权访问该审核页面')
      return next('/map')
    }
  }

  next()
})

export default router
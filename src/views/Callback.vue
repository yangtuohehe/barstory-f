<!-- src/views/Callback.vue -->
<template>
  <div style="text-align: center; padding: 50px;">
    登录验证中，请稍候...
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request'
import { useUserStore } from '../stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

onMounted(async () => {
  try {
    const urlParams = new URLSearchParams(window.location.search)
    const code = urlParams.get('code')
    const state = urlParams.get('state')

    if (!code) {
      ElMessage.error('回调地址缺少 code 参数')
      router.replace('/login')
      return
    }

    const res = await request.post('/api/public/login', { code, state })

    if (res.data.code === 200) {
      localStorage.setItem('token', res.data.data) 
      
      // 拿到 token 后，原地拉取一次用户信息，把内存填满
      await userStore.fetchUser()

      // 正常登录，回首页
      ElMessage.success('登录成功')
      router.replace('/map')
    } else {
      ElMessage.error('登录失败: ' + res.data.message)
      router.replace('/login')
    }
  } catch (err: any) {
    console.error(err)
    ElMessage.error('授权异常')
    router.replace('/login')
  }
})
</script>



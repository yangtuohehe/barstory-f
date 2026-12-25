src/views/Login.vue
<template>
  <div class="login-container">
    <div class="login-card">
      <h2>统一登录</h2>
      <button class="login-btn" @click="handleLogin">
        使用 Casdoor 登录
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { casdoorSdkReady } from '../casdoor'
import { ElMessage } from 'element-plus'

const handleLogin = async () => {
  try {
    const sdk = await casdoorSdkReady
    const signinUrl = sdk.getSigninUrl()
    window.location.href = `${signinUrl}&language=zh`
  } catch (err) {
    ElMessage.error('登录配置加载失败，请稍后重试')
  }
}
</script>

<style scoped>
/* 原有样式保持不变 */
.login-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f3f5f9; }
.login-card { background: white; padding: 40px 50px; border-radius: 16px; box-shadow: 0 8px 30px rgba(0,0,0,0.08); }
.login-btn { padding: 12px 20px; background: #2f80ed; color: white; border: none; border-radius: 8px; cursor: pointer; }
</style>
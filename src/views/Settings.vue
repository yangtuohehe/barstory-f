<template>
  <div class="settings-page">
    <div class="settings-card">
      <h2>账号管理</h2>

      <div class="info-box">
        <p>当前登录用户：{{ userStore.userInfo?.username || userStore.userInfo?.preferred_username || '未知用户' }}</p>
      </div>

      <button class="danger-btn" @click="deleteAccount">
        删除账号
      </button>

      <div v-if="message" class="message-box" :class="{ error: isError }">
        {{ message }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'

const userStore = useUserStore()
const router = useRouter()

const message = ref('')
const isError = ref(false)

onMounted(async () => {
  await userStore.fetchUser()
})

const deleteAccount = async () => {
  try {
    // 第 1 步：删本地数据库
    await axios.delete('http://localhost:8080/api/user/local', {
      withCredentials: true
    })

    // 第 2 步：删 Casdoor 远端账号
    await axios.delete('http://localhost:8080/api/user/casdoor', {
      withCredentials: true
    })

    message.value = '账号已删除'
    isError.value = false

    router.push('/login')
  } catch (error: any) {
    const msg = error?.response?.data?.message || '删除失败'
    message.value = msg
    isError.value = true
  }
}
</script>

<style scoped>
.settings-page {
  display: flex;
  justify-content: center;
  padding: 40px 20px;
}

.settings-card {
  width: min(700px, 100%);
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 8px 20px rgba(0,0,0,0.08);
  padding: 28px;
}

h2 {
  margin-top: 0;
  margin-bottom: 20px;
  color: #1f2937;
}

.info-box {
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 16px;
  margin-bottom: 24px;
}

.danger-btn {
  border: none;
  background: #dc2626;
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
}

.danger-btn:hover {
  opacity: 0.92;
}

.message-box {
  margin-top: 20px;
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
  border-radius: 10px;
  padding: 12px 14px;
}

.message-box.error {
  background: #fef2f2;
  color: #991b1b;
  border-color: #fecaca;
}
</style>
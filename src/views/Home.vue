<!-- src/views/Home.vue -->
<template>
  <div class="home-container">
    <div class="welcome-box">
      <h1>👋 欢迎来到 BarStory 系统</h1>
      <p>您的身份已核验通过，服务系统运行正常。</p>
      
      <div class="guide">
        <el-button type="primary" size="large" @click="goToProfile">
          前往个人中心配置信息
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const goToProfile = () => {
  router.push('/profile')
}
</script>

<style scoped>
.home-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 80vh;
  background-color: #f7f9fc;
}
.welcome-box {
  text-align: center;
  background: white;
  padding: 60px 80px;
  border-radius: 20px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.05);
}
.welcome-box h1 {
  color: #2c3e50;
  margin-bottom: 15px;
}
.welcome-box p {
  color: #7f8c8d;
  font-size: 16px;
  margin-bottom: 40px;
}
</style>
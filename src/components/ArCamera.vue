<!-- src/components/ArCamera.vue -->
<template>
  <div class="ar-camera-container">
    <video ref="videoElement" autoplay playsinline class="camera-video"></video>
    
    <!-- 无摄像头时的优雅降级背景 -->
    <div v-if="cameraError" class="fallback-bg">
      <!-- 🌟 将网格绑定陀螺仪数据，实现 3D 全景视差移动 -->
      <div 
        class="grid-overlay" 
        :style="{
          backgroundPositionX: `${-alpha * 15}px`,
          transform: `perspective(500px) rotateX(${Math.min(80, Math.max(0, beta - 10))}deg)`
        }"
      ></div>
      <div class="fallback-text">AR 视窗已激活<br>未检测到摄像头，启用模拟网格</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const videoElement = ref<HTMLVideoElement | null>(null)
const cameraError = ref(false)
let mediaStream: MediaStream | null = null

// 🌟 新增：独立监听陀螺仪驱动背景网格
const alpha = ref(0)
const beta = ref(90)

const handleOrientation = (e: DeviceOrientationEvent) => {
  alpha.value = (e as any).webkitCompassHeading || e.alpha || 0
  beta.value = e.beta || 90
}

const initCamera = async () => {
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' }
    })
    if (videoElement.value) {
      videoElement.value.srcObject = mediaStream
    }
  } catch (error) {
    cameraError.value = true
  }
}

const stopCamera = () => {
  if (mediaStream) mediaStream.getTracks().forEach(track => track.stop())
}

onMounted(() => {
  initCamera()
  window.addEventListener('deviceorientation', handleOrientation, true)
})

onUnmounted(() => {
  stopCamera()
  window.removeEventListener('deviceorientation', handleOrientation, true)
})
</script>

<style scoped>
.ar-camera-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: #050a14;
  overflow: hidden;
  z-index: 1;
}

.camera-video {
  width: 100%;
  height: 100%;
  object-fit: cover; 
}

.fallback-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at center, #1a1a2e 0%, #050a14 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.grid-overlay {
  position: absolute;
  width: 200%; /* 加宽防止左右转头时穿帮 */
  left: -50%;
  height: 100%;
  background-image: 
    linear-gradient(rgba(178, 44, 255, 0.3) 1px, transparent 1px),
    linear-gradient(90deg, rgba(178, 44, 255, 0.3) 1px, transparent 1px);
  background-size: 50px 50px;
  transform-origin: bottom;
  /* 平滑过渡，模拟镜头阻尼 */
  transition: transform 0.1s linear, background-position-x 0.1s linear; 
}

.fallback-text {
  color: rgba(178, 44, 255, 0.8);
  font-size: 14px;
  text-align: center;
  text-shadow: 0 0 10px rgba(178, 44, 255, 0.5);
  z-index: 2;
  letter-spacing: 2px;
}
</style>
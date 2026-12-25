<!-- src/components/ArCamera.vue -->
<template>
  <div class="ar-camera-container">
    <video
      ref="videoElement"
      autoplay
      playsinline
      webkit-playsinline="true"
      muted
      class="camera-video"
    ></video>

    <!-- 未拿到画面或被浏览器拦截时，提供手动点击触发权限弹窗 -->
    <div v-if="cameraError || !isStreaming" class="fallback-bg">
      <div
        class="grid-overlay"
        :style="{
          backgroundPositionX: `${-alpha * 15}px`,
          transform: `perspective(500px) rotateX(${Math.min(80, Math.max(0, beta - 10))}deg)`
        }"
      ></div>
      <div class="fallback-panel">
        <div class="fallback-text">
          {{ statusMessage }}
        </div>
        <button class="retry-camera-btn" @click="initCamera">
          点击开启摄像头
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const videoElement = ref<HTMLVideoElement | null>(null)
const cameraError = ref(false)
const isStreaming = ref(false)
const statusMessage = ref('正在请求摄像头权限...')
let mediaStream: MediaStream | null = null

const alpha = ref(0)
const beta = ref(90)

const handleOrientation = (e: DeviceOrientationEvent) => {
  alpha.value = (e as any).webkitCompassHeading || e.alpha || 0
  beta.value = e.beta || 90
}

const stopCamera = () => {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => track.stop())
    mediaStream = null
  }
  isStreaming.value = false
}

const initCamera = async () => {
  stopCamera()
  cameraError.value = false
  statusMessage.value = '正在请求摄像头权限...'

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    cameraError.value = true
    statusMessage.value = '当前浏览器不支持摄像头 API（请确认使用 HTTPS 且非受限内置浏览器）'
    return
  }

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    })

    if (videoElement.value) {
      videoElement.value.srcObject = mediaStream
      await videoElement.value.play()
      isStreaming.value = true
    }
  } catch (error: any) {
    cameraError.value = true
    const name = error?.name || 'UnknownError'
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      statusMessage.value = '摄像头权限被拒绝，请在浏览器地址栏或手机系统设置中允许相机权限'
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      statusMessage.value = '未检测到可用摄像头设备，已启用模拟网格'
    } else {
      statusMessage.value = `摄像头开启失败 (${name}): ${error?.message || '未知错误'}`
    }
  }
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
  z-index: 2;
}

.grid-overlay {
  position: absolute;
  width: 200%;
  left: -50%;
  height: 100%;
  background-image:
    linear-gradient(rgba(178, 44, 255, 0.3) 1px, transparent 1px),
    linear-gradient(90deg, rgba(178, 44, 255, 0.3) 1px, transparent 1px);
  background-size: 50px 50px;
  transform-origin: bottom;
  transition: transform 0.1s linear, background-position-x 0.1s linear;
  pointer-events: none;
}

.fallback-panel {
  position: relative;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 0 24px;
}

.fallback-text {
  color: rgba(215, 160, 255, 0.95);
  font-size: 14px;
  line-height: 1.6;
  text-align: center;
  text-shadow: 0 0 10px rgba(178, 44, 255, 0.5);
  letter-spacing: 1px;
}

.retry-camera-btn {
  padding: 10px 22px;
  background: rgba(178, 44, 255, 0.35);
  border: 1px solid #b22cff;
  border-radius: 20px;
  color: #fff;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 0 14px rgba(178, 44, 255, 0.6);
}
</style>
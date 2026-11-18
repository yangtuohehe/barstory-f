<!-- src/views/ArScanner.vue -->
<template>
  <div v-if="poiStore.isLocating" class="locating-mask">
    <div class="radar-spinner"></div>
    <p>正在获取高精度卫星信号，请稍候...</p>
    <p class="sub-text">(最多等待 10 秒)</p>
  </div>

  <div v-else class="ar-scanner-page">
    <div class="ar-header">
      <div class="header-content">
        <el-button icon="ArrowLeft" circle @click="exitAr" class="exit-btn" title="返回地图"></el-button>
        <div class="slider-wrapper">
          <span class="range-label">探测范围: {{ currentRange }} km</span>
          <el-slider v-model="currentRange" :min="1" :max="5" :step="0.5" :show-tooltip="false" />
        </div>
      </div>
    </div>
    
    <ArCamera />
    
    <ArBeacons 
      :poi-list="poiStore.poiList" 
      :user-location="poiStore.userLocation" 
      :range="currentRange" 
      @discover="handleBeaconDiscover" 
    />
    
    <div class="hud-footer">
      <div class="hud-status">
        GPS: 真实定位已锁定<br>
        坐标: {{ poiStore.userLocation.lng.toFixed(5) }}, {{ poiStore.userLocation.lat.toFixed(5) }}<br>
        本次探查新捕获: <span class="highlight-num">{{ poiStore.newlyDiscoveredIds.length }}</span> 处未解锁酒吧
      </div>
      <div class="hud-actions">
        <el-button round size="small" class="back-map-btn" @click="exitAr">
          返回酒吧地图 ({{ poiStore.newlyDiscoveredIds.length }})
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import ArCamera from '../components/ArCamera.vue'
import ArBeacons from '../components/ArBeacons.vue'
import { ElMessage } from 'element-plus'
import { usePoiStore } from '../stores/poi'

const router = useRouter()
const poiStore = usePoiStore()
const currentRange = ref(3)

const handleBeaconDiscover = async (ids: number[]) => {
  const added = await poiStore.discoverPois(ids)
  if (added.length > 0) {
    ElMessage.success(`📡 雷达锁定并记录 ${added.length} 处未知酒吧坐标！`)
  }
}

const exitAr = () => {
  router.push('/map')
}

onMounted(async () => {
  await poiStore.fetchPoiList()
  // 确保全局追踪引擎启动
  await poiStore.startTracking()
})
</script>

<style scoped>
.locating-mask {
  position: absolute; top: 0; left: 0; right: 0; bottom: 0;
  background-color: rgba(5, 10, 20, 0.95); z-index: 2000;
  display: flex; flex-direction: column; justify-content: center; align-items: center; color: #00ffcc;
}
.locating-mask p { margin-top: 20px; font-size: 16px; font-weight: bold; letter-spacing: 1px;}
.locating-mask .sub-text { margin-top: 8px; font-size: 12px; color: #606266;}
.radar-spinner {
  width: 50px; height: 50px; border: 3px solid rgba(0, 255, 204, 0.3);
  border-top-color: #00ffcc; border-radius: 50%; animation: spin 1s linear infinite;
}
@keyframes spin { 100% { transform: rotate(360deg); } }

.ar-scanner-page { position: relative; width: 100vw; height: 100vh; background: #000; overflow: hidden; }
.ar-header { position: absolute; top: 0; left: 0; width: 100%; padding: 20px; box-sizing: border-box; background: linear-gradient(to bottom, rgba(0,0,0,0.8), transparent); z-index: 20; }
.header-content { display: flex; align-items: center; gap: 20px; }
.exit-btn { background: rgba(255, 255, 255, 0.2); border: none; color: white; backdrop-filter: blur(10px); }
.slider-wrapper { flex: 1; background: rgba(0, 0, 0, 0.5); padding: 10px 20px; border-radius: 20px; border: 1px solid rgba(178, 44, 255, 0.3); backdrop-filter: blur(5px); }
.range-label { color: #fff; font-size: 13px; font-weight: bold; text-shadow: 0 0 5px #b22cff; }
:deep(.el-slider__bar) { background-color: #b22cff; }
:deep(.el-slider__button) { border-color: #b22cff; }
.hud-footer { position: absolute; bottom: 24px; left: 20px; right: 20px; z-index: 20; display: flex; justify-content: space-between; align-items: flex-end; }
.hud-status { color: #00ffcc; font-family: monospace; font-size: 13px; text-shadow: 0 0 5px #00ffcc; line-height: 1.6; pointer-events: none; }
.highlight-num { color: #fff; font-weight: bold; font-size: 15px; background: rgba(178, 44, 255, 0.5); padding: 1px 6px; border-radius: 6px; }
.back-map-btn { background: rgba(178, 44, 255, 0.35); color: #fff; border: 1px solid #b22cff; backdrop-filter: blur(6px); box-shadow: 0 0 12px rgba(178, 44, 255, 0.5); }
</style>
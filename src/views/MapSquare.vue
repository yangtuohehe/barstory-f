<!-- src/views/MapSquare.vue -->
<template>
  <div class="map-container">


    <div class="map-top-left-controls">
      <button class="explore-btn" @click="goToArExplore">
        <span class="radar-icon">📡</span>
        <span class="btn-text">酒吧探索</span>
        <span v-if="undiscoveredCount > 0" class="undiscovered-badge">
          {{ undiscoveredCount }} 未知
        </span>
      </button>
    </div>

    <transition name="el-zoom-in-top">
      <div v-if="animatingCount > 0" class="sync-banner">
        ✨ 正在同步雷达数据：为您点亮 {{ animatingCount }} 处新酒吧区域...
      </div>
    </transition>

    <AmapBoard :poi-list="poiStore.poiList" :newly-discovered-ids="poiStore.newlyDiscoveredIds"
      :newly-unlocked-ids="poiStore.newlyUnlockedIds" :center-location="poiStore.userLocation"
      @poi-click="handlePoiClick" @animation-complete="onAnimationComplete" />

    <PoiDrawer v-model:visible="showDrawer" :poi="selectedPoi" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import AmapBoard from '../components/AmapBoard.vue'
import PoiDrawer from '../components/PoiDrawer.vue'
import { usePoiStore, type PoiItem } from '../stores/poi'
import { useUserStore } from '../stores/user'

const router = useRouter()
const route = useRoute()
const poiStore = usePoiStore()
const userStore = useUserStore()

const showDrawer = ref(false)
const selectedPoi = ref<PoiItem | null>(null)
const animatingCount = ref(0)

defineOptions({
  name: 'MapSquare'
})

const undiscoveredCount = computed(() => {
  return poiStore.poiList.filter(p => !p.isUnlocked && !p.isDiscovered).length
})

// 💥 修复横幅不弹出的问题：实时监听 store 数组长度，只要有变化立刻弹出横幅！
watch(
  () => poiStore.newlyDiscoveredIds.length + poiStore.newlyUnlockedIds.length,
  (newVal) => {
    if (newVal > 0) animatingCount.value = newVal
  },
  { immediate: true }
)

const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible' && route.path === '/map') {
    poiStore.fetchPoiList(true)
  }
}

// 从审核页/个人页切回地图页时，静默刷新一次最新未读状态
watch(
  () => route.path,
  (newPath, oldPath) => {
    if (newPath === '/map' && oldPath && oldPath !== '/map') {
      poiStore.fetchPoiList(true)
    }
  }
)

onMounted(async () => {
  if (!userStore.userInfo) {
    await userStore.fetchUser()
  }
  await poiStore.fetchPoiList()
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})

const goToArExplore = () => {
  router.push('/ar')
}

const handlePoiClick = (poi: PoiItem) => {
  if (!poi.isUnlocked) {
    ElMessage.warning(`🔒 【${poi.name}】处于未解锁状态，请前往现场打卡解锁树洞！`)
    return
  }
  poiStore.markPoiAsRead(poi.id)
  selectedPoi.value = poi
  showDrawer.value = true
}

const onAnimationComplete = () => {
  animatingCount.value = 0 // 隐藏横幅
  poiStore.clearNewlyDiscovered()
  poiStore.clearNewlyUnlocked()
}
</script>

<style scoped>
.map-container {
  height: calc(100vh - 60px);
  width: 100%;
  position: relative;
  overflow: hidden;
}

.map-top-left-controls {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 12px;
}

.explore-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: rgba(15, 12, 29, 0.85);
  border: 1px solid #b22cff;
  border-radius: 24px;
  color: #ffffff;
  font-size: 15px;
  font-weight: bold;
  cursor: pointer;
  backdrop-filter: blur(8px);
  box-shadow: 0 0 15px rgba(178, 44, 255, 0.45), inset 0 0 8px rgba(178, 44, 255, 0.25);
  transition: all 0.25s ease;
}

.explore-btn:hover {
  transform: translateY(-2px) scale(1.03);
  background: rgba(178, 44, 255, 0.25);
  box-shadow: 0 0 25px rgba(178, 44, 255, 0.8);
}

.radar-icon {
  font-size: 18px;
  animation: pulseRadar 2s infinite ease-in-out;
}

.undiscovered-badge {
  background: rgba(255, 255, 255, 0.15);
  color: #d18aff;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  border: 1px solid rgba(209, 138, 255, 0.4);
}

.sync-banner {
  position: absolute;
  top: 22px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  background: rgba(20, 24, 34, 0.9);
  border: 1px solid #a0aab9;
  color: #e2e8f0;
  padding: 8px 22px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: bold;
  letter-spacing: 1px;
  box-shadow: 0 0 20px rgba(160, 170, 185, 0.5);
  backdrop-filter: blur(8px);
}

@keyframes pulseRadar {

  0%,
  100% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.2);
  }
}
</style>
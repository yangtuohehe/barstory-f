<!-- src/components/AmapBoard.vue -->
<template>
  <div class="debug-widget" v-if="poiStore.debugInfo.status !== 'outside'">
    <h4>🛠 Redis 驻留监控</h4>
    <p v-if="poiStore.debugInfo.status === 'staying'">📍 目标: [{{ poiStore.debugInfo.barName }}]</p>
    <p v-if="poiStore.debugInfo.status === 'staying'">⏳ 停留: {{ poiStore.debugInfo.stayTime }} / {{
      poiStore.debugInfo.targetTime }} 秒</p>
    <p v-if="poiStore.debugInfo.status === 'unlocked'" class="success-text">✅ {{ poiStore.debugInfo.barName }} 验证解锁！</p>
  </div>

  <div v-if="poiStore.isLocating" class="locating-mask">
    <div class="radar-spinner"></div>
    <p>正在获取高精度卫星信号，请稍候...</p>
    <p class="sub-text">(最多等待 10 秒)</p>
  </div>
  <div class="back-location-btn" @click="backToLocation">
    回到定位
  </div>

  <div id="amap-container" class="amap-box"></div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import AMapLoader from '@amap/amap-jsapi-loader'
import * as turf from '@turf/turf'
import type { PoiItem } from '../stores/poi'
import { usePoiStore } from '../stores/poi'

const props = defineProps<{
  poiList: PoiItem[]
  newlyDiscoveredIds: number[]
  newlyUnlockedIds: number[]
  centerLocation: { lng: number, lat: number }
}>()

const emit = defineEmits<{
  (e: 'poi-click', poi: PoiItem): void
  (e: 'animation-complete'): void
}>()

const poiStore = usePoiStore()

let AMap: any = null
let Loca: any = null
let mapInstance: any = null
let locaInstance: any = null
let polygonLayer: any = null
let markers: any[] = []
let buildings: any = null
let userMarker: any = null

let cachedHexGrid: any = null
let cachedPoiRadii: any[] = []
let animFrameId: number | null = null

onMounted(async () => {
  const container = document.getElementById('amap-container')
  if (container) container.innerHTML = ''

  await poiStore.startTracking()
  initMap()
})

onUnmounted(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId)
  try {
    if (markers.length > 0) { mapInstance?.remove(markers); markers = [] }
    if (userMarker && mapInstance) { mapInstance.remove(userMarker); userMarker = null }
    if (polygonLayer) {
      if (polygonLayer.getSource()) polygonLayer.getSource().destroy()
      polygonLayer.destroy(); polygonLayer = null
    }
    if (locaInstance) { locaInstance.destroy(); locaInstance = null }
    if (buildings && mapInstance) { mapInstance.remove(buildings); buildings = null }
    if (mapInstance) { mapInstance.destroy(); mapInstance = null }
  } catch (e) { }
})

const initMap = async () => {
  try {
    ; (window as any)._AMapSecurityConfig = { securityJsCode: '61232fe2a3cbc3d09eae4f898c836676' }
    AMap = await AMapLoader.load({ key: '96e150b4849e6187b936896458f754b3', version: '2.0', Loca: { version: '2.0.0' } })
    Loca = (window as any).Loca

    mapInstance = new AMap.Map('amap-container', {
      center: [poiStore.userLocation.lng, poiStore.userLocation.lat],
      zoom: 16.5, // 默认拉近，直接看到房屋
      viewMode: '3D',
      pitch: 65,
      showBuildingBlock: false,
      // 🌟 核心修复 1：去掉 'building'，只保留背景和道路，解决冲突！
      features: ['bg', 'road'],
      mapStyle: 'amap://styles/dark',
    })

    buildings = new (AMap as any).Buildings({
      zooms: [13, 20],
      zIndex: 15,
      heightFactor: 3.0
    })
    mapInstance.add(buildings)
    locaInstance = new Loca.Container({ map: mapInstance })

    mapInstance.on('complete', () => {
      if (props.poiList.length > 0) {
        buildBaseGeometry()
        triggerRenderFlow()
      }
      renderUserMarker(poiStore.userLocation.lng, poiStore.userLocation.lat)
    })
  } catch (e) {
    ElMessage.error('高德地图加载失败，请检查网络')
  }
}

watch(() => poiStore.isLocating, (isLocating, oldIsLocating) => {
  if (oldIsLocating === true && isLocating === false && mapInstance) {
    mapInstance.panTo([poiStore.userLocation.lng, poiStore.userLocation.lat])
  }
})

watch(() => poiStore.userLocation, (newLoc) => {
  if (!poiStore.isLocating) {
    renderUserMarker(newLoc.lng, newLoc.lat)
  }
}, { deep: true })

const renderUserMarker = (lng: number, lat: number) => {
  if (!mapInstance || !AMap) return
  if (!userMarker) {
    const markerDiv = document.createElement('div')
    markerDiv.className = 'user-gps-dot'
    userMarker = new AMap.Marker({ position: [lng, lat], content: markerDiv, offset: new AMap.Pixel(-8, -8), zIndex: 999 })
    mapInstance.add(userMarker)
  } else {
    userMarker.setPosition([lng, lat])
  }
}

watch(
  () => [props.poiList, props.newlyDiscoveredIds, props.newlyUnlockedIds],
  () => {
    if (locaInstance && mapInstance && props.poiList.length > 0) {
      if (!cachedHexGrid || cachedPoiRadii.length !== props.poiList.length) {
        buildBaseGeometry()
      }
      triggerRenderFlow()
    }
  },
  { deep: true }
)

const buildBaseGeometry = () => {
  if (!locaInstance || !Loca) return
  const poiFeatures = props.poiList.map(poi => turf.point([poi.longitude, poi.latitude]))
  const pointsCollection = turf.featureCollection(poiFeatures)
  const initialBbox = turf.bbox(pointsCollection)
  const pad = 0.035
  const expandedBbox: [number, number, number, number] = [
    initialBbox[0] - pad, initialBbox[1] - pad,
    initialBbox[2] + pad, initialBbox[3] + pad
  ]
  cachedPoiRadii = props.poiList.map((poi) => {
    const currentPt = turf.point([poi.longitude, poi.latitude])
    let minDistance = Infinity
    props.poiList.forEach(otherPoi => {
      if (poi.id === otherPoi.id) return
      const otherPt = turf.point([otherPoi.longitude, otherPoi.latitude])
      const dist = turf.distance(currentPt, otherPt, { units: 'kilometers' })
      if (dist < minDistance) minDistance = dist
    })
    const influenceRadius = minDistance === Infinity ? 1.2 : Math.max(0.45, minDistance / 2)
    return { pt: currentPt, radius: influenceRadius, originalData: poi }
  })
  const cellSide = 0.12
  cachedHexGrid = turf.hexGrid(expandedBbox, cellSide, { units: 'kilometers' })
  cachedHexGrid.features.forEach((hex: any) => {
    const centroid = turf.centroid(hex)
    let nearestIdx = -1
    let minD = Infinity
    cachedPoiRadii.forEach((pr, idx) => {
      const distToBar = turf.distance(centroid, pr.pt, { units: 'kilometers' })
      if (distToBar < minD) { minD = distToBar; nearestIdx = idx }
    })
    hex.properties = { nearestIdx, minD, fillColor: 'rgba(0, 0, 0, 0)' }
  })

  if (!polygonLayer) {
    polygonLayer = new Loca.PolygonLayer({ zIndex: 10, opacity: 1, hasSide: false, cullface: 'none', blend: 'normal' })
    const source = new Loca.GeoJSONSource({ data: cachedHexGrid })
    polygonLayer.setSource(source)
    locaInstance.add(polygonLayer)
  } else {
    const source = new Loca.GeoJSONSource({ data: cachedHexGrid })
    polygonLayer.setSource(source)
  }
}

const renderMarkers = () => {
  if (!mapInstance || !AMap) return
  if (markers.length > 0) { mapInstance.remove(markers); markers = [] }

  const visiblePois = props.poiList.filter(poi => poi.isUnlocked || poi.isDiscovered)
  visiblePois.forEach(poi => {
    const isNew = props.newlyDiscoveredIds.includes(poi.id) || props.newlyUnlockedIds.includes(poi.id)
    const markerDiv = document.createElement('div')
    const stateClass = poi.isUnlocked ? 'unlocked-marker' : 'locked-marker'
    const animClass = isNew ? 'newly-born' : ''

    markerDiv.className = `custom-marker ${stateClass} ${animClass}`
    markerDiv.innerHTML = poi.isUnlocked ? `<span class="cup-icon">🍸</span>` : `<span class="cup-icon">🍸</span><span class="lock-tag">🔒</span>`

    const marker = new AMap.Marker({
      position: new AMap.LngLat(poi.longitude, poi.latitude),
      content: markerDiv,
      title: poi.name,
      offset: new AMap.Pixel(-16, -28),
      zIndex: poi.isUnlocked ? 110 : 100
    })
    marker.on('click', () => {
      mapInstance.panTo([poi.longitude, poi.latitude])
      emit('poi-click', poi)
    })
    markers.push(marker)
  })
  mapInstance.add(markers)
}

const triggerRenderFlow = () => {
  if (animFrameId) {
    cancelAnimationFrame(animFrameId)
    animFrameId = null
  }

  renderMarkers()

  const hasAnimation = props.newlyDiscoveredIds.length > 0 || props.newlyUnlockedIds.length > 0

  if (hasAnimation) {
    const duration = 1800
    const startTime = performance.now()

    const step = (now: number) => {
      const elapsed = now - startTime
      const rawProgress = Math.min(1, elapsed / duration)
      const easeProgress = 1 - Math.pow(1 - rawProgress, 3)

      updateHexagonColors(easeProgress)

      if (rawProgress < 1) {
        animFrameId = requestAnimationFrame(step)
      } else {
        animFrameId = null
        emit('animation-complete')
      }
    }
    animFrameId = requestAnimationFrame(step)
  } else {
    updateHexagonColors(1)
  }
}

const updateHexagonColors = (animProgress: number) => {
  if (!cachedHexGrid || !polygonLayer) return

  cachedHexGrid.features.forEach((hex: any) => {
    const { nearestIdx, minD } = hex.properties
    let fillColor = 'rgba(0, 0, 0, 0)'

    if (nearestIdx !== -1) {
      const pr = cachedPoiRadii[nearestIdx]
      const currentPoi = props.poiList.find(p => p.id === pr.originalData.id) || pr.originalData

      if (minD <= pr.radius
      
      ) {
        const ratio = minD / pr.radius

        const isNewlyUnlocked = props.newlyUnlockedIds.includes(currentPoi.id)
        const isNewlyDiscovered = props.newlyDiscoveredIds.includes(currentPoi.id)

        const currentWaveRadius = (isNewlyUnlocked || isNewlyDiscovered) ? animProgress : 1

        if (ratio <= currentWaveRadius) {
          if (currentPoi.isUnlocked) {
            let a = 0.8 - (0.2 * ratio)
            if (isNewlyUnlocked && animProgress < 1 && Math.abs(ratio - currentWaveRadius) < 0.15) a = 0.95
            fillColor = `rgba(${Math.round(178 * (1 - ratio))}, ${Math.round(44 * (1 - ratio))}, ${Math.round(255 * (1 - ratio))}, ${a})`
          } else if (currentPoi.isDiscovered) {
            let a = 0.76 - (0.16 * ratio)
            if (isNewlyDiscovered && animProgress < 1 && Math.abs(ratio - currentWaveRadius) < 0.15) a = 0.85
            fillColor = `rgba(${Math.round(160 * (1 - ratio))}, ${Math.round(172 * (1 - ratio))}, ${Math.round(190 * (1 - ratio))}, ${a})`
          }
        }
      }
    }
    hex.properties.fillColor = fillColor
  })

  polygonLayer.setStyle({ height: 0, topColor: (_index: number, feature: any) => feature.properties.fillColor })
}

// 🌟 点击回到用户当前真实位置
const backToLocation = () => {
  if (mapInstance && poiStore.userLocation) {
    // 强制恢复默认的 16.5 缩放，并精准跳回用户坐标
    mapInstance.setZoomAndCenter(16.5, [poiStore.userLocation.lng, poiStore.userLocation.lat], false)
  } else {
    ElMessage.warning('尚未获取到有效定位')
  }
}

</script>

<style scoped>
.amap-box {
  width: 100%;
  height: 100%;
  background-color: #050a14;
}

.locating-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(5, 10, 20, 0.95);
  z-index: 2000;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #00ffcc;
}

.locating-mask p {
  margin-top: 20px;
  font-size: 16px;
  font-weight: bold;
  letter-spacing: 1px;
}

.locating-mask .sub-text {
  margin-top: 8px;
  font-size: 12px;
  color: #606266;
}

.radar-spinner {
  width: 50px;
  height: 50px;
  border: 3px solid rgba(0, 255, 204, 0.3);
  border-top-color: #00ffcc;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  100% {
    transform: rotate(360deg);
  }
}

/* 🌟 用户定位点 CSS 修复 */
:deep(.user-gps-dot) {
  width: 14px;
  height: 14px;
  background-color: #00ffcc;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(0, 255, 204, 0.8);
  position: relative;
  /* 💥 核心修复：防止输入符出现并且穿透点击事件，绝不遮挡底部地图和Marker */
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  caret-color: transparent;
  outline: none;
}

:deep(.user-gps-dot::after) {
  content: '';
  position: absolute;
  top: -8px;
  left: -8px;
  right: -8px;
  bottom: -8px;
  border-radius: 50%;
  background-color: rgba(0, 255, 204, 0.3);
  animation: gpsPulse 1.5s ease-out infinite;
  /* 伪元素也要穿透 */
  pointer-events: none;
}

@keyframes gpsPulse {
  0% {
    transform: scale(0.5);
    opacity: 1;
  }

  100% {
    transform: scale(2.5);
    opacity: 0;
  }
}

.debug-widget {
  position: absolute;
  top: 70px;
  right: 20px;
  background: rgba(15, 20, 30, 0.85);
  color: #a0aab9;
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid rgba(0, 255, 204, 0.3);
  z-index: 1000;
  font-family: monospace;
  pointer-events: none;
  backdrop-filter: blur(5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.debug-widget h4 {
  margin: 0 0 8px 0;
  color: #00ffcc;
  font-size: 14px;
}

.debug-widget p {
  margin: 4px 0;
  font-size: 12px;
}

.success-text {
  color: #b22cff !important;
  font-weight: bold;
  text-shadow: 0 0 5px #b22cff;
}

:deep(.custom-marker) {
  position: relative;
  font-size: 28px;
  cursor: pointer;
  transition: transform 0.25s ease;
  user-select: none;
  -webkit-user-select: none;
  caret-color: transparent;
  outline: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

:deep(.custom-marker:hover) {
  transform: scale(1.25);
}

:deep(.unlocked-marker .cup-icon) {
  text-shadow: 0 0 12px rgba(178, 44, 255, 0.95), 0 0 24px rgba(178, 44, 255, 0.6);
}

:deep(.locked-marker .cup-icon) {
  filter: grayscale(100%) brightness(0.85) contrast(1.2);
  text-shadow: 0 0 10px rgba(180, 195, 215, 0.85);
  opacity: 0.9;
}

:deep(.locked-marker .lock-tag) {
  position: absolute;
  bottom: -2px;
  right: -6px;
  font-size: 13px;
  filter: grayscale(100%) brightness(1.2);
}

:deep(.newly-born) {
  animation: markerSpawn 1.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

:deep(.newly-born::after) {
  content: '';
  position: absolute;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2px solid rgba(200, 215, 235, 0.9);
  box-shadow: 0 0 15px rgba(200, 215, 235, 0.8);
  animation: radarRing 1.6s ease-out infinite;
  pointer-events: none;
}

@keyframes markerSpawn {
  0% {
    opacity: 0;
    transform: translateY(-50px) scale(0.2);
    filter: brightness(3);
  }

  60% {
    opacity: 1;
    transform: translateY(5px) scale(1.35);
    filter: brightness(1.8);
  }

  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: brightness(1);
  }
}

@keyframes radarRing {
  0% {
    transform: scale(0.5);
    opacity: 1;
  }

  100% {
    transform: scale(2.8);
    opacity: 0;
  }
}

/* 🌟 回到所在位置按钮样式 */
.back-location-btn {
  position: absolute;
  bottom: 40px;
  right: 20px;
  padding: 8px 16px; /* 用 padding 撑开成方框 */
  background: rgba(15, 20, 30, 0.85);
  border: 1px solid rgba(0, 255, 204, 0.4);
  border-radius: 8px; /* 圆润边角 */
  color: #ffffff; /* 白色文字 */
  font-size: 13px; /* 舒适的字号 */
  font-weight: bold;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 9999; 
  pointer-events: auto; 
  box-shadow: 0 0 10px rgba(0, 255, 204, 0.15);
  transition: all 0.3s ease;
  backdrop-filter: blur(5px);
  user-select: none;
}

.back-location-btn:hover {
  background: rgba(0, 255, 204, 0.25);
  box-shadow: 0 0 15px rgba(0, 255, 204, 0.6);
  transform: translateY(-2px); /* 悬浮时轻微上浮，手感更好 */
}

.back-location-btn:active {
  transform: translateY(1px);
}
</style>
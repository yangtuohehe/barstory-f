<!-- src/components/ArBeacons.vue -->
<template>
  <div class="ar-beacons-layer">
    <div 
      v-for="beacon in visibleBeacons" 
      :key="beacon.id"
      class="beacon-pillar"
      :class="beacon.isUnlocked ? 'unlocked' : 'locked'"
      :style="{
        left: `${beacon.screenX}%`,
        transform: `scale(${beacon.scale}) translateY(${beacon.translateY}px)`
      }"
    >
      <div class="beacon-info">
        <div class="beacon-tag">
          {{ beacon.isUnlocked ? '🟣 已解锁' : '⚪ 已探明(未解锁)' }}
        </div>
        <div class="beacon-name">{{ beacon.name }}</div>
        <div class="beacon-dist">{{ beacon.distance }} km</div>
      </div>
      <div class="beacon-beam"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import * as turf from '@turf/turf'
import type { PoiItem } from '../stores/poi'

const props = defineProps<{
  poiList: PoiItem[]
  userLocation: { lng: number, lat: number } | null
  range: number // 单位: km
}>()

const emit = defineEmits<{
  (e: 'discover', ids: number[]): void
}>()

const alpha = ref(0)
const beta = ref(90)

const handleOrientation = (e: DeviceOrientationEvent) => {
  alpha.value = (e as any).webkitCompassHeading || e.alpha || 0
  beta.value = e.beta || 90
}

onMounted(() => {
  window.addEventListener('deviceorientation', handleOrientation, true)
})

onUnmounted(() => {
  window.removeEventListener('deviceorientation', handleOrientation, true)
})

const visibleBeacons = computed(() => {
  if (!props.userLocation) return []

  const from = turf.point([props.userLocation.lng, props.userLocation.lat])
  const fov = 60

  const beacons = props.poiList.map(poi => {
    const to = turf.point([poi.longitude, poi.latitude])
    const dist = turf.distance(from, to, { units: 'kilometers' })
    
    let bearing = turf.bearing(from, to)
    if (bearing < 0) bearing += 360

    let angleDiff = bearing - alpha.value
    if (angleDiff > 180) angleDiff -= 360
    if (angleDiff < -180) angleDiff += 360

    const screenX = 50 + (angleDiff / (fov / 2)) * 50
    const scale = Math.max(0.4, 1.5 - (dist / props.range))
    const translateY = (beta.value - 90) * -15

    return {
      ...poi,
      distance: dist.toFixed(2),
      angleDiff,
      screenX,
      scale,
      translateY,
      // 在探测距离内且处于视野前方即视为可见
      isVisible: dist <= props.range && Math.abs(angleDiff) < 60
    }
  })

  return beacons.filter(b => b.isVisible)
})

// 🌟 核心联动：一旦未探明酒吧出现在 AR 视野内，立即上报父组件标记为“已探查”
watch(
  visibleBeacons,
  (beacons) => {
    const newlySeenIds = beacons
      .filter(b => !b.isUnlocked && !b.isDiscovered)
      .map(b => b.id)

    if (newlySeenIds.length > 0) {
      emit('discover', newlySeenIds)
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.ar-beacons-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 10;
  overflow: hidden;
}

.beacon-pillar {
  position: absolute;
  bottom: 20%;
  display: flex;
  flex-direction: column;
  align-items: center;
  transform-origin: bottom center;
  transition: transform 0.1s linear, left 0.1s linear;
  margin-left: -60px;
  width: 120px;
}

.beacon-info {
  background: rgba(0, 0, 0, 0.75);
  padding: 6px 12px;
  border-radius: 8px;
  text-align: center;
  border: 1px solid;
  margin-bottom: 10px;
  backdrop-filter: blur(4px);
}

.beacon-tag {
  font-size: 10px;
  margin-bottom: 3px;
  opacity: 0.85;
}

.beacon-name {
  font-size: 14px;
  font-weight: bold;
  white-space: nowrap;
}

.beacon-dist {
  font-size: 12px;
  margin-top: 4px;
  font-family: monospace;
}

.beacon-beam {
  width: 20px;
  height: 30vh;
  border-radius: 10px 10px 0 0;
  mask-image: linear-gradient(to bottom, black 0%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, black 0%, transparent 100%);
}

/* 🟣 已解锁：紫色霓虹光柱 */
.unlocked .beacon-info {
  border-color: #b22cff;
  color: #fff;
  box-shadow: 0 0 10px rgba(178, 44, 255, 0.5);
}
.unlocked .beacon-name {
  color: #d18aff;
  text-shadow: 0 0 5px #b22cff;
}
.unlocked .beacon-beam {
  background: linear-gradient(to top, rgba(178, 44, 255, 0.1), #b22cff);
  box-shadow: 0 0 20px #b22cff;
}

/* ⚪ 未解锁：灰色神秘光柱 */
.locked .beacon-info {
  border-color: #a0aab9;
  color: #e2e8f0;
  box-shadow: 0 0 12px rgba(160, 170, 185, 0.4);
}
.locked .beacon-name {
  color: #cbd5e1;
}
.locked .beacon-beam {
  background: linear-gradient(to top, rgba(160, 170, 185, 0.1), #a0aab9);
  box-shadow: 0 0 20px rgba(160, 170, 185, 0.6);
}
</style>
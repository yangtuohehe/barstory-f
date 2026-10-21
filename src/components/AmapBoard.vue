<!-- src/components/AmapBoard.vue -->
<template>
  <div id="amap-container" class="amap-box"></div>
</template>

<script setup lang="ts">
import { shallowRef, onMounted, onUnmounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import AMapLoader from '@amap/amap-jsapi-loader'
import * as turf from '@turf/turf'

const props = defineProps<{
  poiList: any[]
}>()

const emit = defineEmits<{
  (e: 'poi-click', poi: any): void
}>()

let AMap: any = null
let Loca: any = null
const mapInstance = shallowRef<any>(null)
const locaInstance = shallowRef<any>(null)
let polygonLayer: any = null 
let markers: any[] = []

onMounted(() => {
  initMap()
})

onUnmounted(() => {
  if (locaInstance.value) locaInstance.value.destroy()
  if (mapInstance.value) mapInstance.value.destroy()
})

const initMap = async () => {
  try {
    ;(window as any)._AMapSecurityConfig = {
      securityJsCode: '61232fe2a3cbc3d09eae4f898c836676', 
    }

    const amapObj = await AMapLoader.load({
      key: '96e150b4849e6187b936896458f754b3', 
      version: '2.0',
      Loca: { version: '2.0.0' }
    })
    
    AMap = amapObj
    Loca = (window as any).Loca

    mapInstance.value = new AMap.Map('amap-container', {
      center: [118.1802, 39.6308],
      zoom: 12,
      viewMode: '3D',
      pitch: 45,
      showBuildingBlock: true, 
      mapStyle: 'amap://styles/dark', 
      features: ['bg', 'road', 'building'], 
    })

    locaInstance.value = new Loca.Container({
      map: mapInstance.value,
    })

    mapInstance.value.on('complete', () => {
      if (props.poiList.length > 0) {
        renderHexagonGrid()
        renderUnlockedMarkers()
      }
    })
  } catch (e) {
    ElMessage.error('高德地图加载失败，请检查配置')
  }
}

watch(() => props.poiList, () => {
  if (locaInstance.value && mapInstance.value) {
    renderHexagonGrid()
    renderUnlockedMarkers()
  }
}, { deep: true })

// 🌟 绘制原生的定位点
const renderUnlockedMarkers = () => {
  if (markers.length > 0) {
    mapInstance.value.remove(markers)
    markers = []
  }

  const unlockedPois = props.poiList.filter(poi => poi.isUnlocked)

  unlockedPois.forEach(poi => {
    // 🌟 改为标准 DOM 创建，并换成鸡尾酒图标
    const markerDiv = document.createElement('div')
    markerDiv.className = 'custom-marker'
    markerDiv.innerHTML = '🍸' // 这里也可以换成 🍹 或者 🍺

    const marker = new AMap.Marker({
      position: new AMap.LngLat(poi.longitude, poi.latitude),
      content: markerDiv,
      title: poi.name,
      // 稍微调整偏移量，让鸡尾酒杯的底部正好对准真实的经纬度坐标
      offset: new AMap.Pixel(-14, -28), 
      zIndex: 100 
    })

    marker.on('click', () => {
      mapInstance.value.panTo([poi.longitude, poi.latitude])
      emit('poi-click', poi)
    })

    markers.push(marker)
  })

  mapInstance.value.add(markers)
}

// 🌟 核心算法：生成精细蜂窝网与动态渐变
const renderHexagonGrid = () => {
  if (polygonLayer) locaInstance.value.remove(polygonLayer)
  if (!props.poiList || props.poiList.length === 0) return

  const poiFeatures = props.poiList.map(poi => turf.point([poi.longitude, poi.latitude]))
  const pointsCollection = turf.featureCollection(poiFeatures)
  const initialBbox = turf.bbox(pointsCollection)
  
  const pad = 0.2 
  const expandedBbox: [number, number, number, number] = [
    initialBbox[0] - pad, initialBbox[1] - pad,
    initialBbox[2] + pad, initialBbox[3] + pad
  ]

  const poiRadii = props.poiList.map((poi) => {
    const currentPt = turf.point([poi.longitude, poi.latitude])
    let minDistance = Infinity
    
    props.poiList.forEach(otherPoi => {
      if (poi.id === otherPoi.id) return
      const otherPt = turf.point([otherPoi.longitude, otherPoi.latitude])
      const dist = turf.distance(currentPt, otherPt, { units: 'kilometers' })
      if (dist < minDistance) minDistance = dist
    })

    const influenceRadius = minDistance === Infinity ? 3 : minDistance / 2
    return { pt: currentPt, radius: influenceRadius, originalData: poi }
  })

  const cellSide = 0.15 
  const hexGrid = turf.hexGrid(expandedBbox, cellSide, { units: 'kilometers' })

  hexGrid.features.forEach((hex, index) => {
    const centroid = turf.centroid(hex)
    
    // 🌟 重点修改 1：未解锁区域的基础色 —— “透明黑色” (0.6的透明度，完美透出底图道路)
    let fillColor = 'rgba(0, 0, 0, 0.6)' 
    
    let nearestPoiRadii = null
    let minD = Infinity
    
    for (const pr of poiRadii) {
      const distToBar = turf.distance(centroid, pr.pt, { units: 'kilometers' })
      if (distToBar < minD) {
        minD = distToBar
        nearestPoiRadii = pr
      }
    }

    if (nearestPoiRadii && minD <= nearestPoiRadii.radius) {
      if (nearestPoiRadii.originalData.isUnlocked) {
        // 🌟 重点修改 2：已解锁区域的“渐变紫色”
        // ratio 为距离比例 (0 代表正中心，1 代表最边缘)
        const ratio = minD / nearestPoiRadii.radius
        
        // 中心最透明 (alpha 约 0.1)，越往边缘越不透明 (逐渐逼近 0.7)
        // 这样边缘会自然地和外界的透明黑色融合，不再突兀
        const alpha = 0.1 + (0.6 * ratio) 
        fillColor = `rgba(178, 44, 255, ${alpha})`
      }
    }

    hex.properties = { fillColor: fillColor }
  })

  const source = new Loca.GeoJSONSource({ data: hexGrid })

  polygonLayer = new Loca.PolygonLayer({
    zIndex: 10,       
    opacity: 1,       // 全局面具不透明度保持 1，依靠我们自己算的 rgba 来透视
    hasSide: false,   
    cullface: 'none', 
    blend: 'normal'   // 依然用 normal，保证透明黑色的纯正
  })

  polygonLayer.setSource(source)
  polygonLayer.setStyle({
    height: 0,        
    topColor: (index: number, feature: any) => feature.properties.fillColor
  })

  locaInstance.value.add(polygonLayer)
}
</script>

<style scoped>
.amap-box {
  width: 100%;
  height: 100%;
  background-color: #050a14;
}

/* 🌟 新增：穿透控制高德动态生成的 Marker 图标 */
:deep(.custom-marker) {
  font-size: 28px;
  cursor: pointer;
  /* 紫色霓虹发光阴影 */
  text-shadow: 0 0 10px rgba(178, 44, 255, 0.8); 
  transition: transform 0.2s;
  
  /* 🌟 核心修复：彻底禁用文本选中和输入光标，防止图标一闪一闪 */
  user-select: none;
  -webkit-user-select: none;
  caret-color: transparent;
  outline: none;
}

/* 鼠标悬浮时放大动画 */
:deep(.custom-marker:hover) {
  transform: scale(1.2);
}
</style>
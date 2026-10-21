<!-- src/views/MapSquare.vue -->
<template>
  <div class="map-container">
    <!-- 1. 核心地图组件：传入数据，监听点击 -->
    <AmapBoard 
      :poi-list="poiList" 
      @poi-click="handlePoiClick" 
    />

    <!-- 2. 核心抽屉组件：控制显示，传入当前选中的数据 -->
    <PoiDrawer 
      v-model:visible="showDrawer" 
      :poi="selectedPoi" 
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import AmapBoard from '../components/AmapBoard.vue'
import PoiDrawer from '../components/PoiDrawer.vue'
// import request from '../utils/request'

// 只需要维护纯粹的业务状态
const poiList = ref<any[]>([])
const showDrawer = ref(false)
const selectedPoi = ref<any>(null)

onMounted(() => {
  // 进页面直接去拿业务数据即可，地图的初始化交给地图组件自己玩
  fetchPoiList()
})

// 获取地图 POI 列表
const fetchPoiList = async () => {
  try {
    // 模拟唐山市的分布数据
    poiList.value = [
      // 已解锁区域 (霓虹色)
      { id: 1, name: '唐山爱琴海酒吧', longitude: 118.1762, latitude: 39.6358, isUnlocked: true },
      { id: 2, name: '万达广场 LiveHouse', longitude: 118.1882, latitude: 39.6258, isUnlocked: true },
      
      // 未解锁区域 (深蓝掩膜)
      { id: 3, name: '未探明区域A', longitude: 118.1602, latitude: 39.6408, isUnlocked: false },
      { id: 4, name: '未探明区域B', longitude: 118.1502, latitude: 39.6108, isUnlocked: false },
      { id: 5, name: '未探明区域C', longitude: 118.1902, latitude: 39.6508, isUnlocked: false },
      { id: 6, name: '未探明区域D', longitude: 118.2002, latitude: 39.6108, isUnlocked: false },
    ]
  } catch (error) {
    ElMessage.error('获取位置列表失败')
  }
}

// 接收来自地图组件的点击事件
const handlePoiClick = (poi: any) => {
  selectedPoi.value = poi
  showDrawer.value = true
}
</script>

<style scoped>
.map-container {
  height: calc(100vh - 60px); 
  width: 100%;
  position: relative;
}
</style>
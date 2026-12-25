// src/stores/poi.ts
import { defineStore } from 'pinia'
import request from '../utils/request'
import { ElMessage } from 'element-plus'

const PI = Math.PI
const A = 6378245.0
const EE = 0.00669342162296594323

function transformLat(x: number, y: number) {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(y * PI) + 40.0 * Math.sin((y / 3.0) * PI)) * 2.0) / 3.0
  ret += ((160.0 * Math.sin((y / 12.0) * PI) + 320.0 * Math.sin((y * PI) / 30.0)) * 2.0) / 3.0
  return ret
}

function transformLng(x: number, y: number) {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(x * PI) + 40.0 * Math.sin((x / 3.0) * PI)) * 2.0) / 3.0
  ret += ((150.0 * Math.sin((x / 12.0) * PI) + 300.0 * Math.sin((x / 30.0) * PI)) * 2.0) / 3.0
  return ret
}

function wgs84ToGcj02(lng: number, lat: number) {
  let dLat = transformLat(lng - 105.0, lat - 35.0)
  let dLng = transformLng(lng - 105.0, lat - 35.0)
  const radLat = (lat / 180.0) * PI
  let magic = Math.sin(radLat)
  magic = 1 - EE * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  dLat = (dLat * 180.0) / (((A * (1 - EE)) / (magic * sqrtMagic)) * PI)
  dLng = (dLng * 180.0) / ((A / sqrtMagic) * Math.cos(radLat) * PI)
  return { lng: lng + dLng, lat: lat + dLat }
}

export interface PoiItem {
  id: number
  name: string
  longitude: number
  latitude: number
  isUnlocked: boolean
  isDiscovered: boolean
  hasUnread?: boolean // 是否有未读树洞更新
}

export const usePoiStore = defineStore('poi', {
  state: () => ({
    userLocation: { lng: 116.4551, lat: 39.9355 },
    isLocating: true,

    poiList: [] as PoiItem[],
    newlyDiscoveredIds: [] as number[],
    newlyUnlockedIds: [] as number[],
    isLoaded: false,

    isTracking: false,
    trackingPromise: null as Promise<void> | null,
    watchId: null as number | null,
    reportTimer: null as number | null,

    debugInfo: {
      status: 'outside',
      barName: '',
      stayTime: 0,
      targetTime: 0
    }
  }),

  actions: {
    async fetchPoiList(force = false) {
      if (this.isLoaded && !force) return
      try {
        const res = await request.get('/api/pois/list')
        if (res.data && res.data.code === 200) {
          this.poiList = res.data.data
          this.isLoaded = true
        }
      } catch (error) {
        console.error('从后端获取酒吧数据失败', error)
      }
    },

    async markPoiAsRead(poiId: number) {
      const target = this.poiList.find(p => p.id === poiId)
      if (!target || !target.isUnlocked) return

      // 乐观更新：点开瞬间地图上的满酒杯立刻变空杯，不等待接口返回
      if (target.hasUnread) {
        target.hasUnread = false
      }
      try {
        await request.post(`/api/pois/${poiId}/read`)
      } catch (error) {
        console.error('更新树洞已读时间失败', error)
      }
    },

    async discoverPois(ids: number[]) {
      const newIds: number[] = []
      ids.forEach(id => {
        const target = this.poiList.find(p => p.id === id)
        if (target && !target.isUnlocked && !target.isDiscovered) {
          target.isDiscovered = true
          newIds.push(id)
        }
      })
      if (newIds.length > 0) {
        this.newlyDiscoveredIds = Array.from(new Set([...this.newlyDiscoveredIds, ...newIds]))
        try {
          await request.post('/api/pois/discover', { poiIds: newIds })
        } catch (error) {
          console.error('同步探查记录到云端失败', error)
        }
      }
      return newIds
    },

    clearNewlyDiscovered() {
      this.newlyDiscoveredIds = []
    },

    clearNewlyUnlocked() {
      this.newlyUnlockedIds = []
    },

    resetUndiscoveredForTest() {
      this.poiList.forEach(poi => {
        if ([103, 104, 105].includes(poi.id)) {
          poi.isDiscovered = false
        }
      })
      this.newlyDiscoveredIds = []
      this.newlyUnlockedIds = []
    },

    startTracking() {
      if (this.trackingPromise) return this.trackingPromise
      this.isTracking = true
      this.isLocating = true

      this.trackingPromise = new Promise((resolve) => {
        let hasInitialLocation = false

        const timeoutId = setTimeout(() => {
          if (!hasInitialLocation) {
            hasInitialLocation = true
            this.isLocating = false
            ElMessage.warning('定位超时 (10秒)，已使用默认北京坐标')
            this.userLocation = { lng: 116.4551, lat: 39.9355 }
            this.startReportTimer()
            resolve()
          }
        }, 10000)

        if ('geolocation' in navigator) {
          this.watchId = navigator.geolocation.watchPosition(
            (position) => {
              const gcj = wgs84ToGcj02(position.coords.longitude, position.coords.latitude)
              this.userLocation = { lng: gcj.lng, lat: gcj.lat }

              if (!hasInitialLocation) {
                hasInitialLocation = true
                this.isLocating = false
                clearTimeout(timeoutId)
                this.startReportTimer()
                resolve()
              }
            },
            (err) => {
              console.warn('原生定位获取失败', err.message)
              if (!hasInitialLocation) {
                hasInitialLocation = true
                this.isLocating = false
                clearTimeout(timeoutId)
                ElMessage.warning('定位获取失败，已使用默认北京坐标')
                this.userLocation = { lng: 116.4551, lat: 39.9355 }
                this.startReportTimer()
                resolve()
              }
            },
            { enableHighAccuracy: true, maximumAge: 0 }
          )
        } else {
          if (!hasInitialLocation) {
            hasInitialLocation = true
            this.isLocating = false
            clearTimeout(timeoutId)
            ElMessage.warning('设备不支持定位，已使用默认北京坐标')
            this.startReportTimer()
            resolve()
          }
        }
      })
      return this.trackingPromise
    },

    startReportTimer() {
      if (this.reportTimer) return
      this.reportTimer = window.setInterval(async () => {
        if (!this.userLocation) return
        try {
          const res = await request.post('/api/pois/report-location', {
            lng: this.userLocation.lng,
            lat: this.userLocation.lat
          })
          if (res.data.code === 200) {
            const data = res.data.data
            this.debugInfo.status = data.status

            if (data.status === 'staying') {
              this.debugInfo.barName = data.barName
              this.debugInfo.stayTime = data.stayTime
              this.debugInfo.targetTime = data.targetTime
            } else if (data.status === 'unlocked') {
              this.debugInfo.barName = data.barName
              const poi = this.poiList.find(p => p.id === data.barId)

              if (poi && !poi.isUnlocked) {
                poi.isUnlocked = true
                this.newlyUnlockedIds.push(poi.id)
                ElMessage.success(`🎉 隐藏线索触发！后端已为您解锁【${data.barName}】的树洞！`)

                // 解锁成功 3 秒后强制收回右侧面板
                setTimeout(() => {
                  if (this.debugInfo.status === 'unlocked') {
                    this.debugInfo.status = 'outside'
                  }
                }, 3000)
              }
            }
          }
        } catch (e) {
          console.warn('位置上报异常', e)
        }
      }, 4000)
    },

    stopTracking() {
      if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId)
      if (this.reportTimer !== null) clearInterval(this.reportTimer)
      this.isTracking = false
      this.isLocating = false
      this.trackingPromise = null
      this.watchId = null
      this.reportTimer = null
      this.debugInfo = { status: 'outside', barName: '', stayTime: 0, targetTime: 0 }
    },

    clearPois() {
      this.poiList = []
      this.newlyDiscoveredIds = []
      this.newlyUnlockedIds = []
      this.isLoaded = false
      this.stopTracking()
    }
  }
})
<template>
  <el-drawer
    :model-value="visible"
    @update:model-value="$emit('update:visible',$event)"
    direction="btt"
    size="80%"
    :with-header="false"
    class="tweet-drawer"
    @open="onDrawerOpen"
  >
    <div v-if="poi" class="drawer-header">
      <h3>{{ poi.name }} 的树洞</h3>
      <el-button link @click="$emit('update:visible', false)">关闭</el-button>
    </div>

    <!-- 推文列表区域 -->
    <div class="tweet-list-wrapper">
      <el-scrollbar>
        <div v-for="tweet in tweetList" :key="tweet.id" class="tweet-item">
          <!-- 引入单条推文组件 -->
          <TweetItem :tweet="tweet" />
        </div>
        
        <div v-if="tweetList.length === 0" class="empty-state">
          这里还没有树洞推文哦~
        </div>
      </el-scrollbar>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import TweetItem from './TweetItem.vue'
// import request from '../utils/request'

const props = defineProps<{
  visible: boolean
  poi: any
}>()

defineEmits<{
  (e: 'update:visible', val: boolean): void
}>()

const tweetList = ref<any[]>([])

// 抽屉打开时触发，根据传入的 POI 获取推文
const onDrawerOpen = async () => {
  if (props.poi) {
    await fetchTweetsForPoi(props.poi.id)
  }
}

// [接口占位] 根据 POI ID 获取推文列表
const fetchTweetsForPoi = async (poiId: number) => {
  try {
    // 真实业务中，应该向后端发请求： await request.get(`/api/tweets?poiId=${poiId}`)
    // 现在我们模拟：只有点击 "万达广场" (id为2) 时，才显示不同的推文
    
    if (poiId === 2) {
      tweetList.value = [
        { id: 201, authorName: '万达打工人', content: '今天万达人好多啊！', redCount: 10, blueCount: 2, hasVoted: false, commentCount: 0, showComments: false, comments: [] }
      ]
    } else {
      tweetList.value = [
        { id: 101, authorName: '匿名狐狸', content: '今天天气真好，想去海边。', redCount: 5, blueCount: 2, hasVoted: false, commentCount: 2, showComments: false, comments: [] },
        { id: 102, authorName: '伤心小狗', content: '工作太累了，什么时候是个头。', redCount: 1, blueCount: 8, hasVoted: true, commentCount: 0, showComments: false, comments: [] }
      ]
    }
  } catch (error) {
    ElMessage.error('获取树洞内容失败')
  }
}
</script>

<style scoped>
/* 抽屉样式覆盖 */
:deep(.el-drawer__body) {
  padding: 0;
  display: flex;
  flex-direction: column;
  background-color: #f5f7fa;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: #fff;
  border-bottom: 1px solid #ebeef5;
  box-shadow: 0 2px 4px rgba(0,0,0,0.02);
}

.drawer-header h3 {
  margin: 0;
  color: #303133;
}

.tweet-list-wrapper {
  flex: 1;
  padding: 15px;
  overflow: hidden; 
}

.tweet-item {
  margin-bottom: 15px;
}

.empty-state {
  text-align: center;
  color: #909399;
  padding: 40px 0;
}
</style>
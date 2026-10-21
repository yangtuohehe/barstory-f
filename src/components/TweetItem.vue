<template>
  <div class="tweet-content-card" :style="{ backgroundColor: bgColor }">
    <div class="tweet-author">{{ tweet.authorName }}</div>
    <div class="tweet-text">{{ tweet.content }}</div>
    
    <!-- 交互按钮组 -->
    <div class="tweet-actions">
      <el-button 
        type="danger" 
        size="small" 
        plain
        :disabled="tweet.hasVoted"
        @click="vote('red')"
      >
        红 ({{ tweet.redCount }})
      </el-button>
      <el-button 
        type="primary" 
        size="small" 
        plain
        :disabled="tweet.hasVoted"
        @click="vote('blue')"
      >
        蓝 ({{ tweet.blueCount }})
      </el-button>
      <el-button 
        size="small" 
        icon="ChatDotRound"
        @click="toggleComments"
      >
        评论 ({{ tweet.commentCount }})
      </el-button>
    </div>

    <!-- 展开的评论区组件 -->
    <CommentSection 
      v-if="tweet.showComments" 
      :comments="tweet.comments" 
      @submit="handleCommentSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import CommentSection from './CommentSection.vue'
// import request from '../utils/request'

const props = defineProps<{
  tweet: any
}>()

// 计算推文背景色逻辑
const bgColor = computed(() => {
  const red = props.tweet.redCount
  const blue = props.tweet.blueCount
  const total = red + blue
  if (total === 0) return '#ffffff' 
  
  const redRatio = red / total
  const blueRatio = blue / total
  // 加上 Math.round 保证 rgba 数值合法
  return `rgba(${Math.round(255 * redRatio)}, 200, ${Math.round(255 * blueRatio)}, 0.1)` 
})

// [接口占位] 投票 (红/蓝)
const vote = async (type: 'red' | 'blue') => {
  try {
    // await request.post(`/api/tweets/${props.tweet.id}/vote`, { type })
    
    if (type === 'red') props.tweet.redCount++
    if (type === 'blue') props.tweet.blueCount++
    props.tweet.hasVoted = true
    ElMessage.success('表态成功！')
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

// 展开/收起评论区
const toggleComments = async () => {
  props.tweet.showComments = !props.tweet.showComments
  
  if (props.tweet.showComments && props.tweet.comments.length === 0 && props.tweet.commentCount > 0) {
    try {
      // const res = await request.get(`/api/tweets/${props.tweet.id}/comments`)
      // props.tweet.comments = res.data.data
      
      // 模拟请求
      setTimeout(() => {
        props.tweet.comments = [
          { id: 1001, authorName: '吃瓜群众', content: '附议！' },
          { id: 1002, authorName: '路人甲', content: '带我一个。' }
        ]
      }, 300)
    } catch (error) {
      ElMessage.error('加载评论失败')
    }
  }
}

// [接口占位] 提交评论
const handleCommentSubmit = async (content: string) => {
  try {
    // const res = await request.post(`/api/tweets/${props.tweet.id}/comments`, { content })
    
    const newCommentObj = {
      id: Date.now(),
      authorName: '我', 
      content: content
    }
    props.tweet.comments.push(newCommentObj)
    props.tweet.commentCount++
    ElMessage.success('评论成功')
  } catch (error) {
    ElMessage.error('评论发送失败')
  }
}
</script>

<style scoped>
.tweet-content-card {
  padding: 20px;
  border-radius: 12px;
  background-color: #fff;
  box-shadow: 0 2px 12px rgba(0,0,0,0.05);
  transition: background-color 0.5s ease; 
}

.tweet-author {
  font-weight: bold;
  color: #409EFF;
  margin-bottom: 10px;
  font-size: 14px;
}

.tweet-text {
  font-size: 16px;
  color: #333;
  line-height: 1.6;
  margin-bottom: 15px;
  white-space: pre-wrap; 
}

.tweet-actions {
  display: flex;
  gap: 10px;
  border-top: 1px dashed #ebeef5;
  padding-top: 12px;
}
</style>
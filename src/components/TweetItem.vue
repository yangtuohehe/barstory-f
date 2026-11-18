<!-- src/components/TweetItem.vue -->
<template>
  <div class="tweet-content-card" :style="{ backgroundColor: bgColor }">
    <div class="tweet-author">{{ tweet.authorName }}</div>
    <div class="tweet-text">{{ tweet.content }}</div>
    
    <!-- 🌟 直接使用图床返回的外链渲染 -->
    <div class="tweet-image" v-if="tweet.imageUrl">
      <el-image 
        :src="tweet.imageUrl" 
        :preview-src-list="[tweet.imageUrl]" 
        fit="cover" 
        class="img-box"
      />
    </div>
    
    <div class="tweet-actions">
      <el-button type="danger" size="small" plain :disabled="tweet.hasVoted" @click="vote('red')">红 ({{ tweet.redCount }})</el-button>
      <el-button type="primary" size="small" plain :disabled="tweet.hasVoted" @click="vote('blue')">蓝 ({{ tweet.blueCount }})</el-button>
      <el-button size="small" icon="ChatDotRound" @click="toggleComments">评论 ({{ tweet.commentCount }})</el-button>
    </div>

    <CommentSection 
      v-if="tweet.showComments" 
      :tweetId="tweet.id"
      :comments="tweet.comments || []" 
      @comment-added="handleCommentAdded"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import CommentSection from './CommentSection.vue'
import request from '../utils/request'

const props = defineProps<{ tweet: any }>()

const bgColor = computed(() => {
  const red = props.tweet.redCount || 0
  const blue = props.tweet.blueCount || 0
  const total = red + blue
  if (total === 0) return '#ffffff' 
  const redRatio = red / total
  const blueRatio = blue / total
  return `rgba(${Math.round(255 * redRatio)}, 200, ${Math.round(255 * blueRatio)}, 0.1)` 
})

const vote = async (type: 'red' | 'blue') => {
  try {
    const res = await request.post(`/api/tweets/${props.tweet.id}/vote`, { type })
    if (res.data.code === 200) {
      if (type === 'red') props.tweet.redCount++
      if (type === 'blue') props.tweet.blueCount++
      props.tweet.hasVoted = true
    }
  } catch (error: any) { ElMessage.error('操作失败') }
}

const toggleComments = async () => {
  props.tweet.showComments = !props.tweet.showComments
  if (props.tweet.showComments && (!props.tweet.comments || props.tweet.comments.length === 0)) {
    try {
      const res = await request.get(`/api/tweets/${props.tweet.id}/comments`)
      if (res.data.code === 200) {
        props.tweet.comments = res.data.data || []
        props.tweet.commentCount = props.tweet.comments.length 
      }
    } catch (error) { ElMessage.error('加载评论失败') }
  }
}

const handleCommentAdded = (newComment: any) => {
  if (!props.tweet.comments) props.tweet.comments = []
  props.tweet.comments.push(newComment)
  props.tweet.commentCount++
}
</script>

<style scoped>
.tweet-content-card { padding: 20px; border-radius: 12px; background-color: #fff; box-shadow: 0 2px 12px rgba(0,0,0,0.05); transition: background-color 0.5s ease; }
.tweet-author { font-weight: bold; color: #409EFF; margin-bottom: 10px; font-size: 14px; }
.tweet-text { font-size: 16px; color: #333; line-height: 1.6; margin-bottom: 10px; white-space: pre-wrap; }
.tweet-image { margin-bottom: 15px; }
.img-box { width: 120px; height: 120px; border-radius: 8px; border: 1px solid #ebeef5; cursor: pointer; }
.tweet-actions { display: flex; gap: 10px; border-top: 1px dashed #ebeef5; padding-top: 12px; }
</style>
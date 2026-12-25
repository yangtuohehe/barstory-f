<!-- src/components/TweetItem.vue -->
<template>
  <!-- 🔧 改动点 1：原帖违规或未通过审核时，连同其下的评论区一起隐藏 -->
  <div v-if="isTweetVisible" class="tweet-content-card" :style="{ backgroundColor: bgColor }">
    <div class="tweet-author">{{ tweet.authorName }}</div>
    <div class="tweet-text">{{ tweet.content }}</div>
    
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

    <!-- 🔧 改动点 2：移除 @comment-added 监听，不再把未审核评论直接插入列表 -->
    <CommentSection 
      v-if="tweet.showComments" 
      :tweetId="tweet.id"
      :comments="tweet.comments || []" 
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import CommentSection from './CommentSection.vue'
import request from '../utils/request'

const props = defineProps<{ tweet: any }>()

// 🔧 改动点 1：判断原帖是否允许展示
const isTweetVisible = computed(() => {
  return !props.tweet.isViolation && (!props.tweet.auditStatus || props.tweet.auditStatus === 'APPROVED')
})

const bgColor = computed(() => {
  const red = props.tweet.redCount || 0
  const blue = props.tweet.blueCount || 0
  const total = red + blue
  if (total === 0) return '#ffffff'
  const redRatio = red / total
  const blueRatio = blue / total
  // 在红色 (245, 70, 70) 与蓝色 (64, 158, 255) 之间按比例插值
  const r = Math.round(245 * redRatio + 64 * blueRatio)
  const g = Math.round(70 * redRatio + 158 * blueRatio)
  const b = Math.round(70 * redRatio + 255 * blueRatio)
  return `rgba(${r}, ${g}, ${b}, 0.15)`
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
        // 🔧 改动点 3：兜底过滤掉未审核或违规的评论
        const validComments = (res.data.data || []).filter(
          (c: any) => !c.isViolation && (!c.auditStatus || c.auditStatus === 'APPROVED')
        )
        props.tweet.comments = validComments
        props.tweet.commentCount = validComments.length 
      } else {
        // 如果原帖在重审时刚被判定违规，后端拒绝返回评论，前端直接隐藏该帖子
        props.tweet.isViolation = true
        ElMessage.warning(res.data.message || '该帖子暂不可见')
      }
    } catch (error) { ElMessage.error('加载评论失败') }
  }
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
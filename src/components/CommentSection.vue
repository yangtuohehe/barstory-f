<!-- src/components/CommentSection.vue -->
<template>
  <div class="comments-section">
    <div v-for="comment in comments" :key="comment.id" class="comment-item">
      <div class="comment-content">
        <span class="comment-author">{{ comment.authorName }}: </span>
        <span class="comment-text">{{ comment.content }}</span>
      </div>
      <!-- 删除了所有与 imageUrl 相关的图片展示逻辑 -->
    </div>
    
    <div class="comment-input-area">
      <el-input 
        v-model="newComment" 
        placeholder="写下你的评论 (仅支持纯文本)..." 
        size="small" 
        @keyup.enter="submitComment"
      >
        <template #prepend>{{ userStore.anonymousName || '匿名用户' }}</template>
        <template #append>
          <el-button @click="submitComment">发送</el-button>
        </template>
      </el-input>
      <!-- 删除了底部的 el-upload 图片上传组件 -->
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import request from '../utils/request'
import { useUserStore } from '../stores/user' 

const props = defineProps<{ tweetId: number, comments: any[] }>()
const emit = defineEmits<{ (e: 'comment-added', comment: any): void }>()

const userStore = useUserStore() 
const newComment = ref('')

const submitComment = async () => {
  if (!newComment.value.trim()) return ElMessage.warning('评论内容不能为空')
  
  try {
    const authorName = userStore.anonymousName || userStore.userInfo?.displayName || '匿名用户'
    const res = await request.post(`/api/tweets/${props.tweetId}/comments`, { 
      content: newComment.value,
      // 不再传递 imageUrl 参数
      authorName 
    })
    
    if (res.data.code === 200) {
      const newObj = {
        id: Date.now(),
        authorName, 
        content: newComment.value,
        createdAt: new Date().toISOString()
      }
      emit('comment-added', newObj)
      newComment.value = ''
      ElMessage.success('评论成功')
    }
  } catch (error) { 
    ElMessage.error('发送失败') 
  }
}
</script>

<style scoped>
.comments-section { margin-top: 15px; padding: 15px; background: rgba(255, 255, 255, 0.6); border-radius: 8px; }
.comment-item { margin-bottom: 12px; font-size: 13px; line-height: 1.4; border-bottom: 1px dashed #ebeef5; padding-bottom: 8px;}
.comment-content { margin-bottom: 4px; }
.comment-author { font-weight: bold; color: #606266; }
.comment-text { color: #303133; }
.comment-input-area { margin-top: 15px; }
:deep(.el-input-group__prepend) { background-color: #f4f4f5; color: #909399; font-weight: bold; }
</style>
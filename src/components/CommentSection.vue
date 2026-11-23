<!-- src/components/CommentSection.vue -->
<template>
  <div class="comments-section">
    <!-- 🔧 改动点 1：只渲染审核通过且未违规的评论 -->
    <div v-for="comment in visibleComments" :key="comment.id" class="comment-item">
      <div class="comment-content">
        <span class="comment-author">{{ comment.authorName }}: </span>
        <span class="comment-text">{{ comment.content }}</span>
      </div>
    </div>

    <div v-if="visibleComments.length === 0" class="empty-comment">
      暂无已通过审核的评论，快来抢沙发~
    </div>
    
    <div class="comment-input-area">
      <!-- 🔧 改动点 3：提示审核规则并增加防连点 -->
      <el-input 
        v-model="newComment" 
        placeholder="写下你的评论 (仅支持纯文本，审核通过后展示)..." 
        size="small" 
        :disabled="isSubmitting"
        @keyup.enter="submitComment"
      >
        <template #prepend>{{ userStore.anonymousName || '匿名用户' }}</template>
        <template #append>
          <el-button :loading="isSubmitting" @click="submitComment">发送</el-button>
        </template>
      </el-input>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import request from '../utils/request'
import { useUserStore } from '../stores/user' 

const props = defineProps<{ tweetId: number, comments: any[] }>()

const userStore = useUserStore() 
const newComment = ref('')
const isSubmitting = ref(false)

// 🔧 改动点 1：前端兜底过滤未过审或违规评论
const visibleComments = computed(() => {
  return (props.comments || []).filter(
    (c: any) => !c.isViolation && (!c.auditStatus || c.auditStatus === 'APPROVED')
  )
})

const submitComment = async () => {
  if (!newComment.value.trim()) return ElMessage.warning('评论内容不能为空')
  if (isSubmitting.value) return
  
  try {
    isSubmitting.value = true
    const authorName = userStore.anonymousName || userStore.userInfo?.displayName || '匿名用户'
    const res = await request.post(`/api/tweets/${props.tweetId}/comments`, { 
      content: newComment.value,
      authorName 
    })
    
    if (res.data.code === 200) {
      // 🔧 改动点 2：不再本地追加到评论列表，仅清空并提示等待审核
      newComment.value = ''
      ElMessage.success('评论已提交，人工审核通过后将展示')
    } else {
      ElMessage.error(res.data.message || '发送失败')
    }
  } catch (error) { 
    ElMessage.error('发送失败') 
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.comments-section { margin-top: 15px; padding: 15px; background: rgba(255, 255, 255, 0.6); border-radius: 8px; }
.comment-item { margin-bottom: 12px; font-size: 13px; line-height: 1.4; border-bottom: 1px dashed #ebeef5; padding-bottom: 8px; }
.comment-content { margin-bottom: 4px; }
.comment-author { font-weight: bold; color: #606266; }
.comment-text { color: #303133; }
.empty-comment { font-size: 12px; color: #909399; text-align: center; padding: 6px 0 10px; }
.comment-input-area { margin-top: 15px; }
:deep(.el-input-group__prepend) { background-color: #f4f4f5; color: #909399; font-weight: bold; }
</style>
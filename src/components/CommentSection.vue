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
      <!-- 第一行：名称加冒号 -->
      <div class="comment-input-author">
        {{ userStore.anonymousName || '匿名用户' }}：
      </div>

      <!-- 第二行：文本框栏 -->
      <el-input v-model="newComment" type="textarea" :rows="2" resize="none" placeholder="写下你的评论 (仅支持纯文本，审核通过后展示)..."
        :disabled="isSubmitting" />

      <!-- 第三行：发送按钮 -->
      <div class="comment-input-actions">
        <el-button type="primary" size="small" :loading="isSubmitting" @click="submitComment">
          发送
        </el-button>
      </div>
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
.comments-section {
  margin-top: 15px;
  padding: 15px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 8px;
}

.comment-item {
  margin-bottom: 12px;
  font-size: 13px;
  line-height: 1.4;
  border-bottom: 1px dashed #ebeef5;
  padding-bottom: 8px;
}

.comment-content {
  margin-bottom: 4px;
}

.comment-author {
  font-weight: bold;
  color: #606266;
}

.comment-text {
  color: #303133;
}

.empty-comment {
  font-size: 12px;
  color: #909399;
  text-align: center;
  padding: 6px 0 10px;
}

.comment-input-area {
  margin-top: 15px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.comment-input-author {
  font-size: 13px;
  font-weight: bold;
  color: #606266;
}
.comment-input-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
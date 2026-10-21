<template>
  <div class="comments-section">
    <div v-for="comment in comments" :key="comment.id" class="comment-item">
      <span class="comment-author">{{ comment.authorName }}: </span>
      <span class="comment-text">{{ comment.content }}</span>
    </div>
    
    <!-- 底部评论框 -->
    <div class="comment-input-area">
      <el-input 
        v-model="newComment" 
        placeholder="写下你的评论..." 
        size="small"
        @keyup.enter="submitComment"
      >
        <template #append>
          <el-button @click="submitComment">发送</el-button>
        </template>
      </el-input>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  comments: any[]
}>()

const emit = defineEmits<{
  (e: 'submit', content: string): void
}>()

const newComment = ref('')

const submitComment = () => {
  if (!newComment.value.trim()) return
  // 将评论内容发送给上层组件处理
  emit('submit', newComment.value)
  newComment.value = ''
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
  margin-bottom: 8px;
  font-size: 13px;
  line-height: 1.4;
}

.comment-author {
  font-weight: bold;
  color: #606266;
}

.comment-text {
  color: #303133;
}

.comment-input-area {
  margin-top: 15px;
}
</style>
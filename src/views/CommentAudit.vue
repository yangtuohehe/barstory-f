<!-- src/views/CommentAudit.vue -->
<template>
  <div class="audit-container">
    <div class="audit-header">
      <div>
        <h2>评论人工审核</h2>
        <p class="sub-desc">结合原帖上下文审核评论；若原帖已被判定违规，其下评论将随原帖一起隐藏</p>
      </div>
      <div class="header-actions">
        <el-button @click="router.push('/map')">返回地图</el-button>
        <el-button type="primary" plain :loading="loading" @click="fetchAuditComments">刷新</el-button>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="status-tabs" @tab-change="handleTabChange">
      <el-tab-pane label="待审核" name="PENDING" />
      <el-tab-pane label="已通过" name="APPROVED" />
      <el-tab-pane label="已违规 / 驳回" name="REJECTED" />
      <el-tab-pane label="全部评论" name="ALL" />
    </el-tabs>

    <div v-loading="loading" class="card-list">
      <el-empty v-if="!loading && commentList.length === 0" description="当前分类下暂无评论" />

      <el-card v-for="item in commentList" :key="item.id" class="audit-card" shadow="hover">
        <!-- 原帖子上下文区 -->
        <div class="origin-tweet" :class="{ violated: item.tweet?.isViolation }">
          <div class="origin-meta">
            <span class="origin-title">原帖子 #{{ item.tweetId }}</span>
            <span v-if="item.tweet?.authorName" class="origin-author">
              发布者：{{ item.tweet.authorName }}
            </span>
            <el-tag v-if="item.tweet?.isViolation" type="danger" effect="dark" size="small">
              原帖已违规隐藏
            </el-tag>
          </div>
          <div class="origin-text">
            {{ item.tweet?.content || '（原帖无文字内容或已不存在）' }}
          </div>
          <div v-if="item.tweet?.imageUrl" class="origin-img-wrap">
            <el-image
              :src="item.tweet.imageUrl"
              :preview-src-list="[item.tweet.imageUrl]"
              fit="cover"
              class="origin-thumb"
            />
          </div>
        </div>

        <!-- 评论主体区 -->
        <div class="comment-section">
          <div class="card-header">
            <div class="author-meta">
              <span class="comment-tag">评论</span>
              <span class="author-name">{{ item.authorName || '匿名用户' }}</span>
              <span class="post-time">{{ formatTime(item.createdAt) }}</span>
            </div>
            <div class="tag-group">
              <el-tag :type="getStatusTagType(item.auditStatus)" size="small">
                {{ getStatusText(item.auditStatus) }}
              </el-tag>
              <el-tag v-if="item.isViolation" type="danger" effect="dark" size="small">
                违规
              </el-tag>
            </div>
          </div>

          <div class="comment-body">{{ item.content }}</div>

          <div v-if="item.auditReason" class="reason-line">
            审核备注：{{ item.auditReason }}
          </div>
        </div>

        <div class="card-footer">
          <span class="item-id">评论 ID: #{{ item.id }}</span>
          <div class="action-btns">
            <el-button
              v-if="item.auditStatus !== 'APPROVED'"
              type="success"
              size="small"
              :loading="submittingId === item.id"
              @click="approveComment(item)"
            >
              {{ item.auditStatus === 'PENDING' ? '通过展示' : '重新审核：恢复展示' }}
            </el-button>

            <el-button
              v-if="item.auditStatus !== 'REJECTED'"
              type="danger"
              size="small"
              :loading="submittingId === item.id"
              @click="rejectComment(item)"
            >
              {{ item.auditStatus === 'APPROVED' ? '重新审核：判定违规并隐藏' : '判定违规 / 驳回' }}
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <div v-if="total > pageSize" class="pagination-bar">
      <el-pagination
        background
        layout="prev, pager, next, total"
        :total="total"
        :page-size="pageSize"
        v-model:current-page="currentPage"
        @current-change="fetchAuditComments"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '../utils/request'

type AuditStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

interface OriginTweet {
  id: number
  authorName: string
  content: string
  imageUrl?: string
  auditStatus?: AuditStatus
  isViolation?: boolean
}

interface AuditComment {
  id: number
  tweetId: number
  authorName: string
  content: string
  auditStatus: AuditStatus
  isViolation: boolean
  auditReason?: string
  createdAt?: string
  tweet?: OriginTweet
}

const router = useRouter()
const activeTab = ref<AuditStatus | 'ALL'>('PENDING')
const commentList = ref<AuditComment[]>([])
const loading = ref(false)
const submittingId = ref<number | null>(null)
const currentPage = ref(1)
const pageSize = 10
const total = ref(0)

const fetchAuditComments = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = {
      page: currentPage.value,
      size: pageSize
    }
    if (activeTab.value !== 'ALL') {
      params.status = activeTab.value
    }
    const res = await request.get('/api/audit/comments', { params })
    if (res.data.code === 200) {
      const data = res.data.data
      if (Array.isArray(data)) {
        commentList.value = data
        total.value = data.length
      } else {
        commentList.value = data.records || data.list || []
        total.value = data.total ?? commentList.value.length
      }
    }
  } catch (error) {
    ElMessage.error('加载评论审核列表失败')
  } finally {
    loading.value = false
  }
}

const handleTabChange = () => {
  currentPage.value = 1
  fetchAuditComments()
}

const approveComment = async (item: AuditComment) => {
  try {
    submittingId.value = item.id
    const res = await request.post(`/api/audit/comments/${item.id}/review`, {
      auditStatus: 'APPROVED',
      isViolation: false,
      reason: ''
    })
    if (res.data.code === 200) {
      ElMessage.success('评论已审核通过')
      await fetchAuditComments()
    } else {
      ElMessage.error(res.data.message || '操作失败')
    }
  } catch (error) {
    ElMessage.error('提交审核失败')
  } finally {
    submittingId.value = null
  }
}

const rejectComment = async (item: AuditComment) => {
  try {
    const { value: reason } = await ElMessageBox.prompt(
      '判定该评论违规后将不会展示。请输入违规原因（可选）：',
      '判定评论违规',
      {
        confirmButtonText: '确认违规',
        cancelButtonText: '取消',
        inputPlaceholder: '如：人身攻击、垃圾信息等',
        type: 'warning'
      }
    )

    submittingId.value = item.id
    const res = await request.post(`/api/audit/comments/${item.id}/review`, {
      auditStatus: 'REJECTED',
      isViolation: true,
      reason: reason || ''
    })
    if (res.data.code === 200) {
      ElMessage.success('已判定该评论违规并隐藏')
      await fetchAuditComments()
    } else {
      ElMessage.error(res.data.message || '操作失败')
    }
  } catch {
    // 取消弹窗忽略
  } finally {
    submittingId.value = null
  }
}

const getStatusText = (status: AuditStatus) => {
  const map: Record<AuditStatus, string> = {
    PENDING: '待审核',
    APPROVED: '已通过',
    REJECTED: '已驳回'
  }
  return map[status] || status
}

const getStatusTagType = (status: AuditStatus) => {
  const map: Record<AuditStatus, 'warning' | 'success' | 'danger'> = {
    PENDING: 'warning',
    APPROVED: 'success',
    REJECTED: 'danger'
  }
  return map[status] || 'info'
}

const formatTime = (time?: string) => (time ? new Date(time).toLocaleString() : '')

onMounted(() => {
  fetchAuditComments()
})
</script>

<style scoped>
.audit-container {
  max-width: 960px;
  margin: 0 auto;
  padding: 24px 20px 48px;
  min-height: calc(100vh - 60px);
  background-color: #f5f7fa;
  box-sizing: border-box;
}
.audit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.audit-header h2 {
  margin: 0 0 4px 0;
  color: #303133;
}
.sub-desc {
  margin: 0;
  font-size: 13px;
  color: #909399;
}
.header-actions {
  display: flex;
  gap: 10px;
}
.status-tabs {
  background: #fff;
  padding: 0 20px;
  border-radius: 8px;
  margin-bottom: 16px;
}
.card-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.audit-card {
  border-radius: 10px;
}
.origin-tweet {
  background: #f4f6f9;
  border-left: 4px solid #409EFF;
  padding: 12px 14px;
  border-radius: 6px;
  margin-bottom: 14px;
}
.origin-tweet.violated {
  border-left-color: #f56c6c;
  background: #fef0f0;
}
.origin-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
  font-size: 12px;
  color: #606266;
}
.origin-title {
  font-weight: bold;
  color: #303133;
}
.origin-text {
  font-size: 14px;
  color: #606266;
  line-height: 1.5;
  white-space: pre-wrap;
}
.origin-img-wrap {
  margin-top: 8px;
}
.origin-thumb {
  width: 80px;
  height: 80px;
  border-radius: 6px;
  border: 1px solid #dcdfe6;
}
.comment-section {
  margin-bottom: 12px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.author-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}
.comment-tag {
  background: #ecf5ff;
  color: #409EFF;
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
}
.author-name {
  font-weight: bold;
  color: #303133;
}
.post-time {
  font-size: 12px;
  color: #909399;
}
.tag-group {
  display: flex;
  gap: 8px;
}
.comment-body {
  font-size: 15px;
  color: #303133;
  line-height: 1.6;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  white-space: pre-wrap;
}
.reason-line {
  font-size: 12px;
  color: #f56c6c;
  margin-top: 8px;
}
.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px dashed #ebeef5;
  padding-top: 12px;
}
.item-id {
  font-size: 12px;
  color: #c0c4cc;
}
.action-btns {
  display: flex;
  gap: 10px;
}
.pagination-bar {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
</style>
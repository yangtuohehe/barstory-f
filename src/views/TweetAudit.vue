<!-- src/views/TweetAudit.vue -->
<template>
  <div class="audit-container">
    <div class="audit-header">
      <div>
        <h2>帖子人工审核</h2>
        <p class="sub-desc">新发帖子审核通过后才会公开展示；已审核帖子可随时重新审核</p>
      </div>
      <div class="header-actions">
        <el-button @click="router.push('/map')">返回地图</el-button>
        <el-button type="primary" plain :loading="loading" @click="fetchAuditTweets">刷新</el-button>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="status-tabs" @tab-change="handleTabChange">
      <el-tab-pane label="待审核" name="PENDING" />
      <el-tab-pane label="已通过" name="APPROVED" />
      <el-tab-pane label="已违规 / 驳回" name="REJECTED" />
      <el-tab-pane label="全部帖子" name="ALL" />
    </el-tabs>

    <div v-loading="loading" class="card-list">
      <el-empty v-if="!loading && tweetList.length === 0" description="当前分类下暂无帖子" />

      <el-card v-for="item in tweetList" :key="item.id" class="audit-card" shadow="hover">
        <div class="card-header">
          <div class="author-meta">
            <span class="author-name">{{ item.authorName || '匿名用户' }}</span>
            <el-tag v-if="item.barName" size="small" type="info">{{ item.barName }}</el-tag>
            <span class="post-time">{{ formatTime(item.createdAt) }}</span>
          </div>
          <div class="tag-group">
            <el-tag :type="getStatusTagType(item.auditStatus)" size="small">
              {{ getStatusText(item.auditStatus) }}
            </el-tag>
            <el-tag v-if="item.isViolation" type="danger" effect="dark" size="small">
              违规已隐藏
            </el-tag>
          </div>
        </div>

        <div class="content-box">
          <div class="content-text">{{ item.content || '（无文字内容）' }}</div>
          <div v-if="item.imageUrl" class="content-img">
            <el-image
              :src="item.imageUrl"
              :preview-src-list="[item.imageUrl]"
              fit="cover"
              class="thumb-img"
            />
          </div>
        </div>

        <div v-if="item.auditReason" class="reason-line">
          审核备注：{{ item.auditReason }}
        </div>

        <div class="card-footer">
          <span class="item-id">帖子 ID: #{{ item.id }}</span>
          <div class="action-btns">
            <el-button
              v-if="item.auditStatus !== 'APPROVED'"
              type="success"
              size="small"
              :loading="submittingId === item.id"
              @click="approveTweet(item)"
            >
              {{ item.auditStatus === 'PENDING' ? '通过展示' : '重新审核：恢复展示' }}
            </el-button>

            <el-button
              v-if="item.auditStatus !== 'REJECTED'"
              type="danger"
              size="small"
              :loading="submittingId === item.id"
              @click="rejectTweet(item)"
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
        @current-change="fetchAuditTweets"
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

interface AuditTweet {
  id: number
  barId: number
  barName?: string
  authorName: string
  content: string
  imageUrl?: string
  auditStatus: AuditStatus
  isViolation: boolean
  auditReason?: string
  createdAt?: string
}

const router = useRouter()
const activeTab = ref<AuditStatus | 'ALL'>('PENDING')
const tweetList = ref<AuditTweet[]>([])
const loading = ref(false)
const submittingId = ref<number | null>(null)
const currentPage = ref(1)
const pageSize = 10
const total = ref(0)

const fetchAuditTweets = async () => {
  loading.value = true
  try {
    const params: Record<string, any> = {
      page: currentPage.value,
      size: pageSize
    }
    if (activeTab.value !== 'ALL') {
      params.status = activeTab.value
    }
    const res = await request.get('/api/audit/tweets', { params })
    if (res.data.code === 200) {
      const data = res.data.data
      if (Array.isArray(data)) {
        tweetList.value = data
        total.value = data.length
      } else {
        tweetList.value = data.records || data.list || []
        total.value = data.total ?? tweetList.value.length
      }
    }
  } catch (error) {
    ElMessage.error('加载帖子审核列表失败')
  } finally {
    loading.value = false
  }
}

const handleTabChange = () => {
  currentPage.value = 1
  fetchAuditTweets()
}

const approveTweet = async (item: AuditTweet) => {
  try {
    submittingId.value = item.id
    const res = await request.post(`/api/audit/tweets/${item.id}/review`, {
      auditStatus: 'APPROVED',
      isViolation: false,
      reason: ''
    })
    if (res.data.code === 200) {
      ElMessage.success('审核通过，帖子已允许展示')
      await fetchAuditTweets()
    } else {
      ElMessage.error(res.data.message || '操作失败')
    }
  } catch (error) {
    ElMessage.error('提交审核失败')
  } finally {
    submittingId.value = null
  }
}

const rejectTweet = async (item: AuditTweet) => {
  const tip =
    item.auditStatus === 'APPROVED'
      ? '该帖子目前已公开展示。判定违规后将隐藏该帖子，并连同其下所有评论一并隐藏。请输入违规原因（可选）：'
      : '确定判定该帖子违规并驳回吗？请输入违规原因（可选）：'

  try {
    const { value: reason } = await ElMessageBox.prompt(tip, '判定违规', {
      confirmButtonText: '确认违规并隐藏',
      cancelButtonText: '取消',
      inputPlaceholder: '如：涉黄、广告引流、敏感词等',
      type: 'warning'
    })

    submittingId.value = item.id
    const res = await request.post(`/api/audit/tweets/${item.id}/review`, {
      auditStatus: 'REJECTED',
      isViolation: true,
      reason: reason || ''
    })
    if (res.data.code === 200) {
      ElMessage.success(
        item.auditStatus === 'APPROVED'
          ? '已判定违规，该帖子及其关联评论已同步隐藏'
          : '已驳回该违规帖子'
      )
      await fetchAuditTweets()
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
  fetchAuditTweets()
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
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.author-meta {
  display: flex;
  align-items: center;
  gap: 10px;
}
.author-name {
  font-weight: bold;
  color: #409EFF;
}
.post-time {
  font-size: 12px;
  color: #909399;
}
.tag-group {
  display: flex;
  gap: 8px;
}
.content-box {
  background: #fafafa;
  padding: 12px 14px;
  border-radius: 8px;
  margin-bottom: 12px;
}
.content-text {
  font-size: 15px;
  color: #303133;
  line-height: 1.6;
  white-space: pre-wrap;
}
.content-img {
  margin-top: 10px;
}
.thumb-img {
  width: 120px;
  height: 120px;
  border-radius: 6px;
  border: 1px solid #ebeef5;
}
.reason-line {
  font-size: 12px;
  color: #f56c6c;
  margin-bottom: 10px;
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
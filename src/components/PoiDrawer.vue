<!-- src/components/PoiDrawer.vue -->
<template>
  <el-drawer :model-value="visible" @update:model-value="$emit('update:visible',$event)" direction="btt" size="85%" :with-header="false" class="tweet-drawer" @open="onDrawerOpen">
    <div v-if="poi" class="drawer-header">
      <h3>{{ poi.name }} 的树洞</h3>
      <el-button link @click="$emit('update:visible', false)">关闭</el-button>
    </div>

    <div class="tweet-list-wrapper">
      <el-scrollbar>
        

        <el-divider style="margin: 15px 0;"></el-divider>

        <!-- 推文列表区域 -->
        <div v-for="tweet in tweetList" :key="tweet.id" class="tweet-item">
          <TweetItem :tweet="tweet" />
        </div>
        
        <!-- 分页加载更多 -->
        <div class="load-more-box" v-if="tweetList.length > 0">
          <el-button v-if="hasMore" type="info" plain round @click="loadMore" :loading="isLoadingMore">加载更多</el-button>
          <span v-else class="no-more">没有更多树洞了~</span>
        </div>
        
        <div v-if="tweetList.length === 0 && !isLoadingMore" class="empty-state">
          这里还没有树洞哦，快来发第一条吧！
        </div>

        <!-- 发布新树洞 -->
        <div class="post-tweet-box" v-if="poi">
          
          <!-- 🌟 恢复正常的文本输入区 -->
          <el-input 
            v-model="newTweetContent" 
            type="textarea" 
            :rows="3" 
            placeholder="在这里写下新的树洞故事..." 
            resize="none"
            :disabled="isPublishing"
          />
          
          <!-- 🌟 发帖图片上传区 (可选) -->
          <div class="upload-area" style="margin-top: 10px;">
            <el-upload
              v-if="!newTweetImageUrl"
              class="img-uploader"
              action=""
              :http-request="uploadToThirdParty"
              :show-file-list="false"
              accept="image/*"
            >
              <el-button size="small" type="primary" plain icon="Picture" :loading="isUploading">
                {{ isUploading ? '图片上传中...' : '添加配图' }}
              </el-button>
            </el-upload>
            <div v-else class="img-preview">
              <img :src="newTweetImageUrl" />
              <el-button type="danger" circle icon="Delete" size="small" class="del-btn" @click="newTweetImageUrl = ''" />
            </div>
          </div>

          <div class="post-actions">
            <span class="current-identity">当前身份: {{ userStore.anonymousName || userStore.userInfo?.displayName || '匿名用户' }}</span>
            <!-- 🌟 核心修改：仅在正在上传或正在发布时禁用按钮 -->
            <el-button 
              type="primary" 
              size="small" 
              @click="publishTweet" 
              :loading="isPublishing" 
              :disabled="isUploading">
              发布树洞
            </el-button>
          </div>
        </div>

      </el-scrollbar>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import TweetItem from './TweetItem.vue'
import request from '../utils/request'
import { useUserStore } from '../stores/user'

let thirdPartyConfig = { url: '', token: '' }
const props = defineProps<{ visible: boolean, poi: any }>()
defineEmits<{ (e: 'update:visible', val: boolean): void }>()

const userStore = useUserStore()
const tweetList = ref<any[]>([])
const newTweetContent = ref('')
const newTweetImageUrl = ref('')
const isPublishing = ref(false)
const isUploading = ref(false)

const currentPage = ref(1)
const pageSize = 10
const hasMore = ref(true)
const isLoadingMore = ref(false)

const uploadToThirdParty = async (options: any) => {
  isUploading.value = true
  const formData = new FormData()
  
  // 1. 聚合图床要求文件字段必须叫 'file'
  formData.append('file', options.file) 

  try {
    if (!thirdPartyConfig.url) {
      const res = await fetch('/config.json')
      const configData = await res.json()
      // 提取你在 public/config.json 中配置的聚合图床信息
      thirdPartyConfig.url = configData.superbedUploadUrl || 'https://api.superbed.cn/upload'
      thirdPartyConfig.token = configData.superbedToken || ''
    }

    if (!thirdPartyConfig.token) {
      throw new Error('未在 config.json 中配置聚合图床的 Token')
    }

    // 🌟🌟🌟 最核心的修改：聚合图床要求把 token 放在 FormData 里，决不能放在 Headers 里！
    formData.append('token', thirdPartyConfig.token)

    // 🌟 发起上传请求：注意这里没有任何 Headers 参数！干净利落！
    const res = await axios.post(thirdPartyConfig.url, formData)
    
    // 解析聚合图床的响应：err 为 0 表示成功，url 是外链
    if (res.data && res.data.err === 0 && res.data.url) {
      newTweetImageUrl.value = res.data.url
      options.onSuccess(res.data)
      ElMessage.success('配图上传成功')
    } else {
      throw new Error(res.data?.msg || '图床返回异常')
    }
  } catch (error: any) {
    console.error(error)
    ElMessage.error(error.message.includes('未在 config.json') ? error.message : '图片上传失败，请检查网络或图床 Token 是否正确')
    options.onError(error)
  } finally {
    isUploading.value = false
  }
}

const onDrawerOpen = async () => {
  if (props.poi) {
    newTweetContent.value = ''
    newTweetImageUrl.value = ''
    currentPage.value = 1
    hasMore.value = true
    tweetList.value = []
    await fetchTweetsForPoi(props.poi.id)
  }
}

const fetchTweetsForPoi = async (poiId: number, isLoadMore = false) => {
  try {
    isLoadingMore.value = true
    const res = await request.get(`/api/tweets?poiId=${poiId}&page=${currentPage.value}&size=${pageSize}`)
    if (res.data.code === 200) {
      const newData = res.data.data
      if (newData.length < pageSize) hasMore.value = false
      if (isLoadMore) {
        tweetList.value.push(...newData)
      } else {
        tweetList.value = newData
      }
    }
  } catch (error) {
    ElMessage.error('加载树洞失败')
  } finally {
    isLoadingMore.value = false
  }
}

const loadMore = () => {
  if (!hasMore.value) return
  currentPage.value++
  fetchTweetsForPoi(props.poi.id, true)
}

const publishTweet = async () => {
  // 🌟 去掉强制图片的校验，只判断是不是都为空
  if (!newTweetContent.value.trim() && !newTweetImageUrl.value) {
    return ElMessage.warning('内容或配图不能都为空')
  }
  
  try {
    isPublishing.value = true
    const res = await request.post(`/api/tweets`, {
      barId: props.poi.id,
      content: newTweetContent.value,
      imageUrl: newTweetImageUrl.value,
      authorName: userStore.anonymousName || userStore.userInfo?.displayName || '匿名用户'
    })
    if (res.data.code === 200) {
      ElMessage.success('发布成功！')
      newTweetContent.value = ''
      newTweetImageUrl.value = ''
      currentPage.value = 1
      hasMore.value = true
      await fetchTweetsForPoi(props.poi.id, false)
    }
  } catch (error) {
    ElMessage.error('发布失败')
  } finally {
    isPublishing.value = false
  }
}
</script>

<style scoped>
:deep(.el-drawer__body) { padding: 0; display: flex; flex-direction: column; background-color: #f5f7fa; }
.drawer-header { display: flex; justify-content: space-between; align-items: center; padding: 15px 20px; background: #fff; border-bottom: 1px solid #ebeef5; }
.drawer-header h3 { margin: 0; color: #303133; }
.tweet-list-wrapper { flex: 1; padding: 15px; overflow: hidden; }
.post-tweet-box { background: #fff; padding: 15px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
.upload-area { min-height: 40px; }
.img-preview { position: relative; display: inline-block; margin-top: 10px; }
.img-preview img { width: 100px; height: 100px; object-fit: cover; border-radius: 8px; border: 1px solid #dcdfe6; }
.img-preview .del-btn { position: absolute; top: -10px; right: -10px; transform: scale(0.8); }
.post-actions { display: flex; justify-content: space-between; align-items: center; margin-top: 15px; }
.current-identity { font-size: 12px; color: #909399; }
.tweet-item { margin-bottom: 15px; }
.load-more-box { text-align: center; padding: 15px 0; margin-bottom: 30px;}
.no-more { font-size: 13px; color: #c0c4cc; }
.empty-state { text-align: center; color: #909399; padding: 40px 0; }
</style>
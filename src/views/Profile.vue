<!-- src/views/Profile.vue -->
<template>
  <div class="profile-container">
    <div class="profile-card">
      <h2>个人中心</h2>

      <div v-if="userStore.userInfo" class="user-info">
        <div class="avatar-section">
          <img :src="userStore.userInfo.avatar || 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'" class="avatar" />
        </div>

        <div class="info-list">
          <div class="info-item">
            <span class="label">昵称：</span>
            <span class="value">{{ userStore.userInfo.displayName || '未设置' }}</span>
          </div>
          <div class="info-item">
            <span class="label">账号：</span>
            <span class="value">{{ userStore.userInfo.username }}</span>
          </div>
          <div class="info-item">
            <span class="label">邮箱：</span>
            <span class="value">{{ userStore.userInfo.email || '未绑定' }}</span>
          </div>

          <div class="info-item">
            <span class="label">匿名昵称：</span>
            <div class="edit-box" v-if="isEditing">
              <el-input v-model="editNameInput" size="small" placeholder="请输入匿名昵称" style="width: 150px; margin-right: 10px;" />
              <el-button type="primary" size="small" @click="saveAnonymousName">保存</el-button>
              <el-button size="small" @click="isEditing = false">取消</el-button>
            </div>
            <div v-else>
              <span class="value" style="margin-right: 10px;">
                {{ userStore.anonymousName || '暂无' }}
              </span>
              <el-button link type="primary" size="small" @click="startEdit">设置</el-button>
            </div>
          </div>
        </div>

        <div class="action-buttons">
          <!-- 🌟 直接触发打开本地弹窗的方法 -->
          <el-button type="success" @click="openUpdateDialog">修改资料 / 密码</el-button>
          <el-button @click="handleLogout">退出登录</el-button>
          <el-button type="danger" @click="handleDelete">注销账号</el-button>
        </div>
      </div>

      <div v-else class="loading">
        加载中...
      </div>
    </div>

    <!-- 弹窗：通过 openUpdateDialog 唤起 -->
    <el-dialog v-model="showUpdateDialog" title="修改账户名 / 密码" width="400px">
      <el-form :model="updateForm" label-width="85px">
        <el-form-item label="新账户名">
          <el-input v-model="updateForm.newUsername" placeholder="请输入新账户名(登录用)" />
          <div style="font-size: 12px; color: #E6A23C; line-height: 1.2; margin-top: 5px;">
            注意：修改账户名后，下次登录必须使用新账户名。
          </div>
        </el-form-item>
        <el-form-item label="显示昵称">
          <el-input v-model="updateForm.newDisplayName" placeholder="请输入新昵称" />
        </el-form-item>
        <el-form-item label="新密码">
          <el-input v-model="updateForm.password" type="password" show-password placeholder="不修改密码请留空" />
        </el-form-item>
        <el-form-item label="确认密码" v-if="updateForm.password">
          <el-input v-model="updateForm.confirmPassword" type="password" show-password placeholder="请再次输入新密码" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showUpdateDialog = false">取消</el-button>
          <el-button type="primary" @click="submitUpdateAccount" :loading="isUpdating">
            确认修改
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<!-- <script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request'
import { useUserStore } from '../stores/user'
import { ElMessage, ElMessageBox } from 'element-plus'

const userStore = useUserStore()
const router = useRouter()

const isEditing = ref(false)
const editNameInput = ref('')

const showUpdateDialog = ref(false)
const isUpdating = ref(false)
const updateForm = ref({
  newUsername: '',
  newDisplayName: '',
  password: '',
  confirmPassword: ''
})

onMounted(async () => {
  await userStore.fetchUser()
})

// 🌟 打开本地修改资料弹窗
const openUpdateDialog = () => {
  updateForm.value = {
    newUsername: userStore.userInfo?.username || '',
    newDisplayName: userStore.userInfo?.displayName || '',
    password: '',
    confirmPassword: ''
  }
  showUpdateDialog.value = true
}

// API 模式下的提交逻辑
const submitUpdateAccount = async () => {
  if (!updateForm.value.newUsername?.trim()) {
    ElMessage.warning('账户名不能为空')
    return
  }
  if (updateForm.value.password && updateForm.value.password !== updateForm.value.confirmPassword) {
    ElMessage.error('两次输入的密码不一致！')
    return
  }

  try {
    isUpdating.value = true
    const res: any = await request.put('/api/user/account', {
      newUsername: updateForm.value.newUsername,
      newDisplayName: updateForm.value.newDisplayName,
      password: updateForm.value.password
    })

    const data = res.data ? res.data : res

    if (data.code === 200) {
      ElMessage.success('资料修改成功，正在注销当前会话...')
      showUpdateDialog.value = false
      userStore.clearUser()

      const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      const casdoorBaseUrl = isDev ? 'http://localhost:8000' : ''

      fetch(`${casdoorBaseUrl}/api/logout`, { mode: 'no-cors' }).finally(() => {
        router.push('/login')
      })
    } else {
      ElMessage.error(data.message || '修改失败')
    }
  } catch (error: any) {
    const errorMsg = error.response?.data?.message || error.message || '网络或服务器异常'
    ElMessage.error('修改异常: ' + errorMsg)
  } finally {
    isUpdating.value = false
  }
}

const startEdit = () => {
  editNameInput.value = userStore.anonymousName
  isEditing.value = true
}

const saveAnonymousName = () => {
  if (editNameInput.value.length > 20) {
    ElMessage.warning('匿名昵称过长')
    return
  }
  userStore.setAnonymousName(editNameInput.value)
  isEditing.value = false
  ElMessage.success('匿名昵称已生效 (刷新后失效)')
}

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出当前账号吗？', '提示', { type: 'warning' })
    userStore.clearUser()
    ElMessage.success('已退出')

    const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    const casdoorBaseUrl = isDev ? 'http://localhost:8000' : ''

    fetch(`${casdoorBaseUrl}/api/logout`, { mode: 'no-cors' }).finally(() => {
      router.push('/login')
    })
  } catch (e) { }
}

const handleDelete = async () => {
  try {
    await ElMessageBox.confirm('注销账号不可恢复！确定吗？', '严重警告', { type: 'error' })
    await request.delete('/api/user/casdoor')
    await request.delete('/api/user/local')

    localStorage.removeItem(`anon_${userStore.userInfo.username}`)

    ElMessage.success('账号已注销')
    userStore.clearUser()
    router.push('/login')
  } catch (error: any) {
    if (error !== 'cancel') ElMessage.error('注销异常')
  }
}
</script> -->

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request'
import { useUserStore } from '../stores/user'
import { casdoorServerUrl } from '../casdoor'
import { ElMessage, ElMessageBox } from 'element-plus'

const userStore = useUserStore()
const router = useRouter()

const isEditing = ref(false)
const editNameInput = ref('')

const showUpdateDialog = ref(false)
const isUpdating = ref(false)
const updateForm = ref({
  newUsername: '',
  newDisplayName: '',
  password: '',
  confirmPassword: ''
})

onMounted(async () => {
  await userStore.fetchUser()
})

// 统一清理本地状态并注销 Casdoor 会话
const logoutCasdoorAndRedirect = () => {
  userStore.clearUser()
  fetch(`${casdoorServerUrl}/api/logout`, { mode: 'no-cors' }).finally(() => {
    router.push('/login')
  })
}

const openUpdateDialog = () => {
  updateForm.value = {
    newUsername: userStore.userInfo?.username || '',
    newDisplayName: userStore.userInfo?.displayName || '',
    password: '',
    confirmPassword: ''
  }
  showUpdateDialog.value = true
}

const submitUpdateAccount = async () => {
  if (!updateForm.value.newUsername?.trim()) {
    ElMessage.warning('账户名不能为空')
    return
  }
  if (updateForm.value.password && updateForm.value.password !== updateForm.value.confirmPassword) {
    ElMessage.error('两次输入的密码不一致！')
    return
  }

  try {
    isUpdating.value = true
    const res = await request.put('/api/user/account', {
      newUsername: updateForm.value.newUsername,
      newDisplayName: updateForm.value.newDisplayName,
      password: updateForm.value.password
    })

    if (res.data?.code === 200) {
      ElMessage.success('资料修改成功，正在注销当前会话...')
      showUpdateDialog.value = false
      logoutCasdoorAndRedirect()
    } else {
      ElMessage.error(res.data?.message || '修改失败')
    }
  } catch (error: any) {
    const errorMsg = error.response?.data?.message || error.message || '网络或服务器异常'
    ElMessage.error('修改异常: ' + errorMsg)
  } finally {
    isUpdating.value = false
  }
}

const startEdit = () => {
  editNameInput.value = userStore.anonymousName
  isEditing.value = true
}

const saveAnonymousName = () => {
  if (editNameInput.value.length > 20) {
    ElMessage.warning('匿名昵称过长')
    return
  }
  userStore.setAnonymousName(editNameInput.value)
  isEditing.value = false
  ElMessage.success('匿名昵称已生效 (刷新后失效)')
}

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出当前账号吗？', '提示', { type: 'warning' })
    ElMessage.success('已退出')
    logoutCasdoorAndRedirect()
  } catch (e) {}
}

const handleDelete = async () => {
  try {
    await ElMessageBox.confirm('注销账号不可恢复！确定吗？', '严重警告', { type: 'error' })
    await request.delete('/api/user/casdoor')
    await request.delete('/api/user/local')

    ElMessage.success('账号已注销')
    userStore.clearUser()
    router.push('/login')
  } catch (error: any) {
    if (error !== 'cancel') ElMessage.error('注销异常')
  }
}
</script>

<style scoped>
.profile-container { display: flex; justify-content: center; padding: 40px 20px; }
.profile-card { background: #fff; width: 100%; max-width: 500px; border-radius: 12px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1); padding: 30px; }
.profile-card h2 { text-align: center; margin-bottom: 24px; color: #333; }
.avatar-section { text-align: center; margin-bottom: 20px; }
.avatar { width: 80px; height: 80px; border-radius: 50%; border: 2px solid #eee; object-fit: cover; }
.info-list { margin-bottom: 30px; }
.info-item { display: flex; justify-content: space-between; align-items: center; padding: 15px 0; border-bottom: 1px solid #f0f0f0; }
.label { color: #666; min-width: 80px; }
.value { font-weight: 500; color: #333; }
.edit-box { display: flex; align-items: center; }
.loading { text-align: center; color: #999; padding: 20px 0; }
.action-buttons { display: flex; gap: 15px; justify-content: center; margin-top: 20px; }
</style>
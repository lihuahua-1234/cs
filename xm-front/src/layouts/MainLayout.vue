<template>
  <div class="main-layout">
    <el-container>
      <!-- 侧边栏 -->
      <el-aside width="220px">
        <div class="logo">
          <el-icon><Platform /></el-icon>
          <span>中台管理系统</span>
        </div>
        <el-menu
          :default-active="activeMenu"
          background-color="#304156"
          text-color="#bfcbd9"
          active-text-color="#409EFF"
        >
          <el-menu-item index="user" @click="handleMenuChange('user')">
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </el-menu-item>
          <el-menu-item index="finance" @click="handleMenuChange('finance')">
            <el-icon><Money /></el-icon>
            <span>财务管理</span>
          </el-menu-item>
          <el-menu-item index="team" @click="handleMenuChange('team')">
            <el-icon><Wallet /></el-icon>
            <span>团队记账</span>
          </el-menu-item>
        </el-menu>
      </el-aside>

      <!-- 主内容区 -->
      <el-container>
        <el-header>
          <div class="header-title">{{ headerTitle }}</div>
          <div class="header-right">
            <div class="user-info" v-if="userInfo">
              <el-avatar :size="32" icon="User" />
              <span class="user-name">{{ userInfo.name }}</span>
              <el-dropdown @command="handleCommand">
                <el-icon class="dropdown-icon"><ArrowDown /></el-icon>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="logout">退出登录</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
        </el-header>
        <el-main>
          <router-view v-model:activeMenu="activeMenu" />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { logout } from '@/api/auth'

const router = useRouter()
const activeMenu = ref('user')

interface UserInfo {
  name: string
  email: string
  role: string
}

const userInfo = ref<UserInfo | null>(null)

const headerTitle = computed(() => {
  return activeMenu.value === 'user' ? '用户管理' : activeMenu.value === 'finance' ? '财务管理' : '团队记账'
})

const handleMenuChange = (menu: string) => {
  activeMenu.value = menu
}

const handleCommand = async (command: string) => {
  if (command === 'logout') {
    try {
      await logout()
    } catch (e) {
      // 忽略注销 API 错误，直接清除本地状态
    }
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    ElMessage.success('已退出登录')
    router.push('/login')
  }
}

// 加载用户信息
onMounted(() => {
  const stored = localStorage.getItem('userInfo')
  if (stored) {
    try {
      userInfo.value = JSON.parse(stored)
    } catch (e) {
      console.error('解析用户信息失败:', e)
    }
  }
})
</script>

<style scoped>
.main-layout {
  height: 100vh;
  width: 100%;
}

.el-container {
  height: 100%;
}

.el-aside {
  background-color: #304156;
  color: #fff;
}

.logo {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60px;
  font-size: 18px;
  font-weight: bold;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo .el-icon {
  margin-right: 10px;
  font-size: 24px;
}

.el-menu {
  border-right: none;
}

.el-header {
  background-color: #fff;
  border-bottom: 1px solid #e6e6e6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.header-title {
  font-size: 18px;
  font-weight: 500;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-name {
  font-size: 14px;
  color: #666;
}

.dropdown-icon {
  cursor: pointer;
  font-size: 14px;
  color: #666;
}

.el-main {
  background-color: #f0f2f5;
  padding: 20px;
}
</style>

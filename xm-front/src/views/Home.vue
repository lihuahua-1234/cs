<template>
  <div>
    <UserManagement v-if="activeMenu === 'user'" />
    <FinanceManagement v-else-if="activeMenu === 'finance'" />
    <TeamManagement v-else-if="activeMenu === 'team'" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, defineModel } from 'vue'
import { useRoute } from 'vue-router'
import UserManagement from '@/components/UserManagement.vue'
import FinanceManagement from '@/components/FinanceManagement.vue'
import TeamManagement from '@/components/TeamManagement.vue'

const route = useRoute()

// 使用 defineModel 支持 v-model:activeMenu
const activeMenu = defineModel<string>('activeMenu', { default: 'user' })

// 监听路由 query 参数来切换菜单
watch(() => route.query.menu, (menu) => {
  if (menu === 'finance') {
    activeMenu.value = 'finance'
  } else if (menu === 'team') {
    activeMenu.value = 'team'
  } else {
    activeMenu.value = 'user'
  }
}, { immediate: true })
</script>

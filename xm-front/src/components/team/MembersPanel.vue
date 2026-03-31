<template>
  <div class="members-panel">
    <div class="panel-header">
      <span>项目成员</span>
      <el-button type="primary" size="small" @click="handleAddMember">
        <el-icon><Plus /></el-icon>
        添加成员
      </el-button>
    </div>

    <el-table v-loading="loading" :data="members" style="width: 100%">
      <el-table-column prop="name" label="姓名" />
      <el-table-column prop="email" label="邮箱" />
      <el-table-column prop="phone" label="手机号" />
      <el-table-column label="角色" width="100">
        <template #default="{ row }">
          <el-tag :type="row.role === 'admin' ? 'danger' : 'primary'">
            {{ row.role === 'admin' ? '管理员' : '成员' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="joinedAt" label="加入日期" width="120">
        <template #default="{ row }">
          {{ formatDate(row.joinedAt) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="handleEditMember(row)">编辑</el-button>
          <el-button
            v-if="row.role !== 'admin'"
            size="small"
            type="danger"
            @click="handleDeleteMember(row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 添加/编辑成员对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingMember ? '编辑成员' : '添加成员'"
      width="400px"
    >
      <el-form ref="memberFormRef" :model="memberForm" :rules="memberRules" label-width="70px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="memberForm.name" placeholder="成员姓名" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="memberForm.email" placeholder="邮箱（可选）" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="memberForm.phone" placeholder="手机号（可选）" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="memberForm.role" placeholder="请选择角色">
            <el-option label="管理员" value="admin" />
            <el-option label="成员" value="member" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { getMemberList, addMember, updateMember, deleteMember, type ProjectMember } from '@/api/team-member'

const props = defineProps<{
  projectId: string
}>()

const loading = ref(false)
const members = ref<ProjectMember[]>([])
const dialogVisible = ref(false)
const editingMember = ref<ProjectMember | null>(null)
const submitting = ref(false)
const memberFormRef = ref<FormInstance>()

const memberForm = reactive({
  name: '',
  email: '',
  phone: '',
  role: 'member',
})

const memberRules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
}

const formatDate = (date?: string) => {
  if (!date) return ''
  return new Date(date).toLocaleDateString('zh-CN')
}

const loadMembers = async () => {
  loading.value = true
  try {
    console.log('加载成员 - projectId:', props.projectId)
    const res = await getMemberList(props.projectId)
    members.value = res.data
    console.log('加载成员成功:', members.value.length, '人')
  } catch (e) {
    console.error('加载成员失败:', e)
  } finally {
    loading.value = false
  }
}

const handleAddMember = () => {
  editingMember.value = null
  memberForm.name = ''
  memberForm.email = ''
  memberForm.phone = ''
  memberForm.role = 'member'
  dialogVisible.value = true
}

const handleEditMember = (member: ProjectMember) => {
  editingMember.value = member
  memberForm.name = member.name
  memberForm.email = member.email || ''
  memberForm.phone = member.phone || ''
  memberForm.role = member.role
  dialogVisible.value = true
}

const handleDeleteMember = async (member: ProjectMember) => {
  try {
    await ElMessageBox.confirm(`确定要删除成员 "${member.name}" 吗？`, '警告', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await deleteMember(member._id!)
    ElMessage.success('成员已删除')
    loadMembers()
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}

const handleSubmit = async () => {
  if (!memberFormRef.value) return
  await memberFormRef.value.validate(async (valid) => {
    if (!valid) return

    // 验证 projectId
    if (!props.projectId) {
      ElMessage.error('缺少项目 ID，请重新选择项目')
      return
    }

    submitting.value = true
    try {
      const payload = { ...memberForm, projectId: props.projectId }
      console.log('添加成员 - payload:', payload)
      console.log('添加成员 - projectId:', props.projectId)

      if (editingMember.value?._id) {
        await updateMember(editingMember.value._id, memberForm)
        ElMessage.success('成员更新成功')
      } else {
        await addMember(payload)
        ElMessage.success('成员添加成功')
      }
      dialogVisible.value = false
      loadMembers()
    } catch (e: any) {
      console.error('添加成员失败:', e)
      console.error('添加成员失败 - response:', e.response?.data)
      ElMessage.error(e.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

watch(() => props.projectId, () => {
  loadMembers()
})

onMounted(() => {
  loadMembers()
})
</script>

<style scoped>
.members-panel {
  padding: 10px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
</style>

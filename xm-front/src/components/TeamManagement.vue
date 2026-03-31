<template>
  <div class="team-management">
    <!-- 项目选择/列表 -->
    <el-card class="project-section" shadow="hover">
      <template #header>
        <div class="card-header">
          <span>项目列表</span>
          <el-button type="primary" size="small" @click="handleCreateProject">
            <el-icon><Plus /></el-icon>
            新建项目
          </el-button>
        </div>
      </template>

      <div v-loading="projectLoading" class="project-list">
        <el-empty v-if="!projectLoading && projects.length === 0" description="暂无项目，创建一个吧" />
        <div v-else class="project-cards">
          <el-card
            v-for="project in projects"
            :key="project._id"
            class="project-card"
            shadow="hover"
            @click="handleSelectProject(project)"
          >
            <div class="project-card-header">
              <div class="project-name">{{ project.name }}</div>
              <el-tag :type="project.status === 'active' ? 'success' : project.status === 'completed' ? 'warning' : 'info'">
                {{ project.status === 'active' ? '进行中' : project.status === 'completed' ? '已结束' : '已归档' }}
              </el-tag>
            </div>
            <div class="project-desc">{{ project.description || '暂无描述' }}</div>
            <div class="project-stats">
              <span><el-icon><User /></el-icon> {{ project.memberCount || 0 }} 人</span>
              <span><el-icon><Money /></el-icon> {{ project.transactionCount || 0 }} 笔</span>
              <span><el-icon><List /></el-icon> {{ project.categoryCount || 0 }} 分类</span>
            </div>
          </el-card>
        </div>
      </div>
    </el-card>

    <!-- 项目管理区域（选择项目后显示） -->
    <el-card v-if="currentProject" class="manage-section" shadow="hover">
      <template #header>
        <div class="card-header">
          <span>{{ currentProject.name }} - 项目管理</span>
          <div class="header-actions">
            <el-button size="small" @click="handleBackToProjects">返回列表</el-button>
            <el-button type="danger" size="small" @click="handleDeleteProject">删除项目</el-button>
          </div>
        </div>
      </template>

      <!-- Tab 切换 -->
      <el-tabs v-model="activeTab" type="border-card">
        <!-- 统计概览 -->
        <el-tab-pane label="统计概览" name="stats">
          <StatsPanel :projectId="currentProject._id!" />
        </el-tab-pane>

        <!-- 成员管理 -->
        <el-tab-pane label="成员管理" name="members">
          <MembersPanel :projectId="currentProject._id!" />
        </el-tab-pane>

        <!-- 分类管理 -->
        <el-tab-pane label="分类管理" name="categories">
          <CategoriesPanel :projectId="currentProject._id!" />
        </el-tab-pane>

        <!-- 账目管理 -->
        <el-tab-pane label="账目管理" name="transactions">
          <TransactionsPanel :projectId="currentProject._id!" />
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 创建/编辑项目对话框 -->
    <el-dialog
      v-model="projectDialogVisible"
      :title="editingProject ? '编辑项目' : '新建项目'"
      width="500px"
    >
      <el-form ref="projectFormRef" :model="projectForm" :rules="projectRules" label-width="80px">
        <el-form-item label="项目名称" prop="name">
          <el-input v-model="projectForm.name" placeholder="如：2024 团队旅游" />
        </el-form-item>
        <el-form-item label="项目描述" prop="description">
          <el-input v-model="projectForm.description" type="textarea" :rows="3" placeholder="项目描述（可选）" />
        </el-form-item>
        <el-form-item label="预算" prop="budget">
          <el-input-number v-model="projectForm.budget" :min="0" :precision="2" placeholder="可选" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="projectForm.status" placeholder="请选择状态">
            <el-option label="进行中" value="active" />
            <el-option label="已结束" value="completed" />
            <el-option label="已归档" value="archived" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="projectDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="projectSubmitting" @click="handleSubmitProject">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { getProjectList, getMyProjects, createProject, updateProject, deleteProject, type Project } from '@/api/team-project'
import StatsPanel from './team/StatsPanel.vue'
import MembersPanel from './team/MembersPanel.vue'
import CategoriesPanel from './team/CategoriesPanel.vue'
import TransactionsPanel from './team/TransactionsPanel.vue'

const projectLoading = ref(false)
const projects = ref<Project[]>([])
const currentProject = ref<Project | null>(null)
const activeTab = ref('stats')

// 项目对话框
const projectDialogVisible = ref(false)
const editingProject = ref<Project | null>(null)
const projectSubmitting = ref(false)
const projectFormRef = ref<FormInstance>()

const projectForm = reactive<Project>({
  name: '',
  description: '',
  status: 'active',
  budget: undefined,
})

const projectRules: FormRules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  status: [{ required: true, message: '请选择项目状态', trigger: 'change' }],
}

// 加载项目列表
const loadProjects = async () => {
  projectLoading.value = true
  try {
    const res = await getMyProjects()
    projects.value = res.data
  } catch (e) {
    console.error('加载项目失败:', e)
  } finally {
    projectLoading.value = false
  }
}

// 创建项目
const handleCreateProject = () => {
  editingProject.value = null
  projectForm.name = ''
  projectForm.description = ''
  projectForm.status = 'active'
  projectForm.budget = undefined
  projectDialogVisible.value = true
}

// 选择项目
const handleSelectProject = (project: Project) => {
  currentProject.value = project
}

// 返回列表
const handleBackToProjects = () => {
  currentProject.value = null
  activeTab.value = 'stats'
}

// 编辑项目
const handleEditProject = () => {
  if (!currentProject.value) return
  editingProject.value = currentProject.value
  projectForm.name = currentProject.value.name
  projectForm.description = currentProject.value.description || ''
  projectForm.status = currentProject.value.status
  projectForm.budget = currentProject.value.budget
  projectDialogVisible.value = true
}

// 提交项目
const handleSubmitProject = async () => {
  if (!projectFormRef.value) return
  await projectFormRef.value.validate(async (valid) => {
    if (!valid) return

    projectSubmitting.value = true
    try {
      if (editingProject.value?._id) {
        await updateProject(editingProject.value._id, projectForm)
        ElMessage.success('项目更新成功')
      } else {
        await createProject(projectForm)
        ElMessage.success('项目创建成功')
      }
      projectDialogVisible.value = false
      loadProjects()
    } catch (e: any) {
      ElMessage.error(e.message || '操作失败')
    } finally {
      projectSubmitting.value = false
    }
  })
}

// 删除项目
const handleDeleteProject = async () => {
  if (!currentProject.value) return
  try {
    await ElMessageBox.confirm('确定要删除此项目吗？这将同时删除所有成员、分类和账目数据。', '警告', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await deleteProject(currentProject.value._id!)
    ElMessage.success('项目已删除')
    currentProject.value = null
    loadProjects()
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}

onMounted(() => {
  loadProjects()
})
</script>

<style scoped>
.team-management {
  padding: 20px;
}

.project-section,
.manage-section {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.project-list {
  min-height: 200px;
}

.project-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.project-card {
  cursor: pointer;
  transition: transform 0.2s;
}

.project-card:hover {
  transform: translateY(-4px);
}

.project-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.project-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.project-desc {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-stats {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: #999;
}

.project-stats span {
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>

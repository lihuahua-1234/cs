<template>
  <div class="categories-panel">
    <div class="panel-header">
      <span>分类管理</span>
      <el-button type="primary" size="small" @click="handleAddCategory">
        <el-icon><Plus /></el-icon>
        添加分类
      </el-button>
    </div>

    <!-- 支出分类 -->
    <div class="category-section">
      <h4>支出分类</h4>
      <el-table v-loading="loading" :data="expenseCategories" style="width: 100%">
        <el-table-column label="颜色" width="60">
          <template #default="{ row }">
            <span class="color-dot" :style="{ backgroundColor: row.color }" />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="icon" label="图标" />
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag size="small" :type="row.type === 'expense' ? 'danger' : 'success'">
              {{ row.type === 'expense' ? '支出' : '收入' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button size="small" :disabled="row.isPreset" @click="handleEditCategory(row)">
              编辑
            </el-button>
            <el-button
              size="small"
              type="danger"
              :disabled="row.isPreset"
              @click="handleDeleteCategory(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 收入分类 -->
    <div class="category-section" style="margin-top: 20px;">
      <h4>收入分类</h4>
      <el-table v-loading="loading" :data="incomeCategories" style="width: 100%">
        <el-table-column label="颜色" width="60">
          <template #default="{ row }">
            <span class="color-dot" :style="{ backgroundColor: row.color }" />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="icon" label="图标" />
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag size="small" :type="row.type === 'expense' ? 'danger' : 'success'">
              {{ row.type === 'expense' ? '支出' : '收入' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button size="small" :disabled="row.isPreset" @click="handleEditCategory(row)">
              编辑
            </el-button>
            <el-button
              size="small"
              type="danger"
              :disabled="row.isPreset"
              @click="handleDeleteCategory(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 添加/编辑分类对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingCategory ? '编辑分类' : '添加分类'"
      width="400px"
    >
      <el-form ref="categoryFormRef" :model="categoryForm" :rules="categoryRules" label-width="70px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="categoryForm.name" placeholder="分类名称" />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="categoryForm.type" placeholder="请选择类型">
            <el-option label="支出" value="expense" />
            <el-option label="收入" value="income" />
          </el-select>
        </el-form-item>
        <el-form-item label="颜色" prop="color">
          <el-color-picker v-model="categoryForm.color" />
        </el-form-item>
        <el-form-item label="图标" prop="icon">
          <el-input v-model="categoryForm.icon" placeholder="图标名称（可选）" />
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
import { ref, reactive, onMounted, watch, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { getCategoryList, addCategory, updateCategory, deleteCategory, initPresetCategories, type Category } from '@/api/team-category'

const props = defineProps<{
  projectId: string
}>()

const loading = ref(false)
const categories = ref<Category[]>([])
const dialogVisible = ref(false)
const editingCategory = ref<Category | null>(null)
const submitting = ref(false)
const categoryFormRef = ref<FormInstance>()

const categoryForm = reactive({
  name: '',
  type: 'expense' as 'expense' | 'income',
  color: '#409EFF',
  icon: '',
})

const categoryRules: FormRules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
}

const expenseCategories = computed(() => categories.value.filter(c => c.type === 'expense'))
const incomeCategories = computed(() => categories.value.filter(c => c.type === 'income'))

const loadCategories = async () => {
  loading.value = true
  try {
    // 先尝试加载分类，如果为空则初始化预设分类
    let res = await getCategoryList(props.projectId)
    if (!res.data || res.data.length === 0) {
      await initPresetCategories(props.projectId)
      res = await getCategoryList(props.projectId)
    }
    categories.value = res.data
  } catch (e) {
    console.error('加载分类失败:', e)
  } finally {
    loading.value = false
  }
}

const handleAddCategory = () => {
  editingCategory.value = null
  categoryForm.name = ''
  categoryForm.type = 'expense'
  categoryForm.color = '#409EFF'
  categoryForm.icon = ''
  dialogVisible.value = true
}

const handleEditCategory = (category: Category) => {
  editingCategory.value = category
  categoryForm.name = category.name
  categoryForm.type = category.type
  categoryForm.color = category.color
  categoryForm.icon = category.icon || ''
  dialogVisible.value = true
}

const handleDeleteCategory = async (category: Category) => {
  try {
    await ElMessageBox.confirm(`确定要删除分类 "${category.name}" 吗？`, '警告', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await deleteCategory(category._id!)
    ElMessage.success('分类已删除')
    loadCategories()
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}

const handleSubmit = async () => {
  if (!categoryFormRef.value) return
  await categoryFormRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (editingCategory.value?._id) {
        await updateCategory(editingCategory.value._id, categoryForm)
        ElMessage.success('分类更新成功')
      } else {
        await addCategory({ ...categoryForm, projectId: props.projectId })
        ElMessage.success('分类添加成功')
      }
      dialogVisible.value = false
      loadCategories()
    } catch (e: any) {
      ElMessage.error(e.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

watch(() => props.projectId, () => {
  loadCategories()
})

onMounted(() => {
  loadCategories()
})
</script>

<style scoped>
.categories-panel {
  padding: 10px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.category-section h4 {
  margin-bottom: 12px;
  color: #333;
  font-size: 15px;
}

.color-dot {
  display: inline-block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
}
</style>

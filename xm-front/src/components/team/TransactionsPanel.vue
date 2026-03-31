<template>
  <div class="transactions-panel">
    <div class="panel-header">
      <span>账目管理</span>
      <el-button type="primary" size="small" @click="handleAddTransaction">
        <el-icon><Plus /></el-icon>
        记一笔
      </el-button>
    </div>

    <!-- 筛选条件 -->
    <el-form :inline="true" :model="filterForm" class="filter-form">
      <el-form-item label="类型">
        <el-select v-model="filterForm.type" placeholder="全部" clearable>
          <el-option label="支出" value="expense" />
          <el-option label="收入" value="income" />
        </el-select>
      </el-form-item>
      <el-form-item label="分类">
        <el-select v-model="filterForm.categoryId" placeholder="全部" clearable>
          <el-option
            v-for="cat in categories"
            :key="cat._id"
            :label="cat.name"
            :value="cat._id"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="loadTransactions">查询</el-button>
      </el-form-item>
    </el-form>

    <!-- 账目列表 -->
    <el-table v-loading="loading" :data="transactions" style="width: 100%">
      <el-table-column prop="date" label="日期" width="120">
        <template #default="{ row }">
          {{ formatDate(row.date) }}
        </template>
      </el-table-column>
      <el-table-column prop="description" label="描述" />
      <el-table-column label="分类" width="100">
        <template #default="{ row }">
          <el-tag size="small" :style="{ backgroundColor: row.categoryId?.color }">
            {{ row.categoryId?.name }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="70">
        <template #default="{ row }">
          <el-tag size="small" :type="row.type === 'expense' ? 'danger' : 'success'">
            {{ row.type === 'expense' ? '支出' : '收入' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="payerName" label="支付人" width="100" />
      <el-table-column label="金额" width="120" align="right">
        <template #default="{ row }">
          <span :class="row.type === 'expense' ? 'expense' : 'income'">
            {{ row.type === 'expense' ? '-' : '+' }}¥{{ row.amount.toFixed(2) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="handleEditTransaction(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="handleDeleteTransaction(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <el-pagination
      v-model:current-page="pagination.page"
      v-model:page-size="pagination.pageSize"
      :total="pagination.total"
      :page-sizes="[10, 20, 50, 100]"
      layout="total, sizes, prev, pager, next, jumper"
      @current-change="loadTransactions"
      @size-change="loadTransactions"
      style="margin-top: 20px; justify-content: flex-end;"
    />

    <!-- 添加/编辑账目对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingTransaction ? '编辑账目' : '记一笔'"
      width="600px"
    >
      <el-form ref="transactionFormRef" :model="transactionForm" :rules="transactionRules" label-width="90px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="类型" prop="type">
              <el-radio-group v-model="transactionForm.type">
                <el-radio label="expense">支出</el-radio>
                <el-radio label="income">收入</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="金额" prop="amount">
              <el-input-number v-model="transactionForm.amount" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="transactionForm.categoryId" placeholder="请选择分类" style="width: 100%">
            <el-option
              v-for="cat in filteredCategories"
              :key="cat._id"
              :label="cat.name"
              :value="cat._id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input v-model="transactionForm.description" placeholder="如：午餐、打车费" />
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="消费日期" prop="date">
              <el-date-picker
                v-model="transactionForm.date"
                type="date"
                placeholder="选择日期"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="支付人" prop="payerId">
              <el-select v-model="transactionForm.payerId" placeholder="选择支付人" style="width: 100%">
                <el-option
                  v-for="m in members"
                  :key="m._id"
                  :label="m.name"
                  :value="m._id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 分摊方式选择 -->
        <el-form-item label="分摊方式" prop="splitType">
          <el-radio-group v-model="transactionForm.splitType">
            <el-radio label="equal">均摊</el-radio>
            <el-radio label="fixed">指定金额</el-radio>
            <el-radio label="percent">按比例</el-radio>
            <el-radio label="single">一人承担</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 参与人选择 -->
        <el-form-item label="参与人" prop="participantIds">
          <el-checkbox-group v-model="transactionForm.participantIds">
            <el-checkbox
              v-for="m in members"
              :key="m._id"
              :label="m._id"
            >
              {{ m.name }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <!-- 分摊详情（根据分摊方式动态生成）-->
        <el-form-item label="分摊详情" v-if="transactionForm.splitType">
          <el-table :data="splitDetails" style="width: 100%" size="small">
            <el-table-column prop="memberName" label="成员" />
            <el-table-column label="分摊金额" width="150">
              <template #default="{ row, $index }">
                <el-input-number
                  v-if="transactionForm.splitType === 'fixed'"
                  v-model="row.amount"
                  :min="0"
                  :precision="2"
                  :step="1"
                  size="small"
                />
                <el-input-number
                  v-else-if="transactionForm.splitType === 'percent'"
                  v-model="row.percent"
                  :min="0"
                  :max="100"
                  :precision="2"
                  :step="1"
                  size="small"
                />
                <span v-else>¥{{ (transactionForm.amount / (splitDetails.length || 1)).toFixed(2) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="分摊比例" width="100" v-if="transactionForm.splitType === 'percent'">
              <template #default="{ row }">
                {{ row.percent }}%
              </template>
            </el-table-column>
          </el-table>
          <div v-if="transactionForm.splitType === 'fixed'" class="split-total">
            合计：¥{{ splitDetails.reduce((sum, item) => sum + item.amount, 0).toFixed(2) }}
            <span v-if="Math.abs(splitDetails.reduce((sum, item) => sum + item.amount, 0) - transactionForm.amount) > 0.01" class="error">
              （与金额不一致）
            </span>
          </div>
        </el-form-item>

        <el-form-item label="备注" prop="remark">
          <el-input v-model="transactionForm.remark" type="textarea" :rows="2" placeholder="备注（可选）" />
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
import {
  getTransactionList,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  type Transaction,
  type SplitDetail,
} from '@/api/team-transaction'
import { getCategoryList, type Category } from '@/api/team-category'
import { getMemberList, type ProjectMember } from '@/api/team-member'

const props = defineProps<{
  projectId: string
}>()

const loading = ref(false)
const transactions = ref<Transaction[]>([])
const categories = ref<Category[]>([])
const members = ref<ProjectMember[]>([])
const dialogVisible = ref(false)
const editingTransaction = ref<Transaction | null>(null)
const submitting = ref(false)
const transactionFormRef = ref<FormInstance>()

const filterForm = reactive({
  type: '',
  categoryId: '',
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
})

const transactionForm = reactive<Transaction>({
  projectId: props.projectId,
  type: 'expense',
  categoryId: '',
  amount: 0,
  description: '',
  date: new Date().toISOString(),
  payerId: '',
  payerName: '',
  participantIds: [],
  splitType: 'equal',
  splitDetails: [],
  remark: '',
})

const transactionRules: FormRules = {
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }],
  amount: [{ required: true, message: '请输入金额', trigger: 'blur' }],
  description: [{ required: true, message: '请输入描述', trigger: 'blur' }],
  payerId: [{ required: true, message: '请选择支付人', trigger: 'change' }],
}

const filteredCategories = computed(() => {
  if (transactionForm.type === 'income') {
    return categories.value.filter(c => c.type === 'income')
  }
  return categories.value.filter(c => c.type === 'expense')
})

const splitDetails = ref<SplitDetail[]>([])

const formatDate = (date?: string) => {
  if (!date) return ''
  return new Date(date).toLocaleDateString('zh-CN')
}

// 更新分摊详情
const updateSplitDetails = () => {
  if (!transactionForm.participantIds.length) {
    splitDetails.value = []
    return
  }

  const selectedMembers = members.value.filter(m =>
    transactionForm.participantIds.includes(m._id!)
  )

  if (transactionForm.splitType === 'equal' || transactionForm.splitType === 'single') {
    splitDetails.value = selectedMembers.map(m => ({
      memberId: m._id!,
      memberName: m.name,
      amount: transactionForm.splitType === 'single'
        ? transactionForm.amount
        : transactionForm.amount / selectedMembers.length,
    }))
  } else if (transactionForm.splitType === 'fixed') {
    // 保持现有值，只添加新成员
    const existingIds = splitDetails.value.map(d => d.memberId)
    selectedMembers.forEach(m => {
      if (!existingIds.includes(m._id!)) {
        splitDetails.value.push({
          memberId: m._id!,
          memberName: m.name,
          amount: 0,
        })
      }
    })
    splitDetails.value = splitDetails.value.filter(d =>
      selectedMembers.some(m => m._id === d.memberId)
    )
  } else if (transactionForm.splitType === 'percent') {
    const percentPerPerson = Math.floor(100 / selectedMembers.length)
    splitDetails.value = selectedMembers.map(m => ({
      memberId: m._id!,
      memberName: m.name,
      percent: percentPerPerson,
      amount: 0,
    }))
  }
}

const loadTransactions = async () => {
  loading.value = true
  try {
    const res = await getTransactionList({
      projectId: props.projectId,
      page: pagination.page,
      pageSize: pagination.pageSize,
      type: filterForm.type || undefined,
      categoryId: filterForm.categoryId || undefined,
    })
    transactions.value = res.data.list
    pagination.total = res.data.total
  } catch (e) {
    console.error('加载账目失败:', e)
  } finally {
    loading.value = false
  }
}

const loadCategories = async () => {
  try {
    const res = await getCategoryList(props.projectId)
    categories.value = res.data
  } catch (e) {
    console.error('加载分类失败:', e)
  }
}

const loadMembers = async () => {
  try {
    const res = await getMemberList(props.projectId)
    members.value = res.data
  } catch (e) {
    console.error('加载成员失败:', e)
  }
}

const handleAddTransaction = () => {
  editingTransaction.value = null
  transactionForm.type = 'expense'
  transactionForm.categoryId = ''
  transactionForm.amount = 0
  transactionForm.description = ''
  transactionForm.date = new Date().toISOString()
  transactionForm.payerId = ''
  transactionForm.payerName = ''
  transactionForm.participantIds = []
  transactionForm.splitType = 'equal'
  transactionForm.splitDetails = []
  transactionForm.remark = ''
  splitDetails.value = []
  dialogVisible.value = true
}

const handleEditTransaction = (transaction: Transaction) => {
  editingTransaction.value = transaction
  transactionForm.type = transaction.type
  transactionForm.categoryId = transaction.categoryId
  transactionForm.amount = transaction.amount
  transactionForm.description = transaction.description
  transactionForm.date = transaction.date
  transactionForm.payerId = transaction.payerId
  transactionForm.payerName = transaction.payerName
  transactionForm.participantIds = transaction.participantIds
  transactionForm.splitType = transaction.splitType
  transactionForm.splitDetails = JSON.parse(JSON.stringify(transaction.splitDetails))
  splitDetails.value = JSON.parse(JSON.stringify(transaction.splitDetails))
  transactionForm.remark = transaction.remark
  dialogVisible.value = true
}

const handleDeleteTransaction = async (transaction: Transaction) => {
  try {
    await ElMessageBox.confirm('确定要删除此账目吗？', '警告', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await deleteTransaction(transaction._id!)
    ElMessage.success('账目已删除')
    loadTransactions()
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}

const handleSubmit = async () => {
  if (!transactionFormRef.value) return

  // 计算分摊详情
  if (transactionForm.splitType === 'equal') {
    const count = transactionForm.participantIds.length || 1
    const amountPerPerson = transactionForm.amount / count
    transactionForm.splitDetails = transactionForm.participantIds.map(id => {
      const member = members.value.find(m => m._id === id)
      return {
        memberId: id,
        memberName: member?.name || '',
        amount: amountPerPerson,
      }
    })
  } else if (transactionForm.splitType === 'single' && transactionForm.participantIds.length > 0) {
    const id = transactionForm.participantIds[0]
    const member = members.value.find(m => m._id === id)
    transactionForm.splitDetails = [{
      memberId: id,
      memberName: member?.name || '',
      amount: transactionForm.amount,
    }]
  } else if (transactionForm.splitType === 'fixed') {
    transactionForm.splitDetails = splitDetails.value.map(d => ({
      ...d,
      percent: undefined,
    }))
  } else if (transactionForm.splitType === 'percent') {
    transactionForm.splitDetails = splitDetails.value.map(d => ({
      ...d,
      amount: transactionForm.amount * (d.percent || 0) / 100,
    }))
  }

  // 获取支付人名称
  const payer = members.value.find(m => m._id === transactionForm.payerId)
  transactionForm.payerName = payer?.name || ''

  await transactionFormRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (editingTransaction.value?._id) {
        await updateTransaction(editingTransaction.value._id, transactionForm)
        ElMessage.success('账目更新成功')
      } else {
        await createTransaction(transactionForm)
        ElMessage.success('账目创建成功')
      }
      dialogVisible.value = false
      loadTransactions()
    } catch (e: any) {
      ElMessage.error(e.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

// 监听参与人和分摊方式变化
watch([() => transactionForm.participantIds, () => transactionForm.splitType, () => transactionForm.amount], () => {
  if (dialogVisible.value) {
    updateSplitDetails()
  }
}, { deep: true })

watch(() => props.projectId, () => {
  loadTransactions()
  loadCategories()
  loadMembers()
})

onMounted(() => {
  loadTransactions()
  loadCategories()
  loadMembers()
})
</script>

<style scoped>
.transactions-panel {
  padding: 10px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.filter-form {
  margin-bottom: 16px;
}

.expense {
  color: #F56C6C;
  font-weight: 500;
}

.income {
  color: #67C23A;
  font-weight: 500;
}

.split-total {
  margin-top: 8px;
  font-size: 14px;
  color: #666;
}

.split-total .error {
  color: #F56C6C;
  margin-left: 8px;
}
</style>

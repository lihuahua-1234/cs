<template>
  <div class="finance-management">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card class="stat-card income-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon income-icon">
              <el-icon><ArrowUp /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">总收入</div>
              <div class="stat-value">¥{{ formatNumber(stats.income) }}</div>
              <div class="stat-trend positive">
                <el-icon><Top /></el-icon>
                <span>+12.5%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card class="stat-card expense-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon expense-icon">
              <el-icon><ArrowDown /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">总支出</div>
              <div class="stat-value">¥{{ formatNumber(stats.expense) }}</div>
              <div class="stat-trend negative">
                <el-icon><Bottom /></el-icon>
                <span>+8.3%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card class="stat-card balance-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon balance-icon">
              <el-icon><Coin /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">账户余额</div>
              <div class="stat-value">¥{{ formatNumber(stats.balance) }}</div>
              <div class="stat-trend positive">
                <el-icon><Top /></el-icon>
                <span>+5.2%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card class="stat-card profit-card" shadow="hover">
          <div class="stat-content">
            <div class="stat-icon profit-icon">
              <el-icon><TrendCharts /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">净利润</div>
              <div class="stat-value">¥{{ formatNumber(stats.profit) }}</div>
              <div class="stat-trend positive">
                <el-icon><Top /></el-icon>
                <span>+15.8%</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="charts-row">
      <el-col :span="16">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span class="card-title">收支趋势</span>
              <el-radio-group v-model="chartPeriod" size="small" @change="updateTrendChart">
                <el-radio-button label="week">近 7 天</el-radio-button>
                <el-radio-button label="month">近 30 天</el-radio-button>
                <el-radio-button label="year">近 12 月</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <v-chart class="trend-chart" :option="trendChartOption" auto-resize />
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <span class="card-title">收支构成</span>
          </template>
          <v-chart class="pie-chart" :option="pieChartOption" auto-resize />
        </el-card>
      </el-col>
    </el-row>

    <!-- 交易记录 -->
    <el-card class="table-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <span class="card-title">交易记录</span>
          <div class="header-actions">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索交易记录"
              clearable
              style="width: 200px"
              @input="handleSearch"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
            <el-select v-model="transactionType" placeholder="类型" style="width: 120px; margin-left: 10px" @change="handleSearch">
              <el-option label="全部" value="" />
              <el-option label="收入" value="income" />
              <el-option label="支出" value="expense" />
            </el-select>
            <el-button type="primary" style="margin-left: 10px" @click="handleAddTransaction">
              <el-icon><Plus /></el-icon>
              新增记录
            </el-button>
          </div>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="transactions"
        stripe
        border
        style="width: 100%"
      >
        <el-table-column prop="date" label="日期" width="160">
          <template #default="{ row }">
            {{ formatDate(row.date) }}
          </template>
        </el-table-column>
        <el-table-column prop="category" label="类别" width="120">
          <template #default="{ row }">
            <el-tag :type="getCategoryType(row.category)">{{ getCategoryLabel(row.category) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="200" />
        <el-table-column prop="amount" label="金额" width="120" align="right">
          <template #default="{ row }">
            <span :class="row.type === 'income' ? 'amount-income' : 'amount-expense'">
              {{ row.type === 'income' ? '+' : '-' }}¥{{ formatNumber(row.amount) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.status === 'completed'" type="success">已完成</el-tag>
            <el-tag v-else-if="row.status === 'pending'" type="warning">待处理</el-tag>
            <el-tag v-else type="danger">已取消</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="150" show-overflow-tooltip />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleEditTransaction(row)">编辑</el-button>
            <el-button type="danger" size="small" @click="handleDeleteTransaction(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 新增/编辑交易对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
      @close="handleDialogClose"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80px"
      >
        <el-form-item label="类型" prop="type">
          <el-radio-group v-model="formData.type">
            <el-radio label="income">收入</el-radio>
            <el-radio label="expense">支出</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="类别" prop="category">
          <el-select v-model="formData.category" placeholder="请选择类别" style="width: 100%">
            <el-option v-for="cat in categories" :key="cat.value" :label="cat.label" :value="cat.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="金额" prop="amount">
          <el-input-number v-model="formData.amount" :min="0" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="日期" prop="date">
          <el-date-picker
            v-model="formData.date"
            type="date"
            placeholder="选择日期"
            style="width: 100%"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="formData.description" placeholder="请输入描述" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="formData.status" placeholder="请选择状态" style="width: 100%">
            <el-option label="已完成" value="completed" />
            <el-option label="待处理" value="pending" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" :rows="3" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart, BarChart } from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import {
  getStats,
  getTrend,
  getComposition,
  getTransactionList,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  type Transaction,
  type StatsData,
  type TrendData,
  type CompositionData,
} from '@/api/finance'

// 注册 echarts 组件
use([
  CanvasRenderer,
  LineChart,
  PieChart,
  BarChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
])

// 统计数据
const stats = ref<StatsData>({
  income: 0,
  expense: 0,
  balance: 0,
  profit: 0,
})

// 加载统计数据
const loadStats = async () => {
  try {
    const res = await getStats()
    stats.value = res.data
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

const chartPeriod = ref('month')

// 趋势图数据
const xAxisData = ref<string[]>([])
const incomeData = ref<number[]>([])
const expenseData = ref<number[]>([])

// 加载趋势数据
const loadTrendData = async () => {
  try {
    const res = await getTrend({ period: chartPeriod.value })
    xAxisData.value = res.data.xAxis
    incomeData.value = res.data.income
    expenseData.value = res.data.expense
  } catch (error) {
    console.error('获取趋势数据失败:', error)
  }
}

// 更新趋势图
const updateTrendChart = () => {
  loadTrendData()
}

// 饼图数据
const pieData = ref<CompositionData[]>([])

// 加载饼图数据
const loadPieData = async () => {
  try {
    const res = await getComposition({ type: 'expense' })
    pieData.value = res.data
  } catch (error) {
    console.error('获取收支构成数据失败:', error)
  }
}

// 类别选项
const categories = computed(() => {
  if (formData.value.type === 'income') {
    return [
      { label: '工资收入', value: 'salary' },
      { label: '投资收益', value: 'investment' },
      { label: '兼职收入', value: 'parttime' },
      { label: '奖金', value: 'bonus' },
      { label: '其他收入', value: 'other' },
    ]
  }
  return [
    { label: '餐饮', value: 'food' },
    { label: '交通', value: 'transport' },
    { label: '购物', value: 'shopping' },
    { label: '娱乐', value: 'entertainment' },
    { label: '医疗', value: 'medical' },
    { label: '教育', value: 'education' },
    { label: '住房', value: 'housing' },
    { label: '其他支出', value: 'other' },
  ]
})

// 交易记录数据
const transactions = ref<Transaction[]>([])
const loading = ref(false)

// 加载交易列表
const loadTransactions = async () => {
  loading.value = true
  try {
    const res = await getTransactionList({
      page: pagination.page,
      pageSize: pagination.pageSize,
      keyword: searchKeyword.value,
      type: transactionType.value,
    })
    transactions.value = res.data.list
    pagination.total = res.data.total
  } catch (error) {
    console.error('获取交易列表失败:', error)
  } finally {
    loading.value = false
  }
}

const searchKeyword = ref('')
const transactionType = ref('')

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
})

// 搜索时重新加载数据
const handleSearch = () => {
  pagination.page = 1
  loadTransactions()
}

// 分页
const handleSizeChange = () => {
  pagination.page = 1
  loadTransactions()
}

const handlePageChange = (page: number) => {
  pagination.page = page
  loadTransactions()
}

// 对话框
const dialogVisible = ref(false)
const dialogTitle = ref('')
const dialogMode = ref<'add' | 'edit'>('add')
const submitLoading = ref(false)
const formRef = ref<FormInstance>()

const formData = ref({
  type: 'expense' as 'income' | 'expense',
  category: '',
  amount: 0,
  date: new Date().toISOString().split('T')[0],
  description: '',
  status: 'completed' as 'completed' | 'pending' | 'cancelled',
  remark: '',
})

const formRules: FormRules = {
  type: [{ required: true, message: '请选择类型', trigger: 'change' }],
  category: [{ required: true, message: '请选择类别', trigger: 'change' }],
  amount: [{ required: true, message: '请输入金额', trigger: 'blur' }],
  date: [{ required: true, message: '请选择日期', trigger: 'change' }],
  description: [{ required: true, message: '请输入描述', trigger: 'blur' }],
}

// 格式化数字
const formatNumber = (num: number) => {
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// 格式化日期
const formatDate = (date: string) => {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

// 获取类别标签样式
const getCategoryType = (category: string) => {
  const incomeCategories = ['salary', 'investment', 'parttime', 'bonus', 'other']
  return incomeCategories.includes(category) ? 'success' : 'warning'
}

// 获取类别中文名称
const getCategoryLabel = (category: string) => {
  const incomeMap: Record<string, string> = {
    salary: '工资收入',
    investment: '投资收益',
    parttime: '兼职收入',
    bonus: '奖金',
    other: '其他收入',
  }
  const expenseMap: Record<string, string> = {
    food: '餐饮',
    transport: '交通',
    shopping: '购物',
    entertainment: '娱乐',
    medical: '医疗',
    education: '教育',
    housing: '住房',
    other: '其他支出',
  }
  return incomeMap[category] || expenseMap[category] || category
}

// 趋势图配置
const trendChartOption = computed(() => ({
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
  },
  legend: {
    data: ['收入', '支出'],
    top: 0,
  },
  grid: {
    left: '3%',
    right: '4%',
    bottom: '3%',
    containLabel: true,
  },
  xAxis: {
    type: 'category',
    data: xAxisData.value,
  },
  yAxis: {
    type: 'value',
  },
  series: [
    {
      name: '收入',
      type: 'line',
      smooth: true,
      data: incomeData.value,
      itemStyle: { color: '#67C23A' },
      areaStyle: {
        type: 'linear' as const,
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
          { offset: 1, color: 'rgba(103, 194, 58, 0.05)' },
        ],
      },
    },
    {
      name: '支出',
      type: 'line',
      smooth: true,
      data: expenseData.value,
      itemStyle: { color: '#F56C6C' },
      areaStyle: {
        type: 'linear' as const,
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          { offset: 0, color: 'rgba(245, 108, 108, 0.3)' },
          { offset: 1, color: 'rgba(245, 108, 108, 0.05)' },
        ],
      },
    },
  ],
}))

// 饼图配置
const pieChartOption = computed(() => ({
  tooltip: {
    trigger: 'item',
    formatter: '{b}: ¥{c} ({d}%)',
  },
  legend: {
    orient: 'vertical',
    right: 10,
    top: 'center',
  },
  series: [
    {
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2,
      },
      label: {
        show: false,
        position: 'center',
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 16,
          fontWeight: 'bold',
        },
      },
      labelLine: {
        show: false,
      },
      data: pieData.value.map(item => ({
        ...item,
        name: getCategoryLabel(item.name),
      })),
    },
  ],
}))

// 新增交易
const handleAddTransaction = () => {
  dialogMode.value = 'add'
  dialogTitle.value = '新增交易记录'
  formData.value = {
    type: 'expense',
    category: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    description: '',
    status: 'completed',
    remark: '',
  }
  dialogVisible.value = true
}

// 编辑交易
const handleEditTransaction = (row: Transaction) => {
  dialogMode.value = 'edit'
  dialogTitle.value = '编辑交易记录'
  formData.value = {
    _id: row._id,
    type: row.type,
    category: row.category,
    description: row.description,
    amount: row.amount,
    date: row.date,
    status: row.status,
    remark: row.remark || '',
  }
  dialogVisible.value = true
}

// 删除交易
const handleDeleteTransaction = (row: any) => {
  ElMessageBox.confirm('确定要删除该交易记录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      await deleteTransaction(row._id)
      ElMessage.success('删除成功')
      loadTransactions()
      loadStats() // 刷新统计数据
    } catch (error) {
      console.error('删除失败:', error)
    }
  })
}

// 对话框关闭
const handleDialogClose = () => {
  formRef.value?.resetFields()
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitLoading.value = true
    try {
      if (dialogMode.value === 'add') {
        await createTransaction(formData.value as Transaction)
        ElMessage.success('创建成功')
      } else {
        await updateTransaction(formData.value._id!, formData.value as Transaction)
        ElMessage.success('更新成功')
      }
      dialogVisible.value = false
      loadTransactions()
      loadStats() // 刷新统计数据
    } catch (error) {
      console.error('提交失败:', error)
    } finally {
      submitLoading.value = false
    }
  })
}

onMounted(() => {
  loadStats()
  loadTrendData()
  loadPieData()
  loadTransactions()
})
</script>

<style scoped>
.finance-management {
  width: 100%;
}

/* 统计卡片样式 */
.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 12px;
  overflow: hidden;
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-4px);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
}

.income-icon {
  background: linear-gradient(135deg, #67c23a 0%, #55a32f 100%);
  color: #fff;
}

.expense-icon {
  background: linear-gradient(135deg, #f56c6c 0%, #e04a4a 100%);
  color: #fff;
}

.balance-icon {
  background: linear-gradient(135deg, #409eff 0%, #337ecc 100%);
  color: #fff;
}

.profit-icon {
  background: linear-gradient(135deg, #e6a23c 0%, #c98a2f 100%);
  color: #fff;
}

.stat-info {
  flex: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 4px;
}

.stat-trend {
  display: flex;
  align-items: center;
  font-size: 12px;
  gap: 2px;
}

.stat-trend.positive {
  color: #67c23a;
}

.stat-trend.negative {
  color: #f56c6c;
}

/* 图表卡片样式 */
.charts-row {
  margin-bottom: 20px;
}

.chart-card {
  border-radius: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.trend-chart {
  height: 350px;
  width: 100%;
}

.pie-chart {
  height: 350px;
  width: 100%;
}

/* 表格卡片样式 */
.table-card {
  border-radius: 12px;
}

.header-actions {
  display: flex;
  align-items: center;
}

/* 金额样式 */
.amount-income {
  color: #67c23a;
  font-weight: 600;
}

.amount-expense {
  color: #f56c6c;
  font-weight: 600;
}

/* 分页样式 */
.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

/* 卡片整体样式 */
:deep(.el-card__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
  border-bottom: none;
}

:deep(.el-card__header .card-title) {
  color: #fff;
}

:deep(.el-card__body) {
  padding: 20px;
}

/* 对话框样式 */
:deep(.el-dialog__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
}

:deep(.el-dialog__title) {
  color: #fff;
}

:deep(.el-dialog__headerbtn .el-dialog__close) {
  color: #fff;
}
</style>

<template>
  <div class="stats-panel">
    <!-- 概览卡片 -->
    <el-row :gutter="20" class="overview-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-label">总支出</div>
          <div class="stat-value expense">¥{{ stats.totalExpense?.toFixed(2) || '0.00' }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-label">总收入</div>
          <div class="stat-value income">¥{{ stats.totalIncome?.toFixed(2) || '0.00' }}</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-label">结余</div>
          <div class="stat-value" :class="stats.balance >= 0 ? 'positive' : 'negative'">
            ¥{{ stats.balance?.toFixed(2) || '0.00' }}
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-label">人均消费</div>
          <div class="stat-value">¥{{ stats.avgPerPerson?.toFixed(2) || '0.00' }}</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 分类统计图表 -->
    <el-row :gutter="20" class="charts-row">
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <span>支出分类构成</span>
          </template>
          <div ref="expenseChartRef" class="chart" />
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <span>成员消费排行</span>
          </template>
          <div ref="memberChartRef" class="chart" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 结算建议 -->
    <el-card shadow="hover" class="settlement-card">
      <template #header>
        <span>结算建议</span>
      </template>
      <div v-loading="settlementLoading" class="settlement-list">
        <el-empty v-if="!settlementLoading && settlements.length === 0" description="无需结算" />
        <div v-else class="settlement-items">
          <el-tag
            v-for="(item, index) in settlements"
            :key="index"
            type="warning"
            class="settlement-item"
          >
            {{ item.from }} 应付给 {{ item.to }} ¥{{ item.amount.toFixed(2) }}
          </el-tag>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import { getOverviewStats, getCategoryStats, getMemberStats, getSettlementStats, type Settlement } from '@/api/team-stats'

const props = defineProps<{
  projectId: string
}>()

const stats = ref({
  totalExpense: 0,
  totalIncome: 0,
  balance: 0,
  avgPerPerson: 0,
})

const expenseChartRef = ref<HTMLElement>()
const memberChartRef = ref<HTMLElement>()
let expenseChart: echarts.ECharts | null = null
let memberChart: echarts.ECharts | null = null

const settlementLoading = ref(false)
const settlements = ref<Settlement[]>([])

// 加载统计数据
const loadStats = async () => {
  try {
    const [overviewRes, categoryRes, memberRes, settlementRes] = await Promise.all([
      getOverviewStats(props.projectId),
      getCategoryStats(props.projectId),
      getMemberStats(props.projectId),
      getSettlementStats(props.projectId),
    ])

    stats.value = overviewRes.data

    // 支出分类饼图
    const expenseData = categoryRes.data.expense || []
    if (expenseChartRef.value) {
      if (!expenseChart) {
        expenseChart = echarts.init(expenseChartRef.value)
      }
      const option: EChartsOption = {
        tooltip: {
          trigger: 'item',
          formatter: '{b}: ¥{c} ({d}%)',
        },
        legend: {
          orient: 'vertical',
          left: 'left',
        },
        series: [
          {
            type: 'pie',
            radius: '60%',
            data: expenseData.map((item: any) => ({
              name: item.name,
              value: item.total,
            })),
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowOffsetX: 0,
                shadowColor: 'rgba(0, 0, 0, 0.5)',
              },
            },
          },
        ],
      }
      expenseChart.setOption(option)
    }

    // 成员消费排行柱状图
    const memberData = memberRes.data || []
    if (memberChartRef.value) {
      if (!memberChart) {
        memberChart = echarts.init(memberChartRef.value)
      }
      const option: EChartsOption = {
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
        },
        xAxis: {
          type: 'category',
          data: memberData.map((m: any) => m.name),
          axisLabel: { rotate: 30 },
        },
        yAxis: {
          type: 'value',
          name: '金额 (¥)',
        },
        series: [
          {
            name: '代付金额',
            type: 'bar',
            data: memberData.map((m: any) => m.totalPaid),
            itemStyle: { color: '#409EFF' },
          },
          {
            name: '消费金额',
            type: 'bar',
            data: memberData.map((m: any) => m.totalConsumed),
            itemStyle: { color: '#67C23A' },
          },
        ],
      }
      memberChart.setOption(option)
    }

    // 结算建议
    settlementLoading.value = true
    settlements.value = settlementRes.data.settlements || []
  } catch (e) {
    console.error('加载统计数据失败:', e)
  } finally {
    settlementLoading.value = false
  }
}

// 监听项目变化
watch(() => props.projectId, () => {
  loadStats()
})

onMounted(() => {
  loadStats()
  window.addEventListener('resize', () => {
    expenseChart?.resize()
    memberChart?.resize()
  })
})
</script>

<style scoped>
.stats-panel {
  padding: 10px;
}

.overview-cards {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
}

.stat-value.expense {
  color: #F56C6C;
}

.stat-value.income {
  color: #67C23A;
}

.stat-value.positive {
  color: #67C23A;
}

.stat-value.negative {
  color: #F56C6C;
}

.charts-row {
  margin-bottom: 20px;
}

.chart {
  height: 300px;
  width: 100%;
}

.settlement-card {
  margin-top: 20px;
}

.settlement-items {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.settlement-item {
  font-size: 14px;
  padding: 8px 16px;
}
</style>

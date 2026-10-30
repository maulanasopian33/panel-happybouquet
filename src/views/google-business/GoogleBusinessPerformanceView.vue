<template>
  <div class="space-y-6 animate-fade-in">
    <PageHeader 
      title="Insight Performa" 
      subtitle="Analisis tampilan, klik, dan rute dari Google Business Profile."
      :breadcrumbs="breadcrumbs"
    />

    <!-- Filter -->
    <div class="card">
      <div class="card-body">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label class="label">Lokasi</label>
            <select v-model="selectedLocation" class="select">
              <option value="">-- Pilih Lokasi --</option>
              <option v-for="loc in locations" :key="loc.name" :value="loc.name">{{ loc.title || loc.name }}</option>
            </select>
          </div>
          <div>
            <label class="label">Rentang Waktu</label>
            <select v-model.number="days" class="select">
              <option :value="7">7 hari terakhir</option>
              <option :value="30">30 hari terakhir</option>
              <option :value="90">90 hari terakhir</option>
            </select>
          </div>
          <button @click="loadPerformance" :disabled="!selectedLocation || loading" class="btn btn-primary mt-6">
            {{ loading ? 'Memuat...' : 'Muat Data' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="loading" class="card-body flex items-center justify-center py-12">
      <div class="flex flex-col items-center gap-3">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        <span class="text-sm text-slate-500 dark:text-slate-400">Memuat data performa...</span>
      </div>
    </div>

    <div v-else-if="error" class="card border-rose-200/60 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-900/20">
      <div class="card-body text-center">
        <p class="text-rose-700 dark:text-rose-300 text-sm">{{ error }}</p>
      </div>
    </div>

    <div v-else-if="metrics.length">
      <!-- Summary Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div v-for="m in metrics" :key="m.label" class="card text-center">
          <div class="card-body">
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ m.label }}</p>
            <p class="text-2xl font-bold text-slate-900 dark:text-white">{{ formatNumber(m.total) }}</p>
          </div>
        </div>
      </div>

      <!-- Chart -->
      <div class="card">
        <div class="card-body">
          <apexchart type="line" height="350" :options="chartOptions" :series="chartSeries" />
        </div>
      </div>
    </div>

    <div v-else class="card border-slate-200/60 dark:border-white/[0.06]">
      <div class="card-body text-center">
        <p class="text-slate-500 dark:text-slate-400 text-sm">Pilih lokasi dan rentang waktu untuk melihat data performa.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useDarkMode } from '@/composables/useDarkMode'
import VueApexCharts from 'vue3-apexcharts'
import { googleBusinessService } from '@/services/googleBusinessService'
import PageHeader from '@/components/PageHeader.vue'

const { isDark } = useDarkMode()

const apexchart = VueApexCharts

const loading = ref(false)
const locations = ref<any[]>([])
const selectedLocation = ref('')
const days = ref(30)
const error = ref('')
const performanceData = ref<any>(null)

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Google Business', path: '/google-business' },
  { name: 'Performa', path: '/google-business/performance' },
])

const metricLabels: Record<string, string> = {
  BUSINESS_IMPRESSIONS_DESKTOP_MAPS: 'Tampil Maps (Desktop)',
  BUSINESS_IMPRESSIONS_DESKTOP_SEARCH: 'Tampil Search (Desktop)',
  BUSINESS_IMPRESSIONS_MOBILE_MAPS: 'Tampil Maps (HP)',
  BUSINESS_IMPRESSIONS_MOBILE_SEARCH: 'Tampil Search (HP)',
  CALL_CLICKS: 'Klik Telepon',
  WEBSITE_CLICKS: 'Klik Website',
  BUSINESS_DIRECTION_REQUESTS: 'Minta Arah',
}

const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899']

const metrics = computed(() => {
  if (!performanceData.value?.multiDailyMetricTimeSeries) return []
  const totals: { label: string; total: number }[] = []
  for (const group of performanceData.value.multiDailyMetricTimeSeries) {
    for (const series of group.dailyMetricTimeSeries || []) {
      const label = metricLabels[series.dailyMetric] || series.dailyMetric
      let total = 0
      for (const dv of series.timeSeries?.datedValues || []) {
        total += Number(dv.value || 0)
      }
      totals.push({ label, total })
    }
  }
  return totals
})

const chartLabels = computed(() => {
  if (!performanceData.value?.multiDailyMetricTimeSeries) return []
  const dates = new Set<string>()
  for (const group of performanceData.value.multiDailyMetricTimeSeries) {
    for (const series of group.dailyMetricTimeSeries || []) {
      for (const dv of series.timeSeries?.datedValues || []) {
        const d = dv.date
        if (d) dates.add(`${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`)
      }
    }
  }
  return [...dates].sort()
})

const chartSeries = computed(() => {
  if (!performanceData.value?.multiDailyMetricTimeSeries) return []
  const series: any[] = []
  for (const group of performanceData.value.multiDailyMetricTimeSeries) {
    for (const seriesItem of group.dailyMetricTimeSeries || []) {
      const label = metricLabels[seriesItem.dailyMetric] || seriesItem.dailyMetric
      const pointMap: Record<string, number> = {}
      for (const dv of seriesItem.timeSeries?.datedValues || []) {
        const d = dv.date
        if (d) {
          const key = `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
          pointMap[key] = Number(dv.value || 0)
        }
      }
      series.push({
        name: label,
        data: chartLabels.value.map(l => pointMap[l] || 0),
      })
    }
  }
  return series
})

const chartOptions = computed(() => {
  const isDarkMode = isDark.value
  const gridColor = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f1f5f9'
  const textColor = isDarkMode ? '#94a3b8' : '#94a3b8'
  const themeMode = isDarkMode ? 'dark' as const : 'light' as const
  
  return {
    chart: { id: 'performance', toolbar: { show: true }, zoom: { enabled: true } },
    colors,
    xaxis: { categories: chartLabels.value, labels: { style: { fontSize: '11px', colors: textColor } } },
    yaxis: [{ min: 0, labels: { style: { colors: textColor } } }],
    stroke: { curve: 'smooth' as const, width: 2 },
    markers: { size: 3 },
    legend: { position: 'bottom' as const, fontSize: '12px', labels: { colors: textColor } },
    tooltip: { shared: true, intersect: false, theme: themeMode },
    grid: { borderColor: gridColor, strokeDashArray: 4 },
    theme: { mode: themeMode }
  }
})

const formatNumber = (n: number) => new Intl.NumberFormat('id-ID').format(n)

const loadPerformance = async () => {
  if (!selectedLocation.value) return
  loading.value = true
  error.value = ''
  performanceData.value = null
  try {
    const data = await googleBusinessService.fetchPerformance(selectedLocation.value, days.value)
    if (data.error) {
      error.value = data.error.message || 'Gagal memuat data performa'
    } else {
      performanceData.value = data
    }
  } catch (e: any) {
    error.value = e.message || 'Gagal memuat data performa'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const data = await googleBusinessService.listLocations()
    locations.value = data.locations || []
    if (locations.value.length) {
      selectedLocation.value = locations.value[0].name
    }
  } catch (e) {
    console.error(e)
  }
})
</script>
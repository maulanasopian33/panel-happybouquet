<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { apiJson } from '@/lib/apiFetch'
import { invoiceService } from '@/services/invoiceService'
import { Search, RefreshCw, Download, Eye, FileText, X, Loader2, ShoppingBag } from 'lucide-vue-next'

interface OrderRow {
  id: number
  order_code?: string
  code?: string
  customer_name?: string
  total_price?: number
  status?: string
  created_at?: string
  createdAt?: string
  [key: string]: any
}

interface InvoiceDetail {
  id?: number
  invoice_number?: string
  order_id?: number
  customer_name?: string
  issued_at?: string
  createdAt?: string
  status?: string
  total?: number
  [key: string]: any
}

const orders = ref<OrderRow[]>([])
const loading = ref(false)
const error = ref('')
const searchQuery = ref('')
const page = ref(1)
const limit = 5
const total = ref(0)
const totalPages = ref(1)

const isModalOpen = ref(false)
const invoiceLoading = ref(false)
const invoiceError = ref('')
const invoice = ref<InvoiceDetail | null>(null)

const fetchOrders = async () => {
  loading.value = true
  error.value = ''
  try {
    const response = await apiJson(`/orders?page=${page.value}&limit=${limit}`)
    const data = await response.json()
    if (!data.status) throw new Error(data.message || 'Failed to load orders')
    orders.value = data.data?.orders || []
    total.value = data.data?.total ?? 0
    totalPages.value = data.data?.totalPages ?? Math.max(1, Math.ceil(total.value / limit))
  } catch (err) {
    error.value = 'Gagal memuat daftar order'
    console.error(err)
  } finally {
    loading.value = false
  }
}

const goPrev = () => {
  if (page.value > 1) {
    page.value--
    fetchOrders()
  }
}

const goNext = () => {
  if (page.value < totalPages.value) {
    page.value++
    fetchOrders()
  }
}

const handleReload = () => {
  page.value = 1
  fetchOrders()
}

const downloadInvoice = (orderId: number) => {
  window.open(invoiceService.downloadUrl(orderId), '_blank')
}

const openInvoice = async (orderId: number) => {
  isModalOpen.value = true
  invoiceLoading.value = true
  invoiceError.value = ''
  invoice.value = null
  try {
    invoice.value = await invoiceService.getInvoice(orderId)
  } catch (err) {
    invoiceError.value = 'Gagal memuat detail invoice'
  } finally {
    invoiceLoading.value = false
  }
}

const orderCode = (o: OrderRow): string =>
  o?.order_code || o?.code || `Order #${o?.id ?? '-'}`

const orderStatus = (o: OrderRow): string =>
  o?.order_code || o?.code || `Order #${o?.id ?? '-'}`

const formatRupiah = (value: any): string => {
  const num = Number(value ?? 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num)
}

const formatDate = (value: any): string => {
  if (!value) return '-'
  const d = new Date(value)
  if (isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' })
}

const statusColors: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  in_production: 'bg-purple-50 text-purple-700 border-purple-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
}

const filteredOrders = computed(() => {
  if (!searchQuery.value) return orders.value
  const q = searchQuery.value.toLowerCase()
  return orders.value.filter((o) => {
    return orderStatus(o).toLowerCase().includes(q)
  })
})

onMounted(fetchOrders)
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Invoice</h1>
        <p class="mt-1 text-sm text-gray-500">Unduh atau lihat invoice dari setiap order.</p>
      </div>
    </div>

    <!-- Filters & Toolbar -->
    <div class="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
      <div class="relative w-full sm:max-w-xs">
        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search class="h-5 w-5 text-gray-400" />
        </div>
        <input
          v-model="searchQuery"
          type="text"
          class="block w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-900 placeholder-gray-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm"
          placeholder="Cari kode order..."
        />
      </div>

      <button
        @click="handleReload"
        class="inline-flex items-center justify-center px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 w-full sm:w-auto"
        :disabled="loading"
      >
        <RefreshCw class="w-4 h-4 mr-2 text-gray-500" :class="{ 'animate-spin': loading }" />
        Muat Ulang
      </button>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 border border-red-100">
      <div class="flex">
        <div class="ml-3">
          <h3 class="text-sm font-medium text-red-800">Error memuat data</h3>
          <div class="mt-2 text-sm text-red-700">
            <p>{{ error }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <!-- Loading State -->
      <div v-if="loading && orders.length === 0" class="p-12 flex flex-col items-center justify-center text-gray-500">
        <Loader2 class="h-12 w-12 text-rose-600 animate-spin mb-4" />
        <p>Memuat daftar order...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredOrders.length === 0" class="p-12 flex flex-col items-center justify-center text-center">
        <div class="h-24 w-24 bg-rose-50 rounded-full flex items-center justify-center mb-4">
          <FileText class="h-10 w-10 text-rose-300" />
        </div>
        <h3 class="text-lg font-medium text-gray-900">Belum ada order</h3>
        <p class="mt-1 text-gray-500 max-w-sm mx-auto">Tidak ada order yang bisa diunduh invoicenya.</p>
      </div>

      <!-- Table -->
      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50/50">
            <tr>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Kode Order</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tanggal Dibuat</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th scope="col" class="relative px-6 py-3">
                <span class="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="order in filteredOrders" :key="order?.id" class="group hover:bg-gray-50/80 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm font-medium text-gray-900 group-hover:text-rose-600 transition-colors">
                  {{ orderStatus(order) }}
                </div>
                <div v-if="order?.customer_name" class="text-xs text-gray-500">{{ order.customer_name }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ formatDate(order?.created_at || order?.createdAt) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                {{ formatRupiah(order?.total_price) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span
                  v-if="order?.status"
                  class="px-2.5 py-0.5 inline-flex text-xs font-medium rounded-full border"
                  :class="statusColors[order.status] || 'bg-gray-50 text-gray-600 border-gray-200'"
                >
                  {{ order.status.replace('_', ' ') }}
                </span>
                <span v-else class="text-xs text-gray-400">-</span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <div class="flex items-center justify-end gap-2">
                  <button
                    @click="downloadInvoice(order.id)"
                    class="inline-flex items-center px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
                    title="Unduh PDF"
                  >
                    <Download class="w-3.5 h-3.5 mr-1.5" />
                    Unduh PDF
                  </button>
                  <button
                    @click="openInvoice(order.id)"
                    class="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors"
                    title="Lihat Invoice"
                  >
                    <Eye class="w-3.5 h-3.5 mr-1.5" />
                    Lihat Invoice
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="totalPages > 1 && !loading"
        class="flex items-center justify-between px-6 py-4 border-t border-gray-100"
      >
        <button
          @click="goPrev"
          :disabled="page <= 1"
          class="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500"
        >
          Sebelumnya
        </button>
        <span class="text-sm text-gray-600">
          Halaman <span class="font-bold text-gray-900">{{ page }}</span> dari
          <span class="font-bold text-gray-900">{{ totalPages }}</span> ({{ total }} order)
        </span>
        <button
          @click="goNext"
          :disabled="page >= totalPages"
          class="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500"
        >
          Berikutnya
        </button>
      </div>
    </div>

    <!-- Invoice Modal -->
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-to-class="opacity-0"
    >
      <div v-if="isModalOpen" class="fixed inset-0 z-50 overflow-y-auto" @click.self="isModalOpen = false">
        <div class="flex items-end sm:items-center justify-center min-h-screen p-4 sm:p-0">
          <div class="fixed inset-0 bg-gray-900/50" @click="isModalOpen = false"></div>
          <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 my-8 sm:my-0">
            <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div class="flex items-center">
                <ShoppingBag class="w-5 h-5 text-rose-600 mr-2" />
                <h3 class="text-lg font-semibold text-gray-900">Detail Invoice</h3>
              </div>
              <button @click="isModalOpen = false" class="text-gray-400 hover:text-gray-600 transition-colors">
                <X class="w-5 h-5" />
              </button>
            </div>

            <div class="p-6">
              <div v-if="invoiceLoading" class="py-10 flex flex-col items-center justify-center text-gray-500">
                <Loader2 class="h-8 w-8 text-rose-600 animate-spin mb-3" />
                <p class="text-sm">Memuat detail invoice...</p>
              </div>

              <div v-else-if="invoiceError" class="py-10 text-center">
                <p class="text-sm text-red-600 font-medium">{{ invoiceError }}</p>
                <button
                  @click="isModalOpen = false"
                  class="mt-4 px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  Tutup
                </button>
              </div>

              <div v-else-if="invoice" class="space-y-4">
                <div class="flex items-center justify-between">
                  <div>
                    <p class="text-xs font-medium text-gray-400 uppercase tracking-wider">Nomor Invoice</p>
                    <p class="text-lg font-bold text-rose-600">{{ invoice?.invoice_number || '-' }}</p>
                  </div>
                  <div v-if="invoice?.status" class="text-right">
                    <span
                      class="px-2.5 py-0.5 inline-flex text-xs font-medium rounded-full border"
                      :class="statusColors[invoice.status] || 'bg-gray-50 text-gray-600 border-gray-200'"
                    >
                      {{ invoice.status }}
                    </span>
                  </div>
                </div>

                <dl class="divide-y divide-gray-100 border-t border-gray-100">
                  <div class="flex justify-between py-2.5 text-sm">
                    <dt class="text-gray-500">Order ID</dt>
                    <dd class="font-medium text-gray-900">{{ invoice?.order_id ?? invoice?.id ?? '-' }}</dd>
                  </div>
                  <div v-if="invoice?.customer_name" class="flex justify-between py-2.5 text-sm">
                    <dt class="text-gray-500">Customer</dt>
                    <dd class="font-medium text-gray-900">{{ invoice.customer_name }}</dd>
                  </div>
                  <div class="flex justify-between py-2.5 text-sm">
                    <dt class="text-gray-500">Dibuat Pada</dt>
                    <dd class="font-medium text-gray-900">{{ formatDate(invoice?.createdAt || invoice?.issued_at) }}</dd>
                  </div>
                  <div v-if="invoice?.total != null" class="flex justify-between py-2.5 text-sm">
                    <dt class="text-gray-500">Total</dt>
                    <dd class="font-semibold text-gray-900">{{ formatRupiah(invoice.total) }}</dd>
                  </div>
                </dl>

                <div class="flex gap-3 pt-4 border-t border-gray-100">
                  <button
                    @click="downloadInvoice(Number(invoice.order_id ?? invoice.id))"
                    class="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-sm font-semibold text-white transition-colors"
                  >
                    <Download class="w-4 h-4 mr-2" />
                    Unduh PDF
                  </button>
                  <button
                    @click="isModalOpen = false"
                    class="flex-1 px-4 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
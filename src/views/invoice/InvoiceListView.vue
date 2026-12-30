<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { apiJson } from '@/lib/apiFetch'
import { invoiceService } from '@/services/invoiceService'
import { Search, RefreshCw, Download, Eye, FileText, X, Loader2, ShoppingBag } from 'lucide-vue-next'

interface OrderRow {
  id: number | string
  order_code?: string
  code?: string
  customer_id?: number
  customer_name?: string
  customer_phone?: string
  customer?: { name?: string; phone?: string }
  total_price?: number
  payment_status?: string
  is_public?: boolean
  status?: string
  created_at?: string
  createdAt?: string
  [key: string]: any
}

interface InvoiceDetail {
  id?: number
  invoice_number?: string
  order_id?: number | string
  customer_name?: string
  issued_at?: string
  total_amount?: number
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
    const query = new URLSearchParams({ page: String(page.value), limit: String(limit) })
    if (searchQuery.value.trim()) query.set('q', searchQuery.value.trim())
    const response = await apiJson(`/orders?${query.toString()}`)
    const data = await response.json()
    if (!data.status) throw new Error(data.message || 'Gagal memuat pesanan.')
    orders.value = data.data?.orders || []
    total.value = data.data?.total ?? 0
    totalPages.value = data.data?.totalPages ?? Math.max(1, Math.ceil(total.value / limit))
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Gagal memuat daftar pesanan.'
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

const downloadInvoice = (orderId: number | string) => {
  const order = orders.value.find((item) => String(item.id) === String(orderId))
  if (!order || order.is_public || order.payment_status !== 'paid') return
  window.open(invoiceService.downloadUrl(orderId), '_blank', 'noopener')
}

const openInvoice = async (orderId: number | string) => {
  const order = orders.value.find((item) => String(item.id) === String(orderId))
  if (!order || order.is_public || order.payment_status !== 'paid') return
  isModalOpen.value = true
  invoiceLoading.value = true
  invoiceError.value = ''
  invoice.value = null
  try {
    invoice.value = await invoiceService.getInvoice(orderId)
  } catch (err) {
    invoiceError.value = err instanceof Error ? err.message : 'Gagal memuat detail invoice.'
  } finally {
    invoiceLoading.value = false
  }
}

const orderCode = (order: OrderRow): string =>
  order?.order_code || order?.code || `Pesanan #${order?.id ?? '-'}`

const customerName = (order: OrderRow): string =>
  order?.customer_name || order?.customer?.name || `Pelanggan #${order?.customer_id ?? '-'}`

const paymentLabel = (status?: string) => status === 'paid' ? 'Lunas' : status === 'partial' ? 'Sebagian' : 'Belum lunas'
const orderStatusLabels: Record<string, string> = {
  pending: 'Menunggu pembayaran',
  confirmed: 'Terkonfirmasi',
  in_production: 'Dalam pengerjaan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}
const orderStatusLabel = (status?: string) => orderStatusLabels[status || ''] || 'Status belum diketahui'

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

watch(searchQuery, (_, __, onCleanup) => {
  const timer = setTimeout(() => {
    page.value = 1
    fetchOrders()
  }, 250)
  onCleanup(() => clearTimeout(timer))
})

onMounted(fetchOrders)
</script>

<template>
  <main class="space-y-6 pb-20">
    <header class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <p class="text-sm font-semibold text-[#85600e]">Penjualan</p>
        <h1 class="mt-1 text-2xl font-bold text-slate-950">Invoice pesanan</h1>
        <p class="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Invoice PDF diterbitkan dan disimpan setelah pembayaran dikonfirmasi.</p>
      </div>
    </header>

    <section class="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center" aria-label="Pencarian pesanan">
      <div class="relative w-full sm:max-w-sm">
        <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          <Search class="h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>
        <input
          v-model="searchQuery"
          type="search"
          class="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-base text-slate-900 placeholder-slate-500 outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100"
          placeholder="Cari kode atau nama pelanggan"
          aria-label="Cari kode pesanan atau pelanggan"
        />
      </div>

      <button
        @click="handleReload"
        class="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85600e] sm:w-auto"
        :disabled="loading"
      >
        <RefreshCw class="mr-2 h-4 w-4 text-slate-500" :class="{ 'animate-spin': loading }" aria-hidden="true" />
        Muat Ulang
      </button>
    </section>

    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
      <span class="font-semibold">Gagal memuat pesanan.</span> {{ error }}
    </p>

    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label="Daftar pesanan dan invoice">
      <div v-if="loading && orders.length === 0" class="flex flex-col items-center justify-center px-4 py-16 text-slate-600" role="status" aria-live="polite">
        <Loader2 class="mb-3 h-8 w-8 animate-spin text-[#85600e]" aria-hidden="true" />
        <p class="text-sm">Memuat pesanan...</p>
      </div>

      <div v-else-if="orders.length === 0" class="flex flex-col items-center justify-center px-4 py-14 text-center">
        <div class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fbf5e2]">
          <FileText class="h-8 w-8 text-[#85600e]" aria-hidden="true" />
        </div>
        <h2 class="text-lg font-semibold text-slate-900">Tidak ada pesanan ditemukan</h2>
        <p class="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">Coba kata kunci lain atau catat pesanan baru.</p>
      </div>

      <div v-else>
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full min-w-[820px] text-left">
            <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" class="px-5 py-3">Pesanan / tanggal</th>
                <th scope="col" class="px-5 py-3">Pelanggan</th>
                <th scope="col" class="px-5 py-3 text-right">Total</th>
                <th scope="col" class="px-5 py-3">Pembayaran</th>
                <th scope="col" class="px-5 py-3">Invoice</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="order in orders" :key="order.id" class="hover:bg-slate-50/70">
                <td class="px-5 py-4">
                  <p class="font-semibold text-slate-900">{{ orderCode(order) }}</p>
                  <p class="mt-1 text-xs text-slate-500">{{ formatDate(order.created_at || order.createdAt) }}</p>
                </td>
                <td class="px-5 py-4">
                  <p class="font-medium text-slate-800">{{ customerName(order) }}</p>
                  <p v-if="order.customer_phone || order.customer?.phone" class="mt-1 text-xs text-slate-500">{{ order.customer_phone || order.customer?.phone }}</p>
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-right text-sm font-bold tabular-nums text-slate-900">{{ formatRupiah(order.total_price) }}</td>
                <td class="px-5 py-4">
                  <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold" :class="order.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'">
                    {{ paymentLabel(order.payment_status) }}
                  </span>
                  <p class="mt-1 text-xs text-slate-500">{{ orderStatusLabel(order.status) }}</p>
                </td>
                <td class="px-5 py-4">
                  <div v-if="order.payment_status === 'paid' && !order.is_public" class="flex flex-wrap justify-end gap-2">
                    <button type="button" class="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50" @click="downloadInvoice(order.id)">
                      <Download class="h-4 w-4" aria-hidden="true" />
                      Unduh
                    </button>
                    <button type="button" class="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800" @click="openInvoice(order.id)">
                      <Eye class="h-4 w-4" aria-hidden="true" />
                      Lihat
                    </button>
                  </div>
                  <p v-else-if="order.is_public" class="text-right text-xs leading-5 text-slate-500">Invoice online belum tersedia</p>
                  <p v-else class="text-right text-xs leading-5 text-slate-500">Terbit setelah pembayaran</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 md:hidden" aria-label="Daftar invoice pesanan">
          <li v-for="order in orders" :key="order.id" class="space-y-3 p-4">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="truncate font-bold text-slate-950">{{ orderCode(order) }}</p>
                <p class="mt-1 text-sm text-slate-500">{{ formatDate(order.created_at || order.createdAt) }}</p>
              </div>
              <span class="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold" :class="order.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'">
                {{ paymentLabel(order.payment_status) }}
              </span>
            </div>
            <div class="flex items-end justify-between gap-3">
              <div class="min-w-0">
                <p class="truncate text-sm font-medium text-slate-800">{{ customerName(order) }}</p>
                <p class="mt-1 text-xs text-slate-500">{{ orderStatusLabel(order.status) }}</p>
                <p class="mt-1 font-bold tabular-nums text-slate-950">{{ formatRupiah(order.total_price) }}</p>
              </div>
              <div v-if="order.payment_status === 'paid' && !order.is_public" class="flex shrink-0 gap-2">
                <button type="button" class="inline-flex min-h-12 items-center justify-center gap-1 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700" :aria-label="`Unduh invoice untuk ${orderCode(order)}`" @click="downloadInvoice(order.id)">
                  <Download class="h-4 w-4" aria-hidden="true" />
                  PDF
                </button>
                <button type="button" class="inline-flex min-h-12 items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 text-sm font-semibold text-white" :aria-label="`Lihat invoice untuk ${orderCode(order)}`" @click="openInvoice(order.id)">
                  <Eye class="h-4 w-4" aria-hidden="true" />
                  Lihat
                </button>
              </div>
              <p v-else-if="order.is_public" class="max-w-28 text-right text-xs leading-5 text-slate-500">Invoice online belum tersedia.</p>
              <p v-else class="max-w-28 text-right text-xs leading-5 text-slate-500">Invoice terbit setelah pembayaran dikonfirmasi.</p>
            </div>
          </li>
        </ul>
      </div>

      <nav v-if="totalPages > 1 && !loading" class="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:px-5" aria-label="Halaman invoice">
        <button @click="goPrev" :disabled="page <= 1" class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">
          Sebelumnya
        </button>
        <span class="text-center text-sm text-slate-600">
          Halaman <span class="font-bold text-slate-900">{{ page }}</span> dari
          <span class="font-bold text-slate-900">{{ totalPages }}</span> ({{ total }} pesanan)
        </span>
        <button @click="goNext" :disabled="page >= totalPages" class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">
          Berikutnya
        </button>
      </nav>
    </section>

    <!-- Invoice Modal -->
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-to-class="opacity-0"
    >
      <div v-if="isModalOpen" class="fixed inset-0 z-50 overflow-y-auto" @click.self="isModalOpen = false">
        <div class="flex min-h-screen items-end justify-center p-0 sm:items-center sm:p-4">
          <div class="fixed inset-0 bg-gray-900/50" @click="isModalOpen = false"></div>
          <div class="relative my-0 w-full max-w-lg rounded-t-2xl bg-white shadow-xl sm:my-0 sm:rounded-2xl">
            <div class="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6">
              <div class="flex items-center">
                <ShoppingBag class="mr-2 h-5 w-5 text-[#85600e]" aria-hidden="true" />
                <h2 class="text-lg font-semibold text-slate-900">Detail invoice</h2>
              </div>
              <button type="button" aria-label="Tutup detail invoice" @click="isModalOpen = false" class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                <X class="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div class="p-4 sm:p-6">
              <div v-if="invoiceLoading" class="flex flex-col items-center justify-center py-10 text-slate-600" role="status" aria-live="polite">
                <Loader2 class="mb-3 h-8 w-8 animate-spin text-[#85600e]" aria-hidden="true" />
                <p class="text-sm">Memuat detail invoice...</p>
              </div>

              <div v-else-if="invoiceError" class="py-10 text-center">
                <p class="text-sm font-medium text-rose-700" role="alert">{{ invoiceError }}</p>
                <button
                  type="button"
                  @click="isModalOpen = false"
                  class="mt-4 min-h-12 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
              </div>

              <div v-else-if="invoice" class="space-y-4">
                <div>
                  <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Nomor invoice</p>
                  <p class="mt-1 text-lg font-bold text-slate-950">{{ invoice.invoice_number || '-' }}</p>
                </div>

                <dl class="divide-y divide-slate-100 border-y border-slate-100">
                  <div class="flex justify-between gap-4 py-3 text-sm">
                    <dt class="text-slate-500">Pesanan</dt>
                    <dd class="font-medium text-slate-900">{{ invoice.order_id ?? '-' }}</dd>
                  </div>
                  <div class="flex justify-between gap-4 py-3 text-sm">
                    <dt class="text-slate-500">Tanggal terbit</dt>
                    <dd class="text-right font-medium text-slate-900">{{ formatDate(invoice.issued_at) }}</dd>
                  </div>
                  <div class="flex justify-between gap-4 py-3 text-sm">
                    <dt class="text-slate-500">Total invoice</dt>
                    <dd class="font-semibold text-slate-950">{{ formatRupiah(invoice.total_amount) }}</dd>
                  </div>
                </dl>
                <p class="text-xs leading-5 text-slate-500">PDF invoice resmi tersimpan di server dan dapat diunduh kembali.</p>

                <div class="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                  <button
                    type="button"
                    @click="isModalOpen = false"
                    class="min-h-12 flex-1 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    @click="downloadInvoice(invoice.order_id || '')"
                    class="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    <Download class="mr-2 h-4 w-4" aria-hidden="true" />
                    Unduh PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </main>
</template>
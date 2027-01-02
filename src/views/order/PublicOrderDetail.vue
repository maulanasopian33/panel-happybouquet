<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, BadgeCheck, Clock3, FileText, MapPin, Package, Phone, RefreshCw, Wallet } from 'lucide-vue-next'
import { useOrder } from '@/composables/useOrder'
import { apiJson } from '@/lib/apiFetch'
import { invoiceService } from '@/services/invoiceService'
import { currentOutstandingBalance } from '@/utils/orderBalance'

const route = useRoute()
const { getOrderById, loading, error } = useOrder()
const order = ref()
const busy = ref(false)
const refreshing = ref(false)
const notice = ref('')
const refreshError = ref('')
const lastFetchedAt = ref<number | null>(null)
const now = ref(Date.now())
let freshnessTimer: number | undefined
const delivery = reactive({ delivery_address: '', shipping_cost: 0, shipping_option_name: '' })
const refund = reactive({ reason: '', restock: false })
const refreshLimitMs = 60_000
const hasUnsavedChanges = computed(() => !!order.value && (
  delivery.delivery_address !== (order.value.delivery_address || '')
  || Number(delivery.shipping_cost) !== Number(order.value.shipping_cost || 0)
  || delivery.shipping_option_name !== (order.value.shipping_option_name || '')
  || !!refund.reason.trim()
  || refund.restock
))
const money = (amount: number | string | null | undefined) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(amount) || 0)
const date = (iso?: string) => {
  if (!iso || !Number.isFinite(Date.parse(iso))) return '—'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(iso)) + ' WIB'
}
const stages = [
  { status: 'pending', label: 'Menunggu pembayaran' },
  { status: 'confirmed', label: 'Dikonfirmasi' },
  { status: 'in_production', label: 'Sedang dibuat' },
  { status: 'completed', label: 'Siap / terkirim' },
]
const stageIndex = computed(() => stages.findIndex(stage => stage.status === order.value?.status))
const outstandingBalance = computed(() => order.value ? currentOutstandingBalance(order.value) : 0)
const refundAmount = computed(() => {
  const amount = Number(order.value?.refund_amount)
  if (Number.isFinite(amount) && amount >= 0) return amount
  return (order.value?.payments || []).reduce((total: number, payment: { type?: string, amount?: number | string }) => {
    const refunded = Number(payment.amount)
    return payment.type === 'refund' && Number.isFinite(refunded) ? total + refunded : total
  }, 0)
})
const isStale = computed(() => !lastFetchedAt.value || now.value - lastFetchedAt.value >= refreshLimitMs)
const canMutate = computed(() => !!lastFetchedAt.value && !isStale.value && !refreshing.value && !refreshError.value)
const lastFetchedLabel = computed(() => lastFetchedAt.value ? date(new Date(lastFetchedAt.value).toISOString()) : 'belum dimuat')
const balanceTitle = computed(() => order.value?.payment_status === 'refunded'
  ? 'Saldo setelah refund'
  : order.value?.status === 'cancelled' ? 'Tagihan tidak aktif' : 'Sisa pembayaran')
const balanceDescription = computed(() => order.value?.payment_status === 'refunded'
  ? 'Refund yang sudah dicatat ditampilkan terpisah dari saldo tagihan.'
  : order.value?.status === 'cancelled' ? 'Pesanan dibatalkan; tidak ada tagihan aktif.'
    : 'Saldo yang masih belum diterima untuk pesanan ini.')
const initialPaymentDue = computed(() => {
  if (order.value?.status !== 'pending' || order.value?.payment_status !== 'unpaid') return 0
  const amount = Number(order.value.amount_due_now)
  const total = Number(order.value.total_price)
  return Number.isFinite(amount) && Number.isFinite(total) && amount > 0 && amount < total ? amount : 0
})
const phoneLink = computed(() => {
  const phone = String(order.value?.customer_phone || '').replace(/\D/g, '')
  return phone ? `tel:${phone}` : ''
})
const statusLabels: Record<string, string> = {
  pending: 'Menunggu pembayaran',
  confirmed: 'Dikonfirmasi',
  in_production: 'Sedang dibuat',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}
const paymentLabels: Record<string, string> = {
  unpaid: 'Belum dibayar',
  partial: 'DP diterima',
  paid: 'Lunas',
  refunded: 'Dana dikembalikan',
}
const statusClasses: Record<string, string> = {
  pending: 'border-amber-200 bg-amber-50 text-amber-900',
  confirmed: 'border-sky-200 bg-sky-50 text-sky-900',
  in_production: 'border-violet-200 bg-violet-50 text-violet-900',
  completed: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  cancelled: 'border-rose-200 bg-rose-50 text-rose-900',
}
const paymentClasses: Record<string, string> = {
  unpaid: 'bg-amber-100 text-amber-900',
  partial: 'bg-orange-100 text-orange-900',
  paid: 'bg-emerald-100 text-emerald-900',
  refunded: 'bg-slate-200 text-slate-800',
}
const paymentEventLabels: Record<string, string> = {
  dp: 'Uang muka (DP)',
  pelunasan: 'Pelunasan',
  lunas: 'Pembayaran penuh',
  refund: 'Refund selesai',
}
const statusLabel = (status: string) => statusLabels[status] || status
const paymentLabel = (status: string) => paymentLabels[status] || status
const stageGuidance = computed(() => {
  if (order.value?.status === 'pending') return 'Konfirmasikan pembayaran setelah diterima untuk melanjutkan pesanan.'
  if (order.value?.status === 'confirmed') return 'Pembayaran diterima. Mulai pengerjaan saat tim siap.'
  if (order.value?.status === 'in_production' && order.value?.payment_status === 'partial') {
    return 'Pesanan sedang dibuat. Catat pelunasan sebelum menandai pesanan selesai.'
  }
  if (order.value?.status === 'in_production') return 'Pesanan sedang dibuat. Tandai selesai setelah siap atau terkirim.'
  if (order.value?.status === 'completed') return 'Pesanan telah selesai.'
  if (order.value?.status === 'cancelled') return 'Pesanan telah dibatalkan.'
  return 'Periksa status pembayaran untuk menentukan langkah berikutnya.'
})
const reminder = () => {
  const phone = String(order.value?.customer_phone || '').replace(/^0/, '62').replace(/\D/g, '')
  return phone
    ? 'https://wa.me/' + phone + '?text=' + encodeURIComponent(
      'Pengingat pembayaran ' + order.value.order_code + ' sebesar ' + money(order.value.amount_due_now)
      + ' sebelum ' + date(order.value.reservation_expires_at) + '. Abaikan bila sudah dibayar.'
    )
    : ''
}
const updateFreshnessClock = () => { now.value = Date.now() }
onMounted(() => {
  freshnessTimer = window.setInterval(updateFreshnessClock, 15_000)
  window.addEventListener('focus', updateFreshnessClock)
})
onBeforeUnmount(() => {
  if (freshnessTimer !== undefined) window.clearInterval(freshnessTimer)
  window.removeEventListener('focus', updateFreshnessClock)
})
async function loadOrderDetail(confirmDiscard = false) {
  if (confirmDiscard && hasUnsavedChanges.value
      && !window.confirm('Muat ulang akan membuang perubahan formulir yang belum disimpan. Lanjutkan?')) return
  const id = String(route.params.id)
  if (order.value?.order_code !== id) {
    order.value = null
    lastFetchedAt.value = null
  }
  notice.value = ''
  refreshError.value = ''
  refreshing.value = true
  try {
    const data = await getOrderById(id)
    if (data && route.params.id === id) {
      order.value = data
      Object.assign(delivery, { delivery_address: data.delivery_address || '', shipping_cost: Number(data.shipping_cost || 0),
        shipping_option_name: data.shipping_option_name || '' })
      Object.assign(refund, { reason: '', restock: false })
      lastFetchedAt.value = Date.now()
      now.value = lastFetchedAt.value
    }
  } catch (err) {
    if (route.params.id === id) {
      refreshError.value = err instanceof Error ? err.message : 'Gagal memuat ulang detail pesanan.'
    }
  } finally {
    if (route.params.id === id) refreshing.value = false
  }
}
watch(() => route.params.id, () => loadOrderDetail(), { immediate: true })

async function update(label: string, path: string, payload = {}) {
  if (busy.value || !canMutate.value) return
  if (!window.confirm(label + ' untuk ' + order.value.order_code + '?')) return
  const id = order.value.order_code
  busy.value = true
  notice.value = ''
  try {
    const response = await apiJson('/orders/' + id + '/' + path, { method: 'PATCH', body: JSON.stringify(payload) })
    const result = await response.json()
    if (!response.ok || !result.status) throw new Error(result.message)
    if (route.params.id === id) {
      order.value = result.data
      notice.value = result.message
      refreshError.value = ''
      lastFetchedAt.value = Date.now()
      now.value = lastFetchedAt.value
    }
  } catch (err) {
    notice.value = err instanceof Error ? err.message : 'Gagal memperbarui pesanan'
    await loadOrderDetail()
  } finally { busy.value = false }
}
function downloadInvoice() {
  if (!order.value?.order_code) return
  window.open(invoiceService.downloadUrl(order.value.order_code), '_blank', 'noopener')
}
</script>

<template>
  <div class="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 pb-24 text-slate-800 sm:px-6 lg:py-8">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex min-w-0 items-start gap-3">
        <RouterLink
          to="/orders"
          aria-label="Kembali ke daftar pesanan"
          class="inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft class="h-5 w-5" aria-hidden="true" />
        </RouterLink>
        <div class="min-w-0">
          <p class="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Penjualan · Rincian pesanan</p>
          <h1 class="mt-1 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {{ order?.order_code || route.params.id }}
          </h1>
          <p v-if="order" class="mt-1 text-sm text-slate-600">{{ order.channel }} · {{ order.payment_method_name }}</p>
          <div v-if="order" class="mt-3 flex flex-wrap gap-2">
            <span class="inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-semibold" :class="statusClasses[order.status] || 'border-slate-200 bg-slate-50 text-slate-700'">
              {{ statusLabel(order.status) }}
            </span>
            <span class="inline-flex min-h-9 items-center rounded-full px-3 text-xs font-semibold" :class="paymentClasses[order.payment_status] || 'bg-slate-100 text-slate-700'">
              {{ paymentLabel(order.payment_status) }}
            </span>
          </div>
        </div>
      </div>
      <div v-if="order" class="w-full sm:w-auto">
        <div class="grid gap-2 sm:flex">
          <button
            type="button"
            :disabled="refreshing"
            aria-label="Muat ulang detail pesanan"
            class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-60 sm:w-auto"
            @click="loadOrderDetail(true)"
          >
            <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': refreshing }" aria-hidden="true" />
            {{ refreshing ? 'Memuat ulang…' : 'Muat ulang data' }}
          </button>
          <button
            type="button"
            class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 sm:w-auto"
            @click="downloadInvoice"
          >
            <FileText class="h-4 w-4" aria-hidden="true" />
            Unduh invoice PDF
          </button>
        </div>
        <p class="mt-2 text-xs leading-5 text-slate-500 sm:text-right" aria-live="polite">
          Data dimuat {{ lastFetchedLabel }}
        </p>
        <p class="mt-1 text-xs leading-5 text-slate-500 sm:text-right">PDF mengikuti status pembayaran terbaru; bukan Faktur Pajak.</p>
      </div>
    </header>

    <div v-if="loading && !order" class="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center shadow-sm" role="status" aria-live="polite">
      <RefreshCw class="mx-auto mb-3 h-8 w-8 animate-spin text-amber-700" aria-hidden="true" />
      <p class="font-semibold text-slate-800">Memuat rincian pesanan…</p>
    </div>

    <section v-else-if="!order" class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-950" role="alert">
      <h2 class="font-bold">Rincian pesanan belum dapat dimuat</h2>
      <p class="mt-1 text-sm leading-6">{{ error || 'Periksa koneksi lalu coba muat ulang.' }}</p>
      <button type="button" class="mt-4 inline-flex min-h-12 items-center justify-center rounded-xl border border-rose-300 bg-white px-4 text-sm font-semibold" @click="loadOrderDetail()">
        Coba lagi
      </button>
    </section>

    <template v-if="order">
      <section v-if="refreshError" class="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950" role="alert">
        <p class="font-bold">Versi terbaru belum dapat dipastikan</p>
        <p class="mt-1 leading-5">{{ refreshError }} Data sebelumnya tetap ditampilkan, tetapi aksi operasional dikunci sampai muat ulang berhasil.</p>
      </section>
      <section v-else-if="isStale" class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" role="status" aria-live="polite">
        <p class="font-bold">Data mungkin sudah berubah</p>
        <p class="mt-1 leading-5">Data terakhir dimuat lebih dari satu menit lalu. Muat ulang sebelum melakukan aksi operasional.</p>
      </section>
      <section class="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm" aria-labelledby="payment-summary-title">
        <div class="bg-gradient-to-r from-amber-50 via-white to-white p-5 sm:p-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex min-w-0 items-start gap-3">
              <span class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900">
                <Wallet class="h-5 w-5" aria-hidden="true" />
              </span>
              <div class="min-w-0">
                <p class="text-xs font-bold uppercase tracking-[0.14em] text-amber-800">Ringkasan pembayaran</p>
                <h2 id="payment-summary-title" class="mt-1 text-lg font-bold text-slate-950">{{ balanceTitle }}</h2>
                <p class="mt-1 text-sm leading-5 text-slate-600">{{ balanceDescription }}</p>
              </div>
            </div>
            <p class="break-words text-3xl font-extrabold tabular-nums text-slate-950 sm:text-right sm:text-4xl">
              {{ money(outstandingBalance) }}
            </p>
          </div>

          <dl class="mt-5 grid grid-cols-2 gap-3 border-t border-amber-100 pt-4">
            <div class="rounded-xl bg-white/80 p-3">
              <dt class="text-xs font-medium text-slate-500">Total pesanan</dt>
              <dd class="mt-1 break-words font-bold tabular-nums text-slate-900">{{ money(order.total_price) }}</dd>
            </div>
            <div class="rounded-xl bg-white/80 p-3">
              <dt class="text-xs font-medium text-slate-500">Sudah diterima</dt>
              <dd class="mt-1 break-words font-bold tabular-nums text-emerald-800">{{ money(order.paid_amount) }}</dd>
            </div>
          </dl>

          <div v-if="order.payment_status === 'refunded' || refundAmount > 0" class="mt-4 flex flex-col gap-1 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-bold text-rose-950">{{ refundAmount > 0 ? 'Dana dikembalikan (refund selesai)' : 'Refund tercatat' }}</p>
              <p class="mt-1 text-xs leading-5 text-rose-900">
                {{ refundAmount > 0 ? 'Nominal refund dihitung dari riwayat transaksi.' : 'Nominal refund tidak ditemukan di riwayat; verifikasi transaksi kas.' }}
              </p>
            </div>
            <strong class="text-lg tabular-nums text-rose-950">{{ money(refundAmount) }}</strong>
          </div>

          <div v-if="initialPaymentDue" class="mt-4 flex flex-col gap-1 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-sm font-bold text-amber-950">Tagihan awal yang perlu dikonfirmasi</p>
              <p class="mt-1 text-xs leading-5 text-amber-900">Tagihan ini merupakan bagian dari total saldo yang belum dibayar.</p>
            </div>
            <strong class="text-lg tabular-nums text-amber-950">{{ money(initialPaymentDue) }}</strong>
          </div>
        </div>
        <p v-if="notice" class="border-t border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-900" role="status" aria-live="polite">
          {{ notice }}
        </p>
      </section>

      <div class="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(19rem,0.8fr)]">
        <aside class="order-1 space-y-5 lg:order-2">
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="order-actions-title">
            <div class="mb-4">
              <p class="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Operasional</p>
              <h2 id="order-actions-title" class="mt-1 text-lg font-bold text-slate-950">Aksi pesanan</h2>
              <p class="mt-1 text-sm leading-5 text-slate-600">Konfirmasi dan perbarui pesanan dengan hati-hati.</p>
            </div>
            <fieldset :disabled="busy || !canMutate" class="min-w-0 space-y-4 border-0 p-0 disabled:opacity-70">
              <template v-if="order.status === 'pending'">
                <div v-if="order.reservation_expires_at" class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                  <span class="font-semibold">Batas bayar</span>
                  <span class="mt-1 block">{{ date(order.reservation_expires_at) }}</span>
                </div>
                <div v-if="order.reminder_sent" class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                  Pengingat dicatat admin #{{ order.reminder_sent.actor }} · {{ date(order.reminder_sent.at) }}
                </div>
                <div v-else-if="order.reminders && Date.parse(order.reservation_expires_at) > Date.now() && reminder()" class="rounded-xl border border-slate-200 p-3">
                  <a class="inline-flex min-h-12 items-center gap-2 font-semibold text-emerald-800 underline underline-offset-4" :href="reminder()" target="_blank" rel="noopener noreferrer">
                    Siapkan pengingat WhatsApp
                  </a>
                  <p class="text-xs leading-5 text-slate-500">Kirim hanya jika pelanggan menyetujui pengingat.</p>
                  <button type="button" class="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50" @click="update('Pengingat sudah dikirim lewat WhatsApp', 'commerce', { action:'reminded' })">
                    Tandai sudah diingatkan
                  </button>
                </div>

                <form class="grid gap-3" @submit.prevent="update('Simpan ongkir sesuai kesepakatan pembeli', 'commerce', { ...delivery, action: 'fulfillment' })">
                  <label class="grid gap-1.5 text-sm font-semibold text-slate-700">
                    Alamat atau titik pengambilan
                    <input v-model="delivery.delivery_address" required minlength="2" class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200" />
                  </label>
                  <label class="grid gap-1.5 text-sm font-semibold text-slate-700">
                    Kurir / opsi pengiriman
                    <input v-model="delivery.shipping_option_name" required class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200" />
                  </label>
                  <label class="grid gap-1.5 text-sm font-semibold text-slate-700">
                    Ongkir (Rp)
                    <input v-model.number="delivery.shipping_cost" type="number" min="0" required class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200" />
                  </label>
                  <button type="submit" class="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-bold text-white hover:bg-slate-800">
                    Simpan ongkir dan hitung ulang
                  </button>
                </form>

                <div v-if="order.channel === 'WhatsApp' && !order.finalized" class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-950">
                  Simpan kesepakatan ongkir sebelum mengonfirmasi pembayaran pesanan WhatsApp.
                </div>
                <button
                  type="button"
                  :disabled="order.channel === 'WhatsApp' && !order.finalized"
                  class="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                  @click="update('Catat penerimaan ' + money(order.amount_due_now), 'confirm-payment')"
                >
                  {{ Number(order.amount_due_now) > 0 ? 'Konfirmasi penerimaan ' + money(order.amount_due_now) : 'Konfirmasi pembayaran' }}
                </button>
                <button type="button" class="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-rose-300 px-4 text-sm font-semibold text-rose-800 hover:bg-rose-50" @click="update('Batalkan dan kembalikan stok', 'status', {status:'cancelled'})">
                  Batalkan pesanan
                </button>
              </template>

              <template v-else-if="['confirmed','in_production'].includes(order.status)">
                <button v-if="order.payment_status === 'partial'" type="button" class="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800" @click="update('Catat pelunasan ' + money(outstandingBalance), 'confirm-remaining-payment')">
                  Terima pelunasan {{ money(outstandingBalance) }}
                </button>
                <button v-if="order.status === 'confirmed'" type="button" class="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-bold text-white hover:bg-slate-800" @click="update('Mulai produksi', 'status', {status:'in_production'})">
                  Mulai dibuat
                </button>
                <button v-else type="button" :disabled="order.payment_status !== 'paid'" class="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50" @click="update('Selesaikan pesanan', 'status', {status:'completed'})">
                  Tandai pesanan selesai
                </button>
                <details class="rounded-xl border border-slate-200 p-3">
                  <summary class="flex min-h-12 cursor-pointer items-center font-semibold text-slate-800">Catat pengembalian dana</summary>
                  <form class="mt-3 grid gap-3" @submit.prevent="update('Dana sudah ditransfer kembali, debit kas dan batalkan pesanan', 'commerce', { ...refund, action: 'refund' })">
                    <label class="grid gap-1.5 text-sm font-semibold text-slate-700">
                      Alasan
                      <input v-model="refund.reason" required minlength="4" class="min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base font-normal text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-200" />
                    </label>
                    <label class="flex min-h-12 items-center gap-3 text-sm font-medium text-slate-700">
                      <input v-model="refund.restock" type="checkbox" class="h-5 w-5 accent-amber-700" />
                      Kembalikan barang yang masih layak ke stok
                    </label>
                    <button type="submit" class="inline-flex min-h-12 items-center justify-center rounded-xl bg-rose-700 px-4 text-sm font-bold text-white hover:bg-rose-800">
                      Dana {{ money(order.paid_amount) }} sudah dikembalikan
                    </button>
                  </form>
                </details>
              </template>

              <p v-else class="rounded-xl bg-slate-50 p-3 text-sm leading-5 text-slate-600">
                Tidak ada tindakan operasional yang perlu dilakukan untuk status pesanan ini.
              </p>
            </fieldset>
          </section>

          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="order-stage-title">
            <div class="flex items-start gap-3">
              <span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-800">
                <Clock3 class="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p class="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Progres</p>
                <h2 id="order-stage-title" class="mt-1 text-lg font-bold text-slate-950">Tahap pengerjaan</h2>
                <p class="mt-1 text-sm leading-5 text-slate-600">{{ stageGuidance }}</p>
              </div>
            </div>
            <ol class="mt-4 grid gap-2 sm:grid-cols-2">
              <li
                v-for="(stage, index) in stages"
                :key="stage.status"
                class="rounded-xl border p-3 text-sm"
                :class="index <= stageIndex && order.status !== 'cancelled' ? 'border-emerald-200 bg-emerald-50 text-emerald-950' : 'border-slate-200 bg-white text-slate-600'"
                :aria-current="index === stageIndex && order.status !== 'cancelled' ? 'step' : undefined"
              >
                <span class="font-semibold">{{ stage.label }}</span>
                <span class="mt-1 block text-xs">{{ order.status === 'cancelled' ? 'Tidak dilanjutkan' : index < stageIndex ? 'Selesai' : index === stageIndex ? 'Tahap saat ini' : 'Berikutnya' }}</span>
              </li>
            </ol>
            <p v-if="order.status === 'cancelled'" class="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-5 text-rose-900" role="status">
              Pesanan dibatalkan; tidak ada saldo aktif dan tahap pengerjaan tidak dilanjutkan.
            </p>
          </section>

          <section v-if="phoneLink" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p class="text-sm font-semibold text-slate-900">Hubungi pelanggan</p>
            <a :href="phoneLink" class="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">
              <Phone class="h-4 w-4" aria-hidden="true" />
              Telepon {{ order.customer_phone }}
            </a>
          </section>
        </aside>

        <div class="order-2 min-w-0 space-y-5 lg:order-1">
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="order-info-title">
            <div class="flex items-start gap-3">
              <span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
                <Package class="h-5 w-5" aria-hidden="true" />
              </span>
              <div class="min-w-0">
                <p class="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Ringkasan order</p>
                <h2 id="order-info-title" class="mt-1 text-lg font-bold text-slate-950">Detail pesanan</h2>
              </div>
            </div>

            <dl class="mt-5 grid gap-3 sm:grid-cols-2">
              <div class="min-w-0 rounded-xl bg-slate-50 p-3">
                <dt class="text-xs font-medium text-slate-500">Pelanggan</dt>
                <dd class="mt-1 break-words font-semibold text-slate-900">{{ order.customer_name }}</dd>
              </div>
              <div class="min-w-0 rounded-xl bg-slate-50 p-3">
                <dt class="text-xs font-medium text-slate-500">Kontak pelanggan</dt>
                <dd class="mt-1 break-all font-semibold text-slate-900">{{ order.customer_phone }}</dd>
              </div>
              <div v-if="order.recipient" class="min-w-0 rounded-xl bg-slate-50 p-3">
                <dt class="text-xs font-medium text-slate-500">Penerima hadiah</dt>
                <dd class="mt-1 break-words font-semibold text-slate-900">{{ order.recipient.name }} · {{ order.recipient.phone }}</dd>
              </div>
              <div class="min-w-0 rounded-xl bg-slate-50 p-3 sm:col-span-2">
                <dt class="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <MapPin class="h-4 w-4" aria-hidden="true" /> Lokasi pengiriman / pengambilan
                </dt>
                <dd class="mt-1 break-words font-semibold text-slate-900">{{ order.delivery_address || 'Alamat belum disepakati' }}</dd>
              </div>
              <div v-if="order.delivery_date" class="min-w-0 rounded-xl bg-slate-50 p-3">
                <dt class="text-xs font-medium text-slate-500">Jadwal pengiriman</dt>
                <dd class="mt-1 break-words font-semibold text-slate-900">{{ order.delivery_date }}<span v-if="order.delivery_slot"> · {{ order.delivery_slot }}</span></dd>
              </div>
              <div class="min-w-0 rounded-xl bg-slate-50 p-3">
                <dt class="text-xs font-medium text-slate-500">Kanal pemesanan</dt>
                <dd class="mt-1 break-words font-semibold text-slate-900">{{ order.channel || '—' }}</dd>
              </div>
            </dl>

            <div v-if="order.notes" class="mt-4 rounded-xl border border-amber-100 bg-amber-50/70 p-4">
              <p class="text-xs font-bold uppercase tracking-wide text-amber-900">Catatan pelanggan</p>
              <p class="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{{ order.notes }}</p>
            </div>

            <div class="mt-5 border-t border-slate-100 pt-4">
              <h3 class="font-bold text-slate-900">Produk yang dipesan</h3>
              <div class="mt-3 divide-y divide-slate-100">
                <article v-for="(item, index) in order.items" :key="index" class="flex min-w-0 flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
                  <div class="min-w-0">
                    <h4 class="break-words font-semibold text-slate-900">{{ item.qty }} × {{ item.name }}</h4>
                    <p class="mt-1 text-sm text-slate-600">{{ money(item.price) }} / item</p>
                    <p v-for="(value, key) in item.variants" :key="key" class="mt-1 break-words text-xs text-slate-500">{{ key }}: {{ value }}</p>
                    <p v-if="item.greeting" class="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-2 text-sm text-slate-600">{{ item.greeting }}</p>
                  </div>
                  <strong class="shrink-0 tabular-nums text-slate-950">{{ money(Number(item.price || 0) * Number(item.qty || 0)) }}</strong>
                </article>
              </div>
            </div>

            <details v-if="order.costItems?.length" class="mt-3 rounded-xl border border-slate-200 px-3">
              <summary class="flex min-h-12 cursor-pointer items-center text-sm font-semibold text-slate-700">Estimasi biaya produksi saat checkout</summary>
              <p v-for="(cost, index) in order.costItems" :key="index" class="border-t border-slate-100 py-2 text-sm text-slate-600">
                {{ cost.name }} × {{ cost.quantity }} · {{ money(cost.total) }}
              </p>
            </details>

            <dl class="mt-4 grid gap-2 border-t border-slate-100 pt-4 text-sm">
              <div class="flex justify-between gap-4"><dt class="text-slate-600">Subtotal produk</dt><dd class="text-right font-medium tabular-nums">{{ money(order.subtotal_price) }}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-slate-600">{{ order.shipping_option_name || 'Ongkir' }}</dt><dd class="text-right font-medium tabular-nums">{{ money(order.shipping_cost) }}</dd></div>
              <div v-if="order.promo" class="flex justify-between gap-4"><dt class="text-slate-600">Promo {{ order.promo.code }}</dt><dd class="text-right font-medium tabular-nums text-emerald-800">−{{ money(order.promo.discount) }}</dd></div>
              <div class="flex justify-between gap-4 border-t border-slate-100 pt-3 text-base"><dt class="font-bold text-slate-900">Total pesanan</dt><dd class="text-right font-extrabold tabular-nums text-slate-950">{{ money(order.total_price) }}</dd></div>
            </dl>
          </section>

          <section v-if="order.payments?.length" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="payment-history-title">
            <div class="flex items-center gap-3">
              <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
                <BadgeCheck class="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p class="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Riwayat transaksi</p>
                <h2 id="payment-history-title" class="mt-1 font-bold text-slate-950">Pembayaran tercatat</h2>
              </div>
            </div>
            <ol class="mt-4 space-y-3">
              <li v-for="(event, index) in order.payments" :key="event.at || index" class="flex min-w-0 gap-3 border-l-2 border-emerald-200 pl-3">
                <div class="min-w-0 flex-1">
                  <p class="break-words text-sm font-semibold text-slate-900">{{ paymentEventLabels[event.type] || event.type }}</p>
                  <p class="mt-1 text-xs leading-5 text-slate-500">{{ date(event.at) }}<span v-if="event.actor"> · Admin #{{ event.actor }}</span></p>
                </div>
                <strong class="shrink-0 text-sm tabular-nums text-slate-900">{{ money(event.amount) }}</strong>
              </li>
            </ol>
          </section>

          <section v-if="order.refund_reason" class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-950">
            <h2 class="font-bold">Alasan pengembalian dana</h2>
            <p class="mt-1 whitespace-pre-wrap break-words leading-6">{{ order.refund_reason }}</p>
          </section>

          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="order-meta-title">
            <h2 id="order-meta-title" class="font-bold text-slate-900">Informasi pesanan</h2>
            <dl class="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <div><dt class="text-slate-500">Dibuat</dt><dd class="mt-1 font-medium text-slate-800">{{ date(order.createdAt || order.created_at) }}</dd></div>
              <div><dt class="text-slate-500">ID pelanggan</dt><dd class="mt-1 font-medium text-slate-800">#{{ order.customer_id || '—' }}</dd></div>
              <div><dt class="text-slate-500">Terakhir diperbarui</dt><dd class="mt-1 font-medium text-slate-800">{{ date(order.updatedAt || order.updated_at) }}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>

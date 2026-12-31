<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useOrder } from '@/composables/useOrder'
import { apiJson } from '@/lib/apiFetch'
import { invoiceService } from '@/services/invoiceService'

const route = useRoute()
const { getOrderById, loading, error } = useOrder()
const order = ref()
const busy = ref(false)
const notice = ref('')
const delivery = reactive({ delivery_address: '', shipping_cost: 0, shipping_option_name: '' })
const refund = reactive({ reason: '', restock: false })
const money = (amount: number) => 'Rp' + Number(amount).toLocaleString('id-ID')
const date = (iso: string) => new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB'
const stages = [
  { status: 'pending', label: 'Menunggu pembayaran' },
  { status: 'confirmed', label: 'Dikonfirmasi' },
  { status: 'in_production', label: 'Sedang dibuat' },
  { status: 'completed', label: 'Siap / terkirim' },
]
const stageIndex = computed(() => stages.findIndex(stage => stage.status === order.value?.status))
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
const reminder = () => 'https://wa.me/' + order.value.customer_phone.replace(/^0/, '62').replace(/\D/g, '')
  + '?text=' + encodeURIComponent('Pengingat pembayaran ' + order.value.order_code + ' sebesar ' + money(order.value.amount_due_now)
  + ' sebelum ' + date(order.value.reservation_expires_at) + '. Abaikan bila sudah dibayar.')
watch(() => route.params.id, async id => {
  order.value = null
  notice.value = ''
  const data = await getOrderById(String(id)).catch(() => null)
  if (data && route.params.id === id) {
    order.value = data
    Object.assign(delivery, { delivery_address: data.delivery_address || '', shipping_cost: Number(data.shipping_cost),
      shipping_option_name: data.shipping_option_name || '' })
    Object.assign(refund, { reason: '', restock: false })
  }
}, { immediate: true })

async function update(label: string, path: string, payload = {}) {
  if (busy.value || !window.confirm(label + ' untuk ' + order.value.order_code + '?')) return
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
    }
  } catch (err) {
    notice.value = err instanceof Error ? err.message : 'Gagal memperbarui pesanan'
  } finally { busy.value = false }
}
function downloadInvoice() {
  if (!order.value?.order_code) return
  window.open(invoiceService.downloadUrl(order.value.order_code), '_blank', 'noopener')
}
</script>

<template>
  <main class="max-w-4xl mx-auto space-y-5 pb-20 text-slate-800">
    <RouterLink to="/orders" class="font-bold text-rose-700">← Daftar pesanan</RouterLink>
    <p role="status">{{ loading ? 'Memuat…' : error || notice }}</p>
    <template v-if="order">
      <h1 class="font-bold text-2xl">{{ order.order_code }} · {{ order.channel }}</h1>
      <section class="glass rounded-2xl p-5 space-y-2">
        <h2>{{ order.customer_name }} · {{ order.customer_phone }}</h2>
        <p v-if="order.recipient">Penerima hadiah {{ order.recipient.name }} · {{ order.recipient.phone }}</p>
        <p>{{ order.delivery_address || 'Alamat belum disepakati' }} · {{ order.delivery_date }} {{ order.delivery_slot }}</p>
        <p>{{ order.notes }}</p>
        <article v-for="(item, i) in order.items" :key="i" class="border-t pt-3">
          <strong>{{ item.qty }} × {{ item.name }} · {{ money(item.price) }}</strong>
          <p v-for="(value, key) in item.variants" :key="key">{{ key }} · {{ value }}</p>
          <p class="whitespace-pre-wrap">{{ item.greeting }}</p>
        </article>
        <p>Barang {{ money(order.subtotal_price) }} · {{ order.shipping_option_name }} {{ money(order.shipping_cost) }}</p>
        <details v-if="order.costItems?.length">
          <summary>Estimasi biaya produksi saat checkout</summary>
          <p v-for="(cost,i) in order.costItems" :key="i">{{ cost.name }} × {{ cost.quantity }} · {{ money(cost.total) }}</p>
        </details>
        <p v-if="order.promo">Promo {{ order.promo.code }} −{{ money(order.promo.discount) }}</p>
        <h2>Total {{ money(order.total_price) }} · {{ order.payment_method_name }}</h2>
        <p>{{ order.status }} · {{ order.payment_status }} · Diterima {{ money(order.paid_amount) }} · Sisa setelah DP {{ money(order.remaining_amount) }}</p>
        <p v-for="event in order.payments" :key="event.at">{{ date(event.at) }} · Admin #{{ event.actor }} · {{ event.type }} {{ money(event.amount) }}</p>
        <p>{{ order.refund_reason }}</p>
      </section>
      <section class="glass rounded-2xl p-5 space-y-4" aria-label="Tahap pengerjaan">
        <div>
          <h2>Tahap pengerjaan</h2>
          <p class="mt-1 text-sm leading-6">{{ stageGuidance }}</p>
        </div>
        <ol class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <li v-for="(stage, index) in stages" :key="stage.status" class="rounded-xl border p-3 text-sm"
            :class="index <= stageIndex && order.status !== 'cancelled' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white text-slate-600'">
            <span class="font-semibold">{{ stage.label }}</span>
            <span class="mt-1 block text-xs">{{ order.status === 'cancelled' ? 'Tidak dilanjutkan' : index < stageIndex ? 'Selesai' : index === stageIndex ? 'Tahap saat ini' : 'Berikutnya' }}</span>
          </li>
        </ol>
        <p v-if="order.status === 'cancelled'" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900" role="status">
          Pesanan dibatalkan; tahap pengerjaan tidak dilanjutkan.
        </p>
      </section>
      <section class="glass flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2>Invoice pesanan</h2>
          <p class="text-sm leading-6">PDF mengikuti status pembayaran terbaru. Dokumen ini bukan Faktur Pajak.</p>
        </div>
        <button type="button" class="min-h-12 rounded-xl bg-slate-900 px-4 font-semibold text-white" @click="downloadInvoice">
          Unduh invoice PDF
        </button>
      </section>
      <fieldset :disabled="busy" class="glass p-5 rounded-2xl space-y-4">
        <template v-if="order.status === 'pending'">
          <p v-if="order.reservation_expires_at">Batas bayar {{ date(order.reservation_expires_at) }}</p>
          <p v-if="order.reminder_sent">Pengingat dicatat admin #{{ order.reminder_sent.actor }} · {{ date(order.reminder_sent.at) }}</p>
          <template v-else-if="order.reminders && Date.parse(order.reservation_expires_at) > Date.now()">
          <a class="underline" :href="reminder()" target="_blank" rel="noreferrer">Siapkan pengingat WhatsApp atas izin pelanggan</a>
          <button @click="update('Pengingat sudah dikirim lewat WhatsApp', 'commerce', { action:'reminded' })">Tandai sudah diingatkan</button>
          </template>
          <form class="grid gap-3" @submit.prevent="update('Simpan ongkir sesuai kesepakatan pembeli', 'commerce', { ...delivery, action: 'fulfillment' })">
            <label>Alamat atau titik pengambilan <input v-model="delivery.delivery_address" required minlength="2" /></label>
            <label>Kurir <input v-model="delivery.shipping_option_name" required /></label>
            <label>Ongkir (Rp) <input v-model.number="delivery.shipping_cost" type="number" min="0" required /></label>
            <button>Simpan kesepakatan dan hitung ulang</button>
          </form>
          <button :disabled="order.channel === 'WhatsApp' && !order.finalized" @click="update('Catat penerimaan ' + money(order.amount_due_now), 'confirm-payment')">Konfirmasi {{ money(order.amount_due_now) }}</button>
          <button class="danger" @click="update('Batalkan dan kembalikan stok', 'status', {status:'cancelled'})">Batalkan</button>
        </template>
        <template v-if="['confirmed','in_production'].includes(order.status)">
          <button v-if="order.payment_status === 'partial'" @click="update('Catat pelunasan ' + money(order.remaining_amount), 'confirm-remaining-payment')">Terima pelunasan {{ money(order.remaining_amount) }}</button>
          <button v-if="order.status === 'confirmed'" @click="update('Mulai produksi', 'status', {status:'in_production'})">Mulai dibuat</button>
          <button v-else :disabled="order.payment_status !== 'paid'" @click="update('Selesaikan pesanan', 'status', {status:'completed'})">Selesai</button>
          <details>
            <summary>Catat pengembalian dana</summary>
            <form class="grid gap-3 mt-3" @submit.prevent="update('Dana sudah ditransfer kembali, debit kas dan batalkan pesanan', 'commerce', { ...refund, action: 'refund' })">
              <label>Alasan <input v-model="refund.reason" required minlength="4" /></label>
              <label><input v-model="refund.restock" type="checkbox" /> Kembalikan barang yang masih layak ke stok</label>
              <button class="danger">Dana {{ money(order.paid_amount) }} sudah dikembalikan</button>
            </form>
          </details>
        </template>
      </fieldset>
    </template>
  </main>
</template>

<style scoped>
h2 {font-weight:700}
input:not([type=checkbox]) {display:block;width:100%;border:1px solid #94a3b8;padding:.7rem;border-radius:.7rem}
button {background:#334155;color:white;border-radius:.75rem;padding:.8rem 1rem;margin-right:.5rem}
button.danger {background:#be123c}
button:disabled {opacity:.5}
</style>

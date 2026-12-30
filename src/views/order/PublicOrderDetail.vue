<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useOrder } from '@/composables/useOrder'
import { apiJson } from '@/lib/apiFetch'

const route = useRoute()
const { getOrderById, loading, error } = useOrder()
const order = ref()
const busy = ref(false)
const notice = ref('')
const delivery = reactive({ delivery_address: '', shipping_cost: 0, shipping_option_name: '' })
const refund = reactive({ reason: '', restock: false })
const money = (amount: number) => 'Rp' + Number(amount).toLocaleString('id-ID')
const date = (iso: string) => new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB'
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
        <p v-if="order.promo">Promo {{ order.promo.code }} −{{ money(order.promo.discount) }}</p>
        <h2>Total {{ money(order.total_price) }} · {{ order.payment_method_name }}</h2>
        <p>{{ order.status }} · {{ order.payment_status }} · Diterima {{ money(order.paid_amount) }} · Sisa setelah DP {{ money(order.remaining_amount) }}</p>
        <p v-for="event in order.payments" :key="event.at">{{ date(event.at) }} · Admin #{{ event.actor }} · {{ event.type }} {{ money(event.amount) }}</p>
        <p>{{ order.refund_reason }}</p>
      </section>
      <fieldset :disabled="busy" class="glass p-5 rounded-2xl space-y-4">
        <template v-if="order.status === 'pending'">
          <p v-if="order.reservation_expires_at">Batas bayar {{ date(order.reservation_expires_at) }}</p>
          <a v-if="order.reminders" class="underline" :href="reminder()" target="_blank" rel="noreferrer">Siapkan pengingat WhatsApp atas izin pelanggan</a>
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

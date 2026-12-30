<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
    @click.self="emit('close')"
  >
    <section
      ref="dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-modal-title"
      class="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      @keydown.esc.prevent="emit('close')"
      @keydown.tab="keepFocusInside"
    >
      <header class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
        <div>
          <h2 id="transaction-modal-title" class="text-xl font-bold text-slate-900">
            {{ isEdit ? 'Ubah transaksi' : 'Catat transaksi' }}
          </h2>
          <p class="mt-1 text-sm text-slate-500">Isi informasi dasar agar laporan kas tetap rapi.</p>
        </div>
        <button
          type="button"
          class="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          aria-label="Tutup formulir transaksi"
          @click="emit('close')"
        >
          <X class="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <form class="space-y-5 px-5 py-5 sm:px-7 sm:py-6" @submit.prevent="handleSubmit">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label for="transaction-fund" class="mb-1.5 block text-sm font-semibold text-slate-700">Akun dana</label>
            <select
              id="transaction-fund"
              v-model.number="form.fund_account_id"
              required
              :disabled="isEdit"
              class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100 disabled:bg-slate-100"
            >
              <option :value="0" disabled>Pilih akun dana</option>
              <option v-for="fund in funds" :key="fund.id" :value="fund.id">{{ fund.name }}</option>
            </select>
            <p class="mt-1 text-xs text-slate-500">Pilih pos kas tempat transaksi ini dicatat.</p>
          </div>

          <div>
            <label for="transaction-date" class="mb-1.5 block text-sm font-semibold text-slate-700">Tanggal transaksi</label>
            <input
              id="transaction-date"
              v-model="form.transaction_date"
              type="date"
              required
              class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div>
            <label for="transaction-direction" class="mb-1.5 block text-sm font-semibold text-slate-700">Jenis transaksi</label>
            <select
              id="transaction-direction"
              v-model="form.type"
              required
              class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
            >
              <option value="credit">Uang masuk</option>
              <option value="debit">Uang keluar</option>
            </select>
          </div>

          <div>
            <label for="transaction-amount" class="mb-1.5 block text-sm font-semibold text-slate-700">Nominal (Rp)</label>
            <input
              id="transaction-amount"
              v-model.number="form.amount"
              type="number"
              inputmode="decimal"
              min="0.01"
              max="9999999999999.99"
              step="0.01"
              required
              class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
              placeholder="Contoh: 150000"
            />
          </div>

          <div>
            <label for="transaction-category" class="mb-1.5 block text-sm font-semibold text-slate-700">Kategori</label>
            <select
              id="transaction-category"
              v-model="form.category"
              required
              class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
            >
              <option v-for="category in categories" :key="category.value" :value="category.value">{{ category.label }}</option>
            </select>
          </div>

          <div>
            <label for="transaction-method" class="mb-1.5 block text-sm font-semibold text-slate-700">Metode pembayaran</label>
            <select
              id="transaction-method"
              v-model="form.payment_method"
              class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
            >
              <option value="">Belum ditentukan</option>
              <option value="transfer">Transfer bank</option>
              <option value="cash">Tunai</option>
              <option value="qris">QRIS</option>
              <option value="other">Lainnya</option>
            </select>
          </div>

          <div class="sm:col-span-2">
            <label for="transaction-reference" class="mb-1.5 block text-sm font-semibold text-slate-700">Nomor bukti / referensi <span class="font-normal text-slate-500">(opsional)</span></label>
            <input
              id="transaction-reference"
              v-model="form.reference_number"
              type="text"
              maxlength="100"
              class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
              placeholder="Contoh: nomor kuitansi atau transfer"
            />
          </div>

          <div class="sm:col-span-2">
            <label for="transaction-description" class="mb-1.5 block text-sm font-semibold text-slate-700">Catatan transaksi</label>
            <textarea
              id="transaction-description"
              v-model.trim="form.description"
              required
              minlength="3"
              maxlength="1000"
              rows="3"
              class="w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
              placeholder="Jelaskan transaksi secara singkat"
            />
          </div>
        </div>

        <p v-if="isEdit" class="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Perubahan akan menyimpan nilai sebelumnya sebagai riwayat audit.
        </p>

        <div class="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            class="min-h-12 rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
            @click="emit('close')"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="loading || !funds.length"
            class="inline-flex min-h-12 items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            {{ loading ? 'Menyimpan…' : isEdit ? 'Simpan perubahan' : 'Simpan transaksi' }}
          </button>
        </div>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { Loader2, X } from 'lucide-vue-next';
import type { FundAccount, FinanceTransaction, TransactionType } from '@/types/finance';

const props = defineProps<{
  isOpen: boolean;
  funds: FundAccount[];
  initialData?: FinanceTransaction | null;
  loading?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  success: [data: {
    id?: number;
    fund_account_id: number;
    amount: number;
    type: TransactionType;
    description: string;
    transaction_date: string;
    category: string;
    payment_method: string | null;
    reference_number: string | null;
  }];
}>();

const categories = [
  { value: 'penjualan', label: 'Penjualan' },
  { value: 'pengembalian', label: 'Pengembalian dana' },
  { value: 'bahan_baku', label: 'Bahan baku' },
  { value: 'tenaga_kerja', label: 'Tenaga kerja' },
  { value: 'biaya_order', label: 'Biaya pesanan' },
  { value: 'operasional', label: 'Operasional' },
  { value: 'pemasaran', label: 'Pemasaran' },
  { value: 'transportasi', label: 'Transportasi' },
  { value: 'modal', label: 'Modal' },
  { value: 'pemasukan', label: 'Pemasukan' },
  { value: 'pengeluaran', label: 'Pengeluaran' },
  { value: 'lainnya', label: 'Lainnya' },
];

const dialog = ref<HTMLElement | null>(null);
const isEdit = ref(false);
const previousFocus = ref<HTMLElement | null>(null);
const form = ref({
  fund_account_id: 0,
  amount: 0,
  type: 'credit' as TransactionType,
  description: '',
  transaction_date: '',
  category: 'lainnya',
  payment_method: '',
  reference_number: '',
});

const today = () => {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

watch(() => props.isOpen, async (open) => {
  if (!open) {
    previousFocus.value?.focus();
    previousFocus.value = null;
    return;
  }

  previousFocus.value = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  isEdit.value = !!props.initialData;
  const initial = props.initialData;
  form.value = {
    fund_account_id: initial?.fund_account_id || props.funds[0]?.id || 0,
    amount: Number(initial?.amount || 0),
    type: initial?.type || 'credit',
    description: initial?.description || '',
    transaction_date: initial?.transaction_date || today(),
    category: initial?.category || 'lainnya',
    payment_method: initial?.payment_method || '',
    reference_number: initial?.reference_number || '',
  };
  await nextTick();
  dialog.value?.querySelector<HTMLElement>('#transaction-fund:not([disabled]), input:not([disabled]), select:not([disabled])')?.focus();
}, { immediate: true });

const keepFocusInside = (event: KeyboardEvent) => {
  if (event.key !== 'Tab' || !dialog.value) return;
  const focusable = Array.from(dialog.value.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
  ));
  if (!focusable.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!first || !last) return;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
};

const handleSubmit = () => {
  emit('success', {
    ...form.value,
    id: props.initialData?.id,
    payment_method: form.value.payment_method || null,
    reference_number: form.value.reference_number.trim() || null,
  });
};
</script>

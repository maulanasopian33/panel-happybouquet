<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:p-6"
    @click.self="emit('close')"
  >
    <section
      ref="dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-modal-title"
      class="h-[100dvh] max-h-[100dvh] w-full max-w-2xl overflow-y-auto rounded-none bg-white shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-2xl"
      @keydown.esc.prevent="emit('close')"
      @keydown.tab="keepFocusInside"
    >
      <header class="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3 sm:px-7 sm:py-4">
        <div>
          <h2 id="transaction-modal-title" class="text-xl font-bold text-slate-900">
            {{ isEdit ? 'Ubah transaksi' : 'Catat transaksi' }}
          </h2>
          <p class="mt-1 text-sm text-slate-500">Isi informasi dasar agar laporan kas tetap rapi.</p>
        </div>
        <button
          type="button"
          class="flex h-12 w-12 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          aria-label="Tutup formulir transaksi"
          @click="emit('close')"
        >
          <X class="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <form class="space-y-5 px-4 py-4 sm:px-7 sm:py-6" @submit.prevent="handleSubmit">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label for="quick-entry-template" class="mb-1.5 block text-sm font-semibold text-slate-700">Isi cepat (opsional)</label>
            <select id="quick-entry-template" v-model="selectedTemplate" class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100" @change="applyTemplate">
              <option value="">Pilih template pencatatan</option>
              <option v-for="template in quickTemplates" :key="template.label" :value="template.label">{{ template.label }}</option>
            </select>
            <p class="mt-1 text-xs text-slate-500">Template mengisi jenis, kategori, dan catatan awal. Periksa kembali sebelum menyimpan.</p>
          </div>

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

          <div class="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
            <div>
              <h3 class="font-semibold text-slate-900">Bukti transaksi (opsional)</h3>
              <p class="mt-1 text-xs leading-5 text-slate-600">Gambar atau PDF maksimal 5 MB per file. OCR berjalan di browser dan hasilnya hanya saran untuk Anda tinjau.</p>
            </div>
            <label for="transaction-evidence" class="block text-sm font-medium text-slate-700">Pilih bukti
              <input
                id="transaction-evidence"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                multiple
                class="mt-1.5 block min-h-12 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-rose-50 file:px-3 file:py-1.5 file:font-semibold file:text-rose-800"
                @change="selectEvidence"
              />
            </label>
            <ul v-if="evidenceFiles.length" class="space-y-1 text-xs text-slate-600" aria-label="Bukti yang akan diunggah">
              <li v-for="(file, index) in evidenceFiles" :key="`${file.name}-${index}`" class="flex items-center justify-between gap-2">
                <span class="truncate">{{ file.name }} · {{ formatFileSize(file.size) }}</span>
                <button type="button" class="min-h-11 min-w-11 rounded px-2 font-semibold text-rose-800 hover:bg-rose-100" :aria-label="`Hapus ${file.name} dari daftar unggahan`" @click="removeEvidence(index)">Hapus</button>
              </li>
            </ul>
            <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button type="button" :disabled="scanning || !ocrFile" class="min-h-12 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 disabled:opacity-50" @click="scanReceipt">
                {{ scanning ? 'Membaca bukti…' : 'Baca saran dari gambar' }}
              </button>
              <button v-if="ocrSuggestion" type="button" class="min-h-12 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-sm font-semibold text-emerald-900" @click="applyOcrSuggestion">Terapkan saran OCR</button>
            </div>
            <p v-if="ocrSuggestion" class="text-xs leading-5 text-emerald-900" role="status" aria-live="polite">
              Saran: {{ ocrSuggestion.description || 'uraian belum terbaca' }}<span v-if="ocrSuggestion.amount"> · {{ formatMoney(ocrSuggestion.amount) }}</span><span v-if="ocrSuggestion.date"> · {{ ocrSuggestion.date }}</span>. Periksa kembali sebelum menyimpan.
            </p>
            <p v-if="ocrError" class="text-xs text-rose-800" role="alert">{{ ocrError }}</p>
          </div>
        </div>

        <p v-if="isEdit" class="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Perubahan akan menyimpan nilai sebelumnya sebagai riwayat audit.
        </p>

        <div class="sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-col gap-2 border-t border-slate-100 bg-white/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mx-0 sm:mb-0 sm:flex-row sm:justify-end sm:gap-3 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-4">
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
    evidence_files: File[];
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
const selectedTemplate = ref('');
const evidenceFiles = ref<File[]>([]);
const ocrFile = ref<File | null>(null);
const scanning = ref(false);
const ocrError = ref('');
const ocrSuggestion = ref<{ date?: string; amount?: number; description?: string } | null>(null);
const quickTemplates = [
  { label: 'Penjualan tunai', type: 'credit' as const, category: 'penjualan', description: 'Penerimaan penjualan tunai' },
  { label: 'Pembelian bahan', type: 'debit' as const, category: 'bahan_baku', description: 'Pembelian bahan baku' },
  { label: 'Biaya operasional', type: 'debit' as const, category: 'operasional', description: 'Biaya operasional usaha' },
  { label: 'Biaya transportasi', type: 'debit' as const, category: 'transportasi', description: 'Biaya transportasi usaha' },
];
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
  selectedTemplate.value = '';
  evidenceFiles.value = [];
  ocrFile.value = null;
  ocrError.value = '';
  ocrSuggestion.value = null;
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

const applyTemplate = () => {
  const template = quickTemplates.find((item) => item.label === selectedTemplate.value);
  if (!template) return;
  form.value.type = template.type;
  form.value.category = template.category;
  form.value.description = template.description;
};

const selectEvidence = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const selected = Array.from(input.files || []);
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  const accepted = selected.filter((file) => file.size <= 5 * 1024 * 1024 && allowedTypes.includes(file.type));
  if (accepted.length !== selected.length) ocrError.value = 'Gunakan JPG, PNG, WebP, atau PDF; setiap file maksimal 5 MB.';
  if (evidenceFiles.value.length + accepted.length > 20) ocrError.value = 'Maksimal 20 file bukti per transaksi.';
  evidenceFiles.value = [...evidenceFiles.value, ...accepted].slice(0, 20);
  ocrFile.value = accepted.find((file) => file.type.startsWith('image/')) || null;
  ocrSuggestion.value = null;
  input.value = '';
};

const removeEvidence = (index: number) => {
  evidenceFiles.value.splice(index, 1);
};

const formatFileSize = (size: number) => `${(size / 1024 / 1024).toFixed(2)} MB`;
const formatMoney = (amount: number) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(amount);

const scanReceipt = async () => {
  if (!ocrFile.value) return;
  scanning.value = true;
  ocrError.value = '';
  let worker: Awaited<ReturnType<typeof import('tesseract.js').createWorker>> | null = null;
  try {
    const { createWorker } = await import('tesseract.js');
    worker = await createWorker('ind');
    const result = await worker.recognize(ocrFile.value);
    const text = result.data.text.trim();
    const dateText = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/)?.[0]
      || text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)?.[0];
    let suggestedDate: string | undefined;
    if (dateText) {
      if (/^\d{4}-/.test(dateText)) suggestedDate = dateText;
      else {
        const parts = dateText.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
        const [day, month, fullYear] = parts ? [parts[1], parts[2], parts[3]] : [];
        if (day && month && fullYear) suggestedDate = `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }
    }
    const amounts = [...text.matchAll(/(?:rp\s*)?(\d[\d.,]{2,})/gi)]
      .map((match) => String(match[1]))
      .map((value) => Number(value.replace(/[.,](?=\d{3}(?:\D|$))/g, '').replace(',', '.')))
      .filter((value) => Number.isFinite(value) && value > 0 && value <= 9999999999999.99)
      .sort((a, b) => b - a);
    const description = text.split(/\r?\n/).map((line) => line.trim()).find((line) => line.length >= 4)?.slice(0, 1000);
    ocrSuggestion.value = { date: suggestedDate, amount: amounts[0], description };
    if (!suggestedDate && !amounts.length && !description) {
      ocrError.value = 'Teks pada gambar belum dapat dibaca. Isi data secara manual.';
    }
  } catch (error) {
    ocrError.value = error instanceof Error ? `OCR gagal: ${error.message}` : 'OCR gagal. Isi data secara manual.';
  } finally {
    if (worker) await worker.terminate();
    scanning.value = false;
  }
};

const applyOcrSuggestion = () => {
  if (!ocrSuggestion.value) return;
  if (ocrSuggestion.value.date) form.value.transaction_date = ocrSuggestion.value.date;
  if (ocrSuggestion.value.amount) form.value.amount = ocrSuggestion.value.amount;
  if (ocrSuggestion.value.description) form.value.description = ocrSuggestion.value.description;
};

const handleSubmit = () => {
  emit('success', {
    ...form.value,
    id: props.initialData?.id,
    payment_method: form.value.payment_method || null,
    reference_number: form.value.reference_number.trim() || null,
    evidence_files: [...evidenceFiles.value],
  });
};
</script>

<template>
  <main class="space-y-6 pb-24 md:pb-8">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-sm font-semibold text-rose-700">Keuangan</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Buku kas</h1>
        <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Telusuri uang masuk dan keluar. Pembatalan transaksi akan membuat catatan pembalikan, bukan menghapus riwayat.</p>
      </div>
      <button
        type="button"
        class="hidden min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 sm:inline-flex"
        @click="openCreateModal"
      >
        <Plus class="h-5 w-5" aria-hidden="true" />
        Catat transaksi
      </button>
    </header>

    <Teleport to="body">
      <button
        v-if="!isModalOpen && !transactionToReverse"
        type="button"
        class="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-[#d4af37]/50 bg-[#181818] px-5 text-base font-semibold text-[#faf8f4] shadow-lg shadow-slate-950/20 transition-colors hover:bg-[#2b2a26] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85600e] sm:hidden"
        @click="openCreateModal"
      >
        <Plus class="h-5 w-5 text-[#f6e291]" aria-hidden="true" />
        Catat transaksi
      </button>
    </Teleport>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="filter-title">
      <div class="mb-4 flex items-center gap-2">
        <Filter class="h-4 w-4 text-slate-500" aria-hidden="true" />
        <h2 id="filter-title" class="text-sm font-bold text-slate-900">Filter transaksi</h2>
      </div>
      <form class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="applyFilters">
        <div>
          <label for="ledger-from" class="mb-1.5 block text-sm font-medium text-slate-700">Dari tanggal</label>
          <input id="ledger-from" v-model="filters.from" type="date" class="filter-input" />
        </div>
        <div>
          <label for="ledger-to" class="mb-1.5 block text-sm font-medium text-slate-700">Sampai tanggal</label>
          <input id="ledger-to" v-model="filters.to" type="date" class="filter-input" />
        </div>
        <div>
          <label for="ledger-fund" class="mb-1.5 block text-sm font-medium text-slate-700">Pos dana</label>
          <select id="ledger-fund" v-model.number="filters.fund_account_id" class="filter-input">
            <option :value="0">Semua pos dana</option>
            <option v-for="fund in funds" :key="fund.id" :value="fund.id">{{ fund.name }}</option>
          </select>
        </div>
        <div>
          <label for="ledger-type" class="mb-1.5 block text-sm font-medium text-slate-700">Arah transaksi</label>
          <select id="ledger-type" v-model="filters.type" class="filter-input">
            <option value="">Semua arah</option>
            <option value="credit">Uang masuk</option>
            <option value="debit">Uang keluar</option>
          </select>
        </div>
        <div>
          <label for="ledger-category" class="mb-1.5 block text-sm font-medium text-slate-700">Kategori</label>
          <select id="ledger-category" v-model="filters.category" class="filter-input">
            <option value="">Semua kategori</option>
            <option v-for="category in categories" :key="category.value" :value="category.value">{{ category.label }}</option>
          </select>
        </div>
        <div class="sm:col-span-2">
          <label for="ledger-query" class="mb-1.5 block text-sm font-medium text-slate-700">Cari catatan / nomor bukti</label>
          <input id="ledger-query" v-model.trim="filters.q" type="search" maxlength="100" placeholder="Ketik kata kunci…" class="filter-input" />
        </div>
        <div class="flex items-end gap-2">
          <button type="submit" class="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600">
            <Search class="h-4 w-4" aria-hidden="true" />
            Terapkan
          </button>
          <button type="button" class="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" aria-label="Reset filter" @click="resetFilters">
            <RotateCcw class="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
      <p v-if="filterError" class="mt-3 text-sm font-medium text-rose-700" role="alert">{{ filterError }}</p>
    </section>

    <p v-if="fundError" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{{ fundError }}</p>
    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{{ error }}</p>

    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-labelledby="ledger-list-title">
      <div class="flex flex-col gap-2 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h2 id="ledger-list-title" class="font-bold text-slate-900">Riwayat transaksi</h2>
          <p class="mt-1 text-sm text-slate-500" aria-live="polite">{{ totalTransactions.toLocaleString('id-ID') }} transaksi ditemukan</p>
        </div>
        <button type="button" class="inline-flex min-h-11 items-center gap-2 self-start rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 sm:self-auto" @click="refreshLedger">
          <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
          Muat ulang
        </button>
      </div>

      <div v-if="loading && transactions.length === 0" class="px-4 py-16 text-center" role="status" aria-live="polite">
        <Loader2 class="mx-auto h-8 w-8 animate-spin text-rose-700" aria-hidden="true" />
        <p class="mt-3 text-sm text-slate-600">Memuat riwayat transaksi…</p>
      </div>
      <div v-else-if="!loading && transactions.length === 0" class="px-4 py-16 text-center">
        <Wallet class="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
        <p class="mt-3 font-semibold text-slate-800">Belum ada transaksi pada filter ini</p>
        <p class="mt-1 text-sm text-slate-500">Ubah rentang atau filter, atau catat transaksi baru.</p>
      </div>

      <div v-else>
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full min-w-[820px] text-left">
            <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" class="px-5 py-3">Tanggal</th>
                <th scope="col" class="px-5 py-3">Jenis / kategori</th>
                <th scope="col" class="px-5 py-3">Pos dana / bukti</th>
                <th scope="col" class="px-5 py-3">Catatan</th>
                <th scope="col" class="px-5 py-3 text-right">Nominal</th>
                <th scope="col" class="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="transaction in transactions" :key="transaction.id" class="hover:bg-slate-50/70">
                <td class="whitespace-nowrap px-5 py-4 text-sm text-slate-700">{{ formatDate(transaction.transaction_date) }}</td>
                <td class="px-5 py-4">
                  <span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold" :class="transaction.type === 'credit' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'">
                    {{ transaction.type === 'credit' ? 'Masuk' : 'Keluar' }}
                  </span>
                  <p class="mt-1 text-xs text-slate-500">{{ categoryLabel(transaction.category) }}</p>
                  <span class="mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="transaction.tax_review_status === 'reviewed' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'">
                    {{ transaction.tax_review_status === 'reviewed' ? 'Pajak ditinjau' : 'Tinjau klasifikasi' }}
                  </span>
                </td>
                <td class="px-5 py-4 text-sm text-slate-700">
                  <p>{{ transaction.fundAccount?.name || fundName(transaction.fund_account_id) }}</p>
                  <p class="mt-1 text-xs text-slate-500">{{ transaction.reference_number || referenceLabel(transaction) }}</p>
                  <div v-if="transaction.evidence?.length" class="mt-2 space-y-1">
                    <div v-for="evidence in transaction.evidence" :key="evidence.id" class="flex items-center gap-1">
                      <button type="button" class="max-w-40 truncate text-left text-xs font-medium text-rose-800 underline decoration-rose-300 underline-offset-2 hover:text-rose-950" @click="downloadTransactionEvidence(evidence)">
                        {{ evidence.original_name }}
                      </button>
                      <button type="button" class="inline-flex h-8 w-8 items-center justify-center rounded text-slate-500 hover:bg-rose-50 hover:text-rose-800" :aria-label="`Arsipkan bukti ${evidence.original_name}`" @click="archiveTransactionEvidence(evidence.id)">
                        <Trash2 class="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </td>
                <td class="max-w-xs px-5 py-4 text-sm text-slate-700">
                  <p class="line-clamp-2">{{ transaction.description || 'Tanpa catatan' }}</p>
                  <p v-if="transaction.reversal_of_id" class="mt-1 text-xs font-medium text-amber-700">Pembalikan transaksi #{{ transaction.reversal_of_id }}</p>
                </td>
                <td class="whitespace-nowrap px-5 py-4 text-right text-sm font-bold tabular-nums" :class="transaction.type === 'credit' ? 'text-emerald-700' : 'text-rose-700'">
                  {{ transaction.type === 'credit' ? '+' : '−' }} {{ formatMoney(transaction.amount) }}
                </td>
                <td class="px-5 py-4">
                  <div v-if="transaction.reference_type === 'manual' && !transaction.reversal_of_id" class="flex justify-end gap-1">
                    <button type="button" class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" :aria-label="`Ubah transaksi ${transaction.description || transaction.id}`" @click="openEditModal(transaction)">
                      <Pencil class="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button type="button" class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" :aria-label="`Buat pembalikan transaksi ${transaction.description || transaction.id}`" @click="requestReversal(transaction)">
                      <Undo2 class="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <span v-else class="block text-right text-xs text-slate-500">{{ transaction.reversal_of_id ? 'Riwayat pembalikan' : 'Otomatis' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul class="divide-y divide-slate-100 md:hidden" aria-label="Daftar transaksi">
          <li v-for="transaction in transactions" :key="transaction.id" class="space-y-3 p-4">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold text-slate-900">{{ transaction.description || 'Tanpa catatan' }}</p>
                <p class="mt-1 text-sm text-slate-500">{{ formatDate(transaction.transaction_date) }} · {{ transaction.fundAccount?.name || fundName(transaction.fund_account_id) }}</p>
              </div>
              <span class="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold" :class="transaction.type === 'credit' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'">
                {{ transaction.type === 'credit' ? 'Masuk' : 'Keluar' }}
              </span>
            </div>
            <div class="flex items-end justify-between gap-3">
              <div class="text-xs text-slate-500">
                <p>{{ categoryLabel(transaction.category) }}</p>
                <p v-if="transaction.reference_number" class="mt-1">Bukti: {{ transaction.reference_number }}</p>
                <p v-if="transaction.reversal_of_id" class="mt-1 text-amber-700">Pembalikan #{{ transaction.reversal_of_id }}</p>
                <div v-if="transaction.evidence?.length" class="mt-2 space-y-1">
                  <div v-for="evidence in transaction.evidence" :key="evidence.id" class="flex items-center gap-1">
                    <button type="button" class="max-w-40 truncate text-left font-medium text-rose-800 underline underline-offset-2" @click="downloadTransactionEvidence(evidence)">
                      {{ evidence.original_name }}
                    </button>
                    <button type="button" class="inline-flex h-8 w-8 items-center justify-center rounded text-slate-500 hover:bg-rose-50 hover:text-rose-800" :aria-label="`Arsipkan bukti ${evidence.original_name}`" @click="archiveTransactionEvidence(evidence.id)">
                      <Trash2 class="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
              <p class="whitespace-nowrap text-sm font-bold tabular-nums" :class="transaction.type === 'credit' ? 'text-emerald-700' : 'text-rose-700'">
                {{ transaction.type === 'credit' ? '+' : '−' }} {{ formatMoney(transaction.amount) }}
              </p>
            </div>
            <div v-if="transaction.reference_type === 'manual' && !transaction.reversal_of_id" class="flex gap-2 border-t border-slate-100 pt-2">
              <button type="button" class="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" @click="openEditModal(transaction)">
                <Pencil class="h-4 w-4" aria-hidden="true" /> Ubah
              </button>
              <button type="button" class="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-rose-200 text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" @click="requestReversal(transaction)">
                <Undo2 class="h-4 w-4" aria-hidden="true" /> Balik transaksi
              </button>
            </div>
          </li>
        </ul>
      </div>

      <nav v-if="totalPages > 1" class="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5" aria-label="Halaman transaksi">
        <p class="text-sm text-slate-600">Halaman {{ page }} dari {{ totalPages }}</p>
        <div class="flex gap-2">
          <button type="button" class="min-h-11 flex-1 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none" :disabled="page <= 1 || loading" @click="loadTransactions(page - 1)">Sebelumnya</button>
          <button type="button" class="min-h-11 flex-1 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none" :disabled="page >= totalPages || loading" @click="loadTransactions(page + 1)">Berikutnya</button>
        </div>
      </nav>
    </section>

    <TransactionFormModal
      :is-open="isModalOpen"
      :funds="funds"
      :initial-data="editingTransaction"
      :loading="loading"
      @close="closeTransactionModal"
      @success="saveTransaction"
    />

    <div v-if="transactionToReverse" class="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4" @click.self="closeReversal">
      <section ref="reversalDialog" role="alertdialog" aria-modal="true" aria-labelledby="reverse-title" aria-describedby="reverse-description" class="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6" @keydown.esc.prevent="closeReversal" @keydown.tab="keepReversalFocusInside">
        <h2 id="reverse-title" class="text-lg font-bold text-slate-950">Buat pembalikan transaksi</h2>
        <p id="reverse-description" class="mt-2 text-sm leading-6 text-slate-600">Transaksi asli tidak dihapus. Sistem mencatat transaksi lawan untuk menyesuaikan saldo dan menjaga jejak audit.</p>
        <p class="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{{ transactionToReverse.description }} · {{ formatMoney(transactionToReverse.amount) }}</p>
        <label for="reversal-reason" class="mb-1.5 mt-4 block text-sm font-semibold text-slate-700">Alasan pembalikan</label>
        <textarea id="reversal-reason" ref="reversalReasonField" v-model.trim="reversalReason" required minlength="3" maxlength="500" rows="3" class="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100" placeholder="Contoh: nominal transaksi salah" />
        <div class="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" class="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" @click="closeReversal">Batal</button>
          <button type="button" :disabled="loading || reversalReason.length < 3" class="min-h-11 rounded-xl bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50" @click="confirmReversal">
            {{ loading ? 'Memproses…' : 'Konfirmasi pembalikan' }}
          </button>
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { Filter, Loader2, Pencil, Plus, RefreshCw, RotateCcw, Search, Trash2, Undo2, Wallet } from 'lucide-vue-next';
import { useFinance } from '@/composables/useFinance';
import { useToast } from '@/composables/useToast';
import TransactionFormModal from '@/components/finance/TransactionFormModal.vue';
import type { FinanceTransaction, FinanceTransactionFilters, FundAccount, TransactionType } from '@/types/finance';
import type { FinancialEvidence } from '@/types/finance';

const {
  funds, transactions, loading, error, totalTransactions,
  fetchFundsSummary, fetchTransactions, createTransaction, updateTransaction, deleteTransaction, uploadEvidence, downloadEvidence, deleteEvidence,
} = useFinance();
const toast = useToast();
const fundError = ref('');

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
  { value: 'cadangan_upah', label: 'Cadangan upah' },
  { value: 'alokasi_internal', label: 'Alokasi internal' },
  { value: 'pemasukan', label: 'Pemasukan' },
  { value: 'pengeluaran', label: 'Pengeluaran' },
  { value: 'lainnya', label: 'Lainnya' },
];

const today = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};
const monthStart = () => `${today().slice(0, 7)}-01`;
const initialRange = () => ({ from: monthStart(), to: today() });

const filters = reactive({
  ...initialRange(),
  fund_account_id: 0,
  type: '' as '' | TransactionType,
  category: '',
  q: '',
});
const page = ref(1);
const pageSize = 20;
const filterError = ref('');
const isModalOpen = ref(false);
const editingTransaction = ref<FinanceTransaction | null>(null);
const transactionToReverse = ref<FinanceTransaction | null>(null);
const reversalReason = ref('');
const reversalDialog = ref<HTMLElement | null>(null);
const reversalReasonField = ref<HTMLTextAreaElement | null>(null);
const reversalPreviousFocus = ref<HTMLElement | null>(null);
const totalPages = computed(() => Math.max(1, Math.ceil(totalTransactions.value / pageSize)));

const formatMoney = (value: number | string) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value) || 0);

const formatDate = (value: string) => {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(date);
};

const categoryLabel = (value: string | null) =>
  categories.find((category) => category.value === value)?.label
  || (value ? value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : 'Lainnya');

const fundName = (id: number) => funds.value.find((fund: FundAccount) => fund.id === id)?.name || 'Pos dana';

const referenceLabel = (transaction: FinanceTransaction) => {
  const labels: Record<string, string> = {
    manual: 'Manual',
    order: 'Pesanan',
    public_order: 'Pesanan publik',
    cost_item: 'Biaya pesanan',
    profit_allocation: 'Alokasi internal',
  };
  const label = labels[transaction.reference_type] || 'Transaksi';
  return transaction.reference_id ? `${label} #${transaction.reference_id}` : label;
};

const requestFilters = (requestedPage: number): FinanceTransactionFilters => ({
  from: filters.from || undefined,
  to: filters.to || undefined,
  fund_account_id: filters.fund_account_id || undefined,
  type: filters.type || undefined,
  category: filters.category || undefined,
  q: filters.q || undefined,
  page: requestedPage,
  limit: pageSize,
});

const loadTransactions = async (requestedPage = 1) => {
  try {
    const result = await fetchTransactions(requestFilters(requestedPage));
    page.value = result.page;
  } catch {
    toast.error(error.value || 'Gagal memuat transaksi.');
  }
};

const refreshLedger = () => loadTransactions(page.value);
const refreshFunds = async () => {
  await fetchFundsSummary();
  fundError.value = error.value || '';
};

const applyFilters = async () => {
  filterError.value = '';
  if (filters.from && filters.to && filters.from > filters.to) {
    filterError.value = 'Tanggal awal harus sama dengan atau sebelum tanggal akhir.';
    return;
  }
  await loadTransactions(1);
};

const resetFilters = () => {
  Object.assign(filters, {
    ...initialRange(),
    fund_account_id: 0,
    type: '',
    category: '',
    q: '',
  });
  void applyFilters();
};

onMounted(async () => {
  await refreshFunds();
  await loadTransactions(1);
});

const openCreateModal = () => {
  editingTransaction.value = null;
  isModalOpen.value = true;
};

const openEditModal = (transaction: FinanceTransaction) => {
  editingTransaction.value = { ...transaction };
  isModalOpen.value = true;
};

const closeTransactionModal = () => {
  isModalOpen.value = false;
  editingTransaction.value = null;
};

const saveTransaction = async (data: {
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
}) => {
  try {
    const payload = {
      amount: data.amount,
      type: data.type,
      description: data.description,
      transaction_date: data.transaction_date,
      category: data.category,
      payment_method: data.payment_method,
      reference_number: data.reference_number,
    };
    let transactionId = data.id;
    if (data.id) {
      await updateTransaction(data.id, payload);
      toast.success('Transaksi berhasil diperbarui.');
    } else {
      const created = await createTransaction({
        ...payload,
        fund_account_id: data.fund_account_id,
        amount: data.amount,
        type: data.type,
        description: data.description,
      });
      transactionId = created.id;
      toast.success('Transaksi berhasil dicatat.');
    }
    if (transactionId && data.evidence_files.length) {
      const uploads = await Promise.allSettled(data.evidence_files.map((file) => uploadEvidence(transactionId!, file)));
      const failedUploads = uploads.filter((result) => result.status === 'rejected').length;
      if (failedUploads) {
        toast.error(`Transaksi tersimpan, tetapi ${failedUploads} bukti gagal diunggah. Buka kembali transaksi dan coba unggah ulang.`);
      }
    }
    closeTransactionModal();
    await refreshFunds();
    await loadTransactions(page.value);
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Transaksi gagal disimpan.');
  }
};

const requestReversal = (transaction: FinanceTransaction) => {
  reversalPreviousFocus.value = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  transactionToReverse.value = transaction;
  reversalReason.value = '';
  void nextTick(() => reversalReasonField.value?.focus());
};

const closeReversal = () => {
  transactionToReverse.value = null;
  void nextTick(() => {
    reversalPreviousFocus.value?.focus();
    reversalPreviousFocus.value = null;
  });
};

const keepReversalFocusInside = (event: KeyboardEvent) => {
  if (event.key !== 'Tab' || !reversalDialog.value) return;
  const focusable = Array.from(reversalDialog.value.querySelectorAll<HTMLElement>(
    'button:not([disabled]), textarea:not([disabled])'
  ));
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

const confirmReversal = async () => {
  if (!transactionToReverse.value || reversalReason.value.trim().length < 3) return;
  try {
    await deleteTransaction(transactionToReverse.value.id, reversalReason.value.trim());
    closeReversal();
    toast.success('Transaksi dibalik. Riwayat asli tetap tersimpan.');
    await refreshFunds();
    await loadTransactions(page.value);
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Pembalikan transaksi gagal.');
  }
};

const downloadTransactionEvidence = async (evidence: FinancialEvidence) => {
  try {
    const blob = await downloadEvidence(evidence.id);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = evidence.original_name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Bukti transaksi gagal diunduh.');
  }
};

const archiveTransactionEvidence = async (id: number) => {
  if (!window.confirm('Arsipkan bukti ini? Bukti tidak akan tampil lagi pada transaksi.')) return;
  try {
    await deleteEvidence(id);
    toast.success('Bukti berhasil diarsipkan.');
    await loadTransactions(page.value);
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Bukti gagal diarsipkan.');
  }
};
</script>

<style scoped>
.filter-input {
  min-height: 3rem;
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  background-color: #fff;
  padding: 0.75rem 0.875rem;
  color: #0f172a;
  outline: none;
}

.filter-input:focus-visible {
  border-color: #be123c;
  box-shadow: 0 0 0 2px rgb(255 228 230);
}
</style>

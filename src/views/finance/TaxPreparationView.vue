<template>
  <main class="space-y-6 pb-8">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-sm font-semibold text-rose-700">Keuangan · Persiapan tahunan</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Pusat persiapan SPT</h1>
        <p class="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Rapikan profil, klasifikasi, bukti, dan rekonsiliasi sebelum menyerahkan data kepada konsultan atau mengisi SPT resmi.</p>
      </div>
      <label class="block">
        <span class="mb-1.5 block text-sm font-semibold text-slate-700">Tahun pajak</span>
        <select v-model.number="year" class="field min-h-11 w-full sm:w-40" @change="loadWorkspace">
          <option v-for="item in yearOptions" :key="item" :value="item">{{ item }}</option>
        </select>
      </label>
    </header>

    <p v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{{ error }}</p>
    <p v-if="notice" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status" aria-live="polite">{{ notice }}</p>

    <section class="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5" aria-labelledby="scope-title">
      <h2 id="scope-title" class="font-bold text-amber-950">Catatan penting</h2>
      <p class="mt-1 text-sm leading-6 text-amber-900">Fitur ini menyiapkan bahan dan jejak audit saja. Klasifikasi tidak menentukan pajak terutang, dan sistem tidak mengirim atau mengisi SPT. Tinjau perlakuan pajak, bukti, dan kelengkapan data bersama konsultan/petugas pajak.</p>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="profile-title">
      <div class="mb-4">
        <h2 id="profile-title" class="text-lg font-bold text-slate-950">Profil wajib pajak</h2>
        <p class="mt-1 text-sm text-slate-500">Identitas disamarkan pada tampilan; nomor pajak disimpan terenkripsi di API.</p>
      </div>
      <form class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" @submit.prevent="saveProfile">
        <label class="field-label">Jenis wajib pajak
          <select v-model="profile.taxpayer_type" class="field" required>
            <option value="individual">Orang pribadi</option>
            <option value="entity">Badan usaha</option>
          </select>
        </label>
        <label class="field-label">Nama wajib pajak
          <input v-model.trim="profile.taxpayer_name" class="field" maxlength="200" />
        </label>
        <label class="field-label">NPWP / NIK
          <input v-model.trim="profile.tax_id" class="field" inputmode="numeric" maxlength="50" autocomplete="off" :placeholder="savedTaxId ? `Tersimpan ${savedTaxId}` : 'Masukkan jika ingin menyimpan'" />
          <span class="text-xs font-normal text-slate-500">Kosongkan untuk mempertahankan nomor yang tersimpan.</span>
        </label>
        <label class="field-label">Metode pembukuan
          <select v-model="profile.accounting_basis" class="field" required>
            <option value="cash">Basis kas</option>
            <option value="accrual">Basis akrual</option>
          </select>
        </label>
        <label class="field-label">Rezim / catatan pajak
          <input v-model.trim="profile.tax_regime" class="field" maxlength="100" placeholder="Isi sesuai arahan konsultan" />
        </label>
        <label class="field-label">Status PKP
          <select v-model="profile.is_pkp" class="field">
            <option value="unknown">Belum ditentukan</option>
            <option value="yes">Ya</option>
            <option value="no">Tidak</option>
          </select>
        </label>
        <label class="field-label">Awal periode fiskal
          <input v-model="profile.fiscal_start_date" type="date" class="field" required />
        </label>
        <label class="field-label">Akhir periode fiskal
          <input v-model="profile.fiscal_end_date" type="date" class="field" required />
        </label>
        <label class="field-label sm:col-span-2 xl:col-span-1">Catatan konsultan
          <textarea v-model.trim="profile.consultant_notes" class="field min-h-24" maxlength="5000" rows="3" placeholder="Catatan internal untuk ditinjau bersama konsultan" />
        </label>
        <div class="sm:col-span-2 xl:col-span-3">
          <button type="submit" :disabled="saving" class="action-primary">{{ saving ? 'Menyimpan…' : 'Simpan profil' }}</button>
        </div>
      </form>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="mapping-title">
      <div class="mb-4">
        <h2 id="mapping-title" class="text-lg font-bold text-slate-950">Pemetaan kategori untuk ditinjau</h2>
        <p class="mt-1 text-sm leading-6 text-slate-500">Pemetaan berlaku per tahun dan tidak mengubah transaksi lama secara diam-diam. Pilih klasifikasi hanya setelah dikonfirmasi pihak yang memahami pajak usaha.</p>
      </div>
      <div class="space-y-3">
        <article v-for="mapping in mappingForms" :key="mapping.operational_category" class="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2 xl:grid-cols-[1fr_1.2fr_1fr_1.3fr_auto] xl:items-end">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Kategori operasional</p>
            <p class="mt-1 font-semibold text-slate-900">{{ mapping.categoryLabel }}</p>
          </div>
          <label class="field-label">Label untuk bahan laporan
            <input v-model.trim="mapping.tax_label" class="field" maxlength="150" />
          </label>
          <label class="field-label">Kode (opsional)
            <input v-model.trim="mapping.tax_code" class="field" maxlength="100" />
          </label>
          <label class="field-label">Perlakuan untuk ditinjau
            <select v-model="mapping.tax_treatment" class="field">
              <option v-for="option in treatmentOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </label>
          <button type="button" class="action-secondary" :disabled="mapping.saving" @click="saveMapping(mapping)">
            {{ mapping.saving ? '…' : 'Simpan' }}
          </button>
          <label class="field-label sm:col-span-2 xl:col-span-5">Catatan / rujukan
            <input v-model.trim="mapping.notes" class="field" maxlength="2000" placeholder="Opsional — jangan tulis data identitas sensitif" />
          </label>
        </article>
      </div>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="report-title">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="report-title" class="text-lg font-bold text-slate-950">Checklist dan paket tahunan</h2>
          <p class="mt-1 text-sm text-slate-500">{{ annualReport?.fiscal_period.from || profile.fiscal_start_date }} – {{ annualReport?.fiscal_period.to || profile.fiscal_end_date }}</p>
        </div>
        <div class="flex flex-col gap-2 sm:flex-row">
          <button type="button" class="action-secondary" :disabled="!annualReport" @click="downloadCsv">Unduh CSV transaksi</button>
          <button type="button" class="action-secondary" :disabled="!annualReport" @click="downloadPdf">Unduh ringkasan PDF</button>
        </div>
      </div>
      <div v-if="annualReport" class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <article class="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p class="text-sm font-semibold text-amber-950">Perlu tinjauan klasifikasi</p>
          <p class="mt-2 text-2xl font-bold tabular-nums text-amber-950">{{ annualReport.review.needs_review }}</p>
        </article>
        <article class="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <p class="text-sm font-semibold text-rose-950">Belum ada bukti</p>
          <p class="mt-2 text-2xl font-bold tabular-nums text-rose-950">{{ annualReport.review.missing_evidence }}</p>
        </article>
        <article class="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p class="text-sm font-semibold text-emerald-950">Sudah ditinjau</p>
          <p class="mt-2 text-2xl font-bold tabular-nums text-emerald-950">{{ annualReport.review.reviewed }}</p>
        </article>
      </div>
      <div v-if="annualReport" class="mt-4 overflow-x-auto rounded-xl border border-slate-200">
        <table class="w-full min-w-[560px] text-left text-sm">
          <caption class="sr-only">Rekap saldo transaksi menurut klasifikasi untuk ditinjau</caption>
          <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr><th scope="col" class="px-4 py-3">Klasifikasi</th><th scope="col" class="px-4 py-3 text-right">Masuk</th><th scope="col" class="px-4 py-3 text-right">Keluar</th><th scope="col" class="px-4 py-3 text-right">Neto</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="treatment in treatmentOptions" :key="treatment.value">
              <th scope="row" class="px-4 py-3 font-medium text-slate-800">{{ treatment.label }}</th>
              <td class="px-4 py-3 text-right tabular-nums">{{ formatMoney(annualReport.totals[treatment.value]?.credit || 0) }}</td>
              <td class="px-4 py-3 text-right tabular-nums">{{ formatMoney(annualReport.totals[treatment.value]?.debit || 0) }}</td>
              <td class="px-4 py-3 text-right font-semibold tabular-nums">{{ formatMoney(annualReport.totals[treatment.value]?.net || 0) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="annualReport?.product_sales" class="mt-3 text-sm text-slate-600">Analisis produk: {{ annualReport.product_sales.products.length }} produk dengan penjualan tercatat pada periode fiskal.</p>
      <p v-else-if="loading" class="mt-4 text-sm text-slate-500" role="status">Memuat paket tahunan…</p>
      <div v-if="pendingTaxTransactions.length" class="mt-5">
        <h3 class="font-bold text-slate-900">Tinjau klasifikasi transaksi</h3>
        <p class="mt-1 text-sm text-slate-500">Pilih pemetaan yang sudah dikonfirmasi. Memilih “perlu ditinjau” akan membiarkan transaksi tetap ditandai belum selesai.</p>
        <ul class="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
          <li v-for="transaction in pendingTaxTransactions" :key="transaction.id" class="grid grid-cols-1 gap-3 p-3 sm:grid-cols-[1fr_1.2fr_auto] sm:items-center">
            <div class="min-w-0">
              <p class="truncate font-semibold text-slate-900">{{ transaction.description || 'Tanpa uraian' }}</p>
              <p class="mt-1 text-xs text-slate-500">{{ formatDate(transaction.transaction_date) }} · {{ categoryLabel(transaction.category) }} · {{ formatMoney(transaction.amount) }}</p>
            </div>
            <select v-model.number="pendingMappingIds[transaction.id]" class="field" :aria-label="`Pemetaan pajak transaksi ${transaction.id}`">
              <option :value="0" disabled>Pilih pemetaan yang dikonfirmasi</option>
              <option v-for="mapping in activeMappings" :key="mapping.id" :value="mapping.id">{{ mapping.tax_label }} · {{ treatmentLabel(mapping.tax_treatment) }}</option>
            </select>
            <button type="button" class="action-secondary" :disabled="!pendingMappingIds[transaction.id]" @click="saveTransactionReview(transaction.id)">Simpan tinjauan</button>
          </li>
        </ul>
      </div>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="bank-title">
      <div class="mb-4">
        <h2 id="bank-title" class="text-lg font-bold text-slate-950">Impor dan rekonsiliasi mutasi bank</h2>
        <p class="mt-1 text-sm leading-6 text-slate-500">CSV diproses di API untuk dicocokkan; file aslinya tidak disimpan. Kolom yang didukung: tanggal, uraian, nominal dan arah, atau kolom debit/kredit terpisah.</p>
      </div>
      <form class="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end" @submit.prevent="importCsv">
        <label class="field-label">Pos dana
          <select v-model.number="selectedFundId" class="field" required>
            <option :value="0" disabled>Pilih rekening/pos dana</option>
            <option v-for="fund in funds" :key="fund.id" :value="fund.id">{{ fund.name }}</option>
          </select>
        </label>
        <label class="field-label">File CSV
          <input ref="csvInput" type="file" accept=".csv,text/csv" class="field file:mr-3 file:rounded-lg file:border-0 file:bg-rose-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-rose-800" required />
        </label>
        <button type="submit" class="action-primary" :disabled="importing">{{ importing ? 'Mengimpor…' : 'Impor mutasi' }}</button>
      </form>
      <div class="mt-5">
        <h3 class="font-semibold text-slate-900">Impor tersimpan</h3>
        <ul v-if="bankImports.length" class="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
          <li v-for="item in bankImports" :key="item.id" class="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="font-medium text-slate-900">{{ item.original_name }}</p>
              <p class="text-xs text-slate-500">{{ item.fundAccount?.name || `Pos dana #${item.fund_account_id}` }} · {{ item.row_count }} baris · {{ formatDate(item.createdAt) }}</p>
            </div>
            <button type="button" class="action-secondary" @click="openBankImport(item.id)">Tinjau pencocokan</button>
          </li>
        </ul>
        <p v-else class="mt-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Belum ada berkas mutasi yang diimpor.</p>
      </div>
      <div v-if="selectedImport" class="mt-5 overflow-hidden rounded-xl border border-slate-200">
        <div class="border-b border-slate-100 bg-slate-50 p-4">
          <h3 class="font-bold text-slate-900">Baris mutasi · {{ selectedImport.original_name }}</h3>
          <p class="mt-1 text-xs text-slate-500">Baris duplikat dilewati. Cocokkan transaksi yang sudah ada atau buat catatan baru dari mutasi.</p>
        </div>
        <ul class="divide-y divide-slate-100">
          <li v-for="line in sortedLines" :key="line.id" class="space-y-3 p-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold text-slate-900">{{ line.description }}</p>
                <p class="mt-1 text-sm text-slate-500">{{ formatDate(line.transaction_date) }} · {{ line.reference_number || 'Tanpa nomor referensi' }}</p>
              </div>
              <p class="whitespace-nowrap font-bold tabular-nums" :class="line.type === 'credit' ? 'text-emerald-800' : 'text-rose-800'">{{ line.type === 'credit' ? '+' : '−' }}{{ formatMoney(line.amount) }}</p>
            </div>
            <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
              <span class="rounded-full px-3 py-1 text-xs font-semibold" :class="line.status === 'matched' ? 'bg-emerald-100 text-emerald-900' : line.status === 'duplicate' ? 'bg-slate-100 text-slate-700' : 'bg-amber-100 text-amber-900'">
                {{ line.status === 'matched' ? `Cocok #${line.matched_transaction_id}` : line.status === 'duplicate' ? 'Duplikat' : 'Belum dicocokkan' }}
              </span>
              <template v-if="line.status === 'unmatched'">
                <select v-model="lineCategories[line.id]" class="field min-h-10 sm:max-w-52" :aria-label="`Kategori transaksi untuk baris ${line.row_number}`">
                  <option v-for="category in categories" :key="category.value" :value="category.value">{{ category.label }}</option>
                </select>
                <button type="button" class="action-secondary" @click="createFromLine(line)">Catat sebagai transaksi</button>
                <button type="button" class="action-secondary" :disabled="loadingMatches[line.id]" @click="findMatches(line.id)">
                  {{ loadingMatches[line.id] ? 'Mencari…' : 'Cari kandidat cocok' }}
                </button>
              </template>
            </div>
            <div v-if="line.status === 'unmatched' && lineMatches[line.id]?.length" class="rounded-lg bg-emerald-50 p-3">
              <p class="mb-2 text-xs font-semibold text-emerald-950">Kandidat berdasarkan tanggal, nominal, arah, dan pos dana</p>
              <div class="flex flex-wrap gap-2">
                <button v-for="candidate in lineMatches[line.id]" :key="candidate.id" type="button" class="min-h-10 rounded-lg border border-emerald-200 bg-white px-3 text-left text-xs font-semibold text-emerald-900 hover:bg-emerald-100" @click="matchLine(line, candidate.id)">
                  Cocokkan #{{ candidate.id }} · {{ candidate.description || 'Tanpa catatan' }}
                </button>
              </div>
            </div>
          </li>
        </ul>
        <nav v-if="totalBankPages > 1" class="flex items-center justify-between border-t border-slate-100 p-3" aria-label="Halaman baris mutasi">
          <p class="text-sm text-slate-600">Halaman {{ bankPage }} dari {{ totalBankPages }}</p>
          <div class="flex gap-2">
            <button type="button" class="action-secondary" :disabled="bankPage <= 1" @click="bankPage--">Sebelumnya</button>
            <button type="button" class="action-secondary" :disabled="bankPage >= totalBankPages" @click="bankPage++">Berikutnya</button>
          </div>
        </nav>
      </div>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="period-close-title">
      <div class="mb-4">
        <h2 id="period-close-title" class="text-lg font-bold text-slate-950">Tutup / buka kembali periode</h2>
        <p class="mt-1 text-sm text-slate-500">Periode tertutup mengunci perubahan transaksi. Buka kembali hanya bila ada alasan dan otorisasi yang sesuai.</p>
      </div>
      <form class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_2fr_auto]" @submit.prevent="closePeriod">
        <label class="field-label">Tanggal awal
          <input v-model="periodForm.period_start" type="date" class="field" required />
        </label>
        <label class="field-label">Tanggal akhir
          <input v-model="periodForm.period_end" type="date" class="field" required />
        </label>
        <label class="field-label">Catatan penutupan
          <input v-model.trim="periodForm.close_note" class="field" maxlength="500" placeholder="Opsional" />
        </label>
        <button type="submit" class="action-primary self-end" :disabled="saving">Tutup periode</button>
      </form>
      <ul v-if="periodCloses.length" class="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
        <li v-for="period in periodCloses" :key="period.id" class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="font-semibold text-slate-900">{{ formatDate(period.period_start) }} – {{ formatDate(period.period_end) }}</p>
            <p class="mt-1 text-xs text-slate-500">{{ period.status === 'closed' ? 'Tertutup' : 'Dibuka kembali' }} · {{ period.close_note || period.reopen_reason || 'Tanpa catatan' }}</p>
          </div>
          <button v-if="period.status === 'closed'" type="button" class="action-secondary text-rose-800" @click="reopenPeriod(period)">Buka kembali</button>
          <span v-else class="text-sm font-medium text-slate-500">Periode terbuka</span>
        </li>
      </ul>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useFinance } from '@/composables/useFinance';
import type {
  AnnualTaxReport,
  FinancialBankImport,
  FinancialPeriodClose,
  FinancialTaxMapping,
  FinancialTaxProfile,
  FinanceTransaction,
} from '@/types/finance';

const {
  funds, fetchFundsSummary, fetchTaxProfile, saveTaxProfile,
  fetchTaxMappings, saveTaxMapping, fetchAnnualTaxReport, downloadAnnualTaxReportCsv,
  reviewTransactionTax,
  fetchPeriodCloses, closeFinancialPeriod, reopenFinancialPeriod,
  fetchBankImports, fetchBankImport, uploadBankCsv, fetchBankLineMatches,
  matchBankLine, createTransactionFromBankLine,
} = useFinance();
const currentYear = new Date().getFullYear();
const year = ref(currentYear);
const yearOptions = Array.from({ length: 5 }, (_, index) => currentYear - 2 + index);
const loading = ref(false);
const saving = ref(false);
const importing = ref(false);
const error = ref('');
const notice = ref('');
const annualReport = ref<AnnualTaxReport | null>(null);
const periodCloses = ref<FinancialPeriodClose[]>([]);
const bankImports = ref<FinancialBankImport[]>([]);
const selectedImport = ref<FinancialBankImport | null>(null);
const selectedFundId = ref(0);
const bankPage = ref(1);
const bankPageSize = 50;
const csvInput = ref<HTMLInputElement | null>(null);
const lineMatches = reactive<Record<number, FinanceTransaction[]>>({});
const lineCategories = reactive<Record<number, string>>({});
const loadingMatches = reactive<Record<number, boolean>>({});
const pendingMappingIds = reactive<Record<number, number>>({});
const savedTaxId = ref<string | null>(null);

const profile = reactive({
  taxpayer_type: 'individual',
  taxpayer_name: '',
  tax_id: '',
  accounting_basis: 'cash' as 'cash' | 'accrual',
  tax_regime: '',
  is_pkp: 'unknown',
  fiscal_start_date: `${currentYear}-01-01`,
  fiscal_end_date: `${currentYear}-12-31`,
  consultant_notes: '',
});
const periodForm = reactive({
  period_start: `${currentYear}-01-01`,
  period_end: `${currentYear}-12-31`,
  close_note: '',
});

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
const treatmentOptions = [
  { value: 'needs_review', label: 'Perlu ditinjau' },
  { value: 'income', label: 'Penghasilan (tinjau)' },
  { value: 'deductible_expense', label: 'Biaya (tinjau)' },
  { value: 'nondeductible_expense', label: 'Biaya non-deductible (tinjau)' },
  { value: 'asset', label: 'Aset (tinjau)' },
  { value: 'capital', label: 'Modal (tinjau)' },
  { value: 'loan', label: 'Pinjaman (tinjau)' },
  { value: 'internal', label: 'Internal (tinjau)' },
  { value: 'excluded', label: 'Dikecualikan (tinjau)' },
];

type MappingForm = FinancialTaxMapping & { categoryLabel: string; saving?: boolean };
const mappingForms = ref<MappingForm[]>([]);
const orderedLines = computed(() => [...(selectedImport.value?.rows || [])].sort((a, b) => a.row_number - b.row_number));
const totalBankPages = computed(() => Math.max(1, Math.ceil(orderedLines.value.length / bankPageSize)));
const sortedLines = computed(() => orderedLines.value.slice((bankPage.value - 1) * bankPageSize, bankPage.value * bankPageSize));
const pendingTaxTransactions = computed(() => annualReport.value?.transactions.filter((transaction) => transaction.tax_review_status !== 'reviewed') || []);
const activeMappings = computed(() => mappingForms.value.filter((mapping) => mapping.id && mapping.is_active));

const formatMoney = (value: number | string) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value) || 0);

const formatDate = (value: string) => new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta',
}).format(new Date(`${String(value).slice(0, 10)}T12:00:00`));

const categoryLabel = (value: string | null) => categories.find((category) => category.value === value)?.label || value || 'Lainnya';
const treatmentLabel = (value: string) => treatmentOptions.find((option) => option.value === value)?.label || value;

const applyProfile = (saved: FinancialTaxProfile | null) => {
  savedTaxId.value = saved?.tax_id_masked || null;
  Object.assign(profile, {
    taxpayer_type: saved?.taxpayer_type || 'individual',
    taxpayer_name: saved?.taxpayer_name || '',
    tax_id: '',
    accounting_basis: saved?.accounting_basis || 'cash',
    tax_regime: saved?.tax_regime || '',
    is_pkp: saved?.is_pkp === true ? 'yes' : saved?.is_pkp === false ? 'no' : 'unknown',
    fiscal_start_date: saved?.fiscal_start_date || `${year.value}-01-01`,
    fiscal_end_date: saved?.fiscal_end_date || `${year.value}-12-31`,
    consultant_notes: saved?.consultant_notes || '',
  });
};

const applyMappings = (saved: FinancialTaxMapping[]) => {
  mappingForms.value = categories.map((category) => {
    const existing = saved.find((item) => item.operational_category === category.value);
    return {
      id: existing?.id || 0,
      tax_year: year.value,
      operational_category: category.value,
      tax_code: existing?.tax_code || '',
      tax_label: existing?.tax_label || category.label,
      tax_treatment: existing?.tax_treatment || 'needs_review',
      notes: existing?.notes || '',
      is_active: existing?.is_active ?? true,
      categoryLabel: category.label,
    };
  });
};

const loadWorkspace = async () => {
  loading.value = true;
  error.value = '';
  notice.value = '';
  selectedImport.value = null;
  try {
    const [savedProfile, mappings, report, closes, imports] = await Promise.all([
      fetchTaxProfile(year.value),
      fetchTaxMappings(year.value),
      fetchAnnualTaxReport(year.value),
      fetchPeriodCloses(),
      fetchBankImports(),
      fetchFundsSummary(),
    ]);
    applyProfile(savedProfile);
    applyMappings(mappings);
    annualReport.value = report;
    periodCloses.value = closes;
    bankImports.value = imports;
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Data persiapan pajak gagal dimuat.';
  } finally {
    loading.value = false;
  }
};

const saveProfile = async () => {
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    const payload: Record<string, unknown> = {
      taxpayer_type: profile.taxpayer_type,
      taxpayer_name: profile.taxpayer_name || null,
      accounting_basis: profile.accounting_basis,
      tax_regime: profile.tax_regime || null,
      is_pkp: profile.is_pkp === 'unknown' ? null : profile.is_pkp === 'yes',
      fiscal_start_date: profile.fiscal_start_date,
      fiscal_end_date: profile.fiscal_end_date,
      consultant_notes: profile.consultant_notes || null,
    };
    if (profile.tax_id.trim()) payload.tax_id = profile.tax_id.trim();
    const saved = await saveTaxProfile(year.value, payload);
    applyProfile(saved);
    notice.value = 'Profil tahun pajak berhasil disimpan.';
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Profil pajak gagal disimpan.';
  } finally {
    saving.value = false;
  }
};

const saveMapping = async (mapping: MappingForm) => {
  mapping.saving = true;
  error.value = '';
  try {
    const saved = await saveTaxMapping(year.value, {
      operational_category: mapping.operational_category,
      tax_code: mapping.tax_code || null,
      tax_label: mapping.tax_label,
      tax_treatment: mapping.tax_treatment,
      notes: mapping.notes || null,
      is_active: mapping.is_active,
    });
    mapping.id = saved.id;
    mapping.tax_year = saved.tax_year;
    notice.value = `Pemetaan ${mapping.categoryLabel} disimpan untuk ${year.value}.`;
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Pemetaan gagal disimpan.';
  } finally {
    mapping.saving = false;
  }
};

const saveTransactionReview = async (transactionId: number) => {
  const mapping = activeMappings.value.find((item) => item.id === pendingMappingIds[transactionId]);
  if (!mapping) return;
  try {
    await reviewTransactionTax(transactionId, mapping);
    notice.value = `Klasifikasi transaksi #${transactionId} berhasil ditinjau.`;
    annualReport.value = await fetchAnnualTaxReport(year.value);
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Tinjauan transaksi gagal disimpan.';
  }
};

const downloadCsv = async () => {
  try {
    const blob = await downloadAnnualTaxReportCsv(year.value);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `happy-bouquet-persiapan-pajak-${year.value}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Ekspor CSV gagal.';
  }
};

const downloadPdf = () => {
  if (!annualReport.value) return;
  const report = annualReport.value;
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text('Paket persiapan pajak · Happy Bouquet', 14, 20);
  doc.setFontSize(10);
  doc.text(`Tahun ${report.tax_year} · Periode ${report.fiscal_period.from} s.d. ${report.fiscal_period.to}`, 14, 28);
  doc.text(`Wajib pajak: ${report.profile?.taxpayer_name || 'Belum diisi'} · ID: ${report.profile?.tax_id_masked || 'Belum disimpan'}`, 14, 34);
  doc.setTextColor(130, 75, 0);
  doc.text('Bahan internal untuk ditinjau; bukan SPT final atau nasihat pajak.', 14, 41);
  doc.setTextColor(0, 0, 0);
  autoTable(doc, {
    startY: 48,
    head: [['Klasifikasi', 'Masuk', 'Keluar', 'Neto']],
    body: treatmentOptions.map((item) => [
      item.label,
      formatMoney(report.totals[item.value]?.credit || 0),
      formatMoney(report.totals[item.value]?.debit || 0),
      formatMoney(report.totals[item.value]?.net || 0),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42] },
  });
  const afterTotals = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 48;
  autoTable(doc, {
    startY: afterTotals + 8,
    head: [['Checklist', 'Jumlah']],
    body: [
      ['Perlu tinjauan klasifikasi', String(report.review.needs_review)],
      ['Sudah ditinjau', String(report.review.reviewed)],
      ['Belum ada bukti', String(report.review.missing_evidence)],
      ['Produk dengan penjualan', String(report.product_sales.products.length)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [136, 19, 55] },
  });
  const afterChecklist = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 48;
  autoTable(doc, {
    startY: afterChecklist + 8,
    head: [['Produk', 'Unit terjual', 'Omzet', 'Estimasi laba']],
    body: report.product_sales.products.slice(0, 20).map((product) => [
      product.product_name,
      product.units_sold.toLocaleString('id-ID'),
      formatMoney(product.revenue),
      formatMoney(product.net_profit),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42] },
  });
  doc.save(`happy-bouquet-persiapan-pajak-${report.tax_year}.pdf`);
};

const importCsv = async () => {
  const file = csvInput.value?.files?.[0];
  if (!file || !selectedFundId.value) return;
  importing.value = true;
  error.value = '';
  notice.value = '';
  try {
    const result = await uploadBankCsv(selectedFundId.value, file);
    notice.value = `${result.row_count} baris mutasi berhasil diimpor. Periksa baris duplikat sebelum mencatat transaksi.`;
    if (csvInput.value) csvInput.value.value = '';
    bankImports.value = await fetchBankImports();
    await openBankImport(result.id);
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Impor mutasi gagal.';
  } finally {
    importing.value = false;
  }
};

const openBankImport = async (id: number) => {
  try {
    const record = await fetchBankImport(id);
    selectedImport.value = record;
    bankPage.value = 1;
    for (const line of record.rows || []) {
      lineCategories[line.id] = lineCategories[line.id] || 'lainnya';
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Detail mutasi gagal dimuat.';
  }
};

const findMatches = async (lineId: number) => {
  loadingMatches[lineId] = true;
  try {
    lineMatches[lineId] = await fetchBankLineMatches(lineId);
    if (!lineMatches[lineId].length) notice.value = 'Tidak ditemukan transaksi dengan tanggal, nominal, arah, dan pos dana yang sama.';
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Kandidat transaksi gagal dicari.';
  } finally {
    loadingMatches[lineId] = false;
  }
};

const refreshBankImport = async () => {
  if (!selectedImport.value) return;
  await openBankImport(selectedImport.value.id);
};

const matchLine = async (line: { id: number }, transactionId: number) => {
  try {
    await matchBankLine(line.id, transactionId);
    notice.value = `Baris mutasi dicocokkan dengan transaksi #${transactionId}.`;
    await refreshBankImport();
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Pencocokan mutasi gagal.';
  }
};

const createFromLine = async (line: { id: number }) => {
  try {
    await createTransactionFromBankLine(line.id, lineCategories[line.id] || 'lainnya');
    notice.value = 'Transaksi buku kas dibuat dari mutasi bank.';
    annualReport.value = await fetchAnnualTaxReport(year.value);
    await refreshBankImport();
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Pencatatan dari mutasi gagal.';
  }
};

const closePeriod = async () => {
  saving.value = true;
  error.value = '';
  try {
    await closeFinancialPeriod({
      period_start: periodForm.period_start,
      period_end: periodForm.period_end,
      close_note: periodForm.close_note || null,
    });
    notice.value = 'Periode berhasil dikunci.';
    periodCloses.value = await fetchPeriodCloses();
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Periode gagal ditutup.';
  } finally {
    saving.value = false;
  }
};

const reopenPeriod = async (period: FinancialPeriodClose) => {
  const reason = window.prompt('Tuliskan alasan membuka kembali periode ini (minimal 3 karakter):');
  if (!reason || reason.trim().length < 3) return;
  try {
    await reopenFinancialPeriod(period.id, reason.trim());
    notice.value = 'Periode dibuka kembali dan dapat diperbarui.';
    periodCloses.value = await fetchPeriodCloses();
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Periode gagal dibuka kembali.';
  }
};

onMounted(() => {
  void loadWorkspace();
});
</script>

<style scoped>
.field-label {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  color: #334155;
  font-size: 0.875rem;
  font-weight: 600;
}

.field {
  min-height: 2.75rem;
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  background: #fff;
  padding: 0.625rem 0.75rem;
  color: #0f172a;
  font-size: 0.9375rem;
  outline: none;
}

.field:focus-visible {
  border-color: #be123c;
  box-shadow: 0 0 0 2px rgb(255 228 230);
}

.action-primary,
.action-secondary {
  display: inline-flex;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  border-radius: 0.75rem;
  padding: 0.625rem 1rem;
  font-size: 0.875rem;
  font-weight: 700;
  outline: none;
}

.action-primary {
  background: #be123c;
  color: #fff;
}

.action-primary:hover {
  background: #9f1239;
}

.action-secondary {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
}

.action-secondary:hover {
  background: #f8fafc;
}

.action-primary:focus-visible,
.action-secondary:focus-visible {
  box-shadow: 0 0 0 2px white, 0 0 0 4px #be123c;
}

.action-primary:disabled,
.action-secondary:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
</style>

<template>
  <main class="space-y-6 pb-8">
    <header class="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
      <div>
        <p class="text-sm font-semibold text-rose-700">Keuangan</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Ringkasan keuangan</h1>
        <p class="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Pantau arus kas pada periode pilihan, saldo pos dana, dan penjualan produk tanpa mencampuradukkan kas dengan laba.</p>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row">
        <button type="button" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" @click="refreshData">
          <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': reportLoading }" aria-hidden="true" />
          Muat ulang
        </button>
        <button type="button" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600" @click="$router.push('/financial/ledger')">
          <BookOpen class="h-4 w-4" aria-hidden="true" />
          Buka buku kas
        </button>
        <button type="button" :disabled="!cashFlow || reportLoading" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50" @click="generatePDF">
          <Download class="h-4 w-4" aria-hidden="true" />
          Ekspor PDF
        </button>
      </div>
    </header>

    <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="period-title">
      <div class="mb-4">
        <h2 id="period-title" class="font-bold text-slate-900">Periode laporan kas</h2>
        <p class="mt-1 text-sm text-slate-500">Tanggal awal dan akhir dihitung termasuk dalam laporan.</p>
      </div>
      <form class="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]" @submit.prevent="applyPeriod">
        <div>
          <label for="report-from" class="mb-1.5 block text-sm font-medium text-slate-700">Dari tanggal</label>
          <input id="report-from" v-model="period.from" type="date" required class="period-input" />
        </div>
        <div>
          <label for="report-to" class="mb-1.5 block text-sm font-medium text-slate-700">Sampai tanggal</label>
          <input id="report-to" v-model="period.to" type="date" required class="period-input" />
        </div>
        <button type="submit" class="min-h-12 self-end rounded-xl bg-rose-700 px-5 text-sm font-semibold text-white hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50" :disabled="reportLoading">
          Tampilkan laporan
        </button>
      </form>
      <p v-if="periodError" class="mt-3 text-sm font-medium text-rose-700" role="alert">{{ periodError }}</p>
    </section>

    <p v-if="reportError" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{{ reportError }}</p>
    <div v-if="reportLoading && !cashFlow" class="rounded-2xl border border-slate-200 bg-white px-4 py-16 text-center" role="status" aria-live="polite">
      <Loader2 class="mx-auto h-8 w-8 animate-spin text-rose-700" aria-hidden="true" />
      <p class="mt-3 text-sm text-slate-600">Memuat laporan keuangan…</p>
    </div>

    <template v-if="cashFlow">
      <section aria-labelledby="cash-flow-title">
        <div class="mb-4">
          <h2 id="cash-flow-title" class="text-lg font-bold text-slate-950">Arus kas periode</h2>
          <p class="mt-1 text-sm text-slate-500">{{ formatDate(cashFlow.period.from) }} – {{ formatDate(cashFlow.period.to) }}</p>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <article class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
            <p class="text-sm font-semibold text-emerald-900">Uang masuk</p>
            <p class="mt-2 text-xl font-bold tabular-nums text-emerald-950 sm:text-2xl">{{ formatMoney(cashFlow.cash_in) }}</p>
          </article>
          <article class="rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:p-5">
            <p class="text-sm font-semibold text-rose-900">Uang keluar</p>
            <p class="mt-2 text-xl font-bold tabular-nums text-rose-950 sm:text-2xl">{{ formatMoney(cashFlow.cash_out) }}</p>
          </article>
          <article class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <p class="text-sm font-semibold text-slate-700">Arus kas neto</p>
            <p class="mt-2 text-xl font-bold tabular-nums sm:text-2xl" :class="cashFlow.net_cash_flow >= 0 ? 'text-slate-950' : 'text-rose-800'">
              {{ cashFlow.net_cash_flow < 0 ? '− ' : '' }}{{ formatMoney(Math.abs(cashFlow.net_cash_flow)) }}
            </p>
          </article>
        </div>

        <div class="mt-4 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div class="border-b border-slate-100 px-4 py-4 sm:px-5">
            <h3 class="font-bold text-slate-900">Rincian menurut kategori</h3>
            <p class="mt-1 text-sm text-slate-500">Hanya transaksi yang memengaruhi pergerakan kas.</p>
          </div>
          <div v-if="cashFlow.by_category.length === 0" class="px-4 py-10 text-center text-sm text-slate-500">Tidak ada pergerakan kas pada periode ini.</div>
          <div v-else>
            <div class="hidden overflow-x-auto sm:block">
              <table class="w-full min-w-[560px] text-left">
                <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" class="px-5 py-3">Kategori</th>
                    <th scope="col" class="px-5 py-3 text-right">Masuk</th>
                    <th scope="col" class="px-5 py-3 text-right">Keluar</th>
                    <th scope="col" class="px-5 py-3 text-right">Neto</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="row in cashFlow.by_category" :key="row.category">
                    <th scope="row" class="px-5 py-3 text-sm font-semibold text-slate-800">{{ categoryLabel(row.category) }}</th>
                    <td class="px-5 py-3 text-right text-sm tabular-nums text-emerald-800">{{ formatMoney(row.cash_in) }}</td>
                    <td class="px-5 py-3 text-right text-sm tabular-nums text-rose-800">{{ formatMoney(row.cash_out) }}</td>
                    <td class="px-5 py-3 text-right text-sm font-semibold tabular-nums text-slate-900">{{ formatMoney(row.net) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ul class="divide-y divide-slate-100 sm:hidden" aria-label="Rincian arus kas menurut kategori">
              <li v-for="row in cashFlow.by_category" :key="row.category" class="space-y-2 p-4">
                <h4 class="font-semibold text-slate-900">{{ categoryLabel(row.category) }}</h4>
                <div class="grid grid-cols-2 gap-2 text-sm">
                  <p class="text-slate-600">Masuk <span class="block font-semibold text-emerald-800">{{ formatMoney(row.cash_in) }}</span></p>
                  <p class="text-slate-600">Keluar <span class="block font-semibold text-rose-800">{{ formatMoney(row.cash_out) }}</span></p>
                  <p class="col-span-2 text-slate-600">Neto <span class="font-semibold text-slate-900">{{ formatMoney(row.net) }}</span></p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="funds-title">
        <div class="mb-4">
          <h2 id="funds-title" class="text-lg font-bold text-slate-950">Saldo pos dana saat ini</h2>
          <p class="mt-1 text-sm text-slate-500">Saldo terkini, bukan saldo pada akhir periode laporan dan bukan konfirmasi saldo rekening bank.</p>
        </div>
        <div v-if="funds.length" class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <article v-for="fund in funds" :key="fund.id" class="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-800">
              <Wallet class="h-5 w-5" aria-hidden="true" />
            </span>
            <div class="min-w-0">
              <p class="text-sm font-medium text-slate-600">{{ fund.name }}</p>
              <p class="mt-1 break-words text-lg font-bold tabular-nums text-slate-950">{{ formatMoney(fund.balance) }}</p>
            </div>
          </article>
        </div>
        <p v-else class="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Saldo pos dana belum tersedia.</p>
      </section>

      <section aria-labelledby="product-sales-title">
        <div class="mb-4">
          <h2 id="product-sales-title" class="text-lg font-bold text-slate-950">Penjualan per produk</h2>
          <p class="mt-1 text-sm text-slate-500">Berdasarkan pesanan lunas pada periode laporan. Margin adalah indikasi dari biaya yang tercatat.</p>
        </div>
        <div v-if="productSales.length === 0" class="rounded-2xl border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">Belum ada penjualan produk lunas pada periode ini.</div>
        <div v-else class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div class="hidden overflow-x-auto lg:block">
            <table class="w-full min-w-[950px] text-left">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" class="px-5 py-3">Produk</th>
                  <th scope="col" class="px-5 py-3 text-right">Terjual</th>
                  <th scope="col" class="px-5 py-3 text-right">Omzet</th>
                  <th scope="col" class="px-5 py-3 text-right">HPP + upah</th>
                  <th scope="col" class="px-5 py-3 text-right">Laba bersih*</th>
                  <th scope="col" class="px-5 py-3 text-right">Margin*</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-for="product in productSales" :key="product.product_id">
                  <th scope="row" class="px-5 py-4 text-sm font-semibold text-slate-900">{{ product.product_name }}</th>
                  <td class="px-5 py-4 text-right text-sm tabular-nums text-slate-700">{{ product.units_sold.toLocaleString('id-ID') }}</td>
                  <td class="px-5 py-4 text-right text-sm tabular-nums text-slate-800">{{ formatMoney(product.revenue) }}</td>
                  <td class="px-5 py-4 text-right text-sm tabular-nums text-slate-600">{{ formatMoney(product.cogs + product.labor_cost) }}</td>
                  <td class="px-5 py-4 text-right text-sm font-semibold tabular-nums" :class="product.net_profit >= 0 ? 'text-emerald-800' : 'text-rose-800'">{{ formatMoney(product.net_profit) }}</td>
                  <td class="px-5 py-4 text-right text-sm font-semibold tabular-nums text-slate-800">{{ product.margin_percent.toFixed(1) }}%</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul class="divide-y divide-slate-100 lg:hidden" aria-label="Analisis penjualan produk">
            <li v-for="product in productSales" :key="product.product_id" class="space-y-3 p-4">
              <div class="flex items-start justify-between gap-3">
                <h3 class="font-semibold text-slate-900">{{ product.product_name }}</h3>
                <span class="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{{ product.units_sold.toLocaleString('id-ID') }} terjual</span>
              </div>
              <dl class="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                <div><dt class="text-slate-500">Omzet</dt><dd class="font-semibold text-slate-900">{{ formatMoney(product.revenue) }}</dd></div>
                <div><dt class="text-slate-500">HPP + upah</dt><dd class="font-semibold text-slate-900">{{ formatMoney(product.cogs + product.labor_cost) }}</dd></div>
                <div><dt class="text-slate-500">Laba bersih*</dt><dd class="font-semibold" :class="product.net_profit >= 0 ? 'text-emerald-800' : 'text-rose-800'">{{ formatMoney(product.net_profit) }}</dd></div>
                <div><dt class="text-slate-500">Margin*</dt><dd class="font-semibold text-slate-900">{{ product.margin_percent.toFixed(1) }}%</dd></div>
              </dl>
            </li>
          </ul>
          <p class="border-t border-slate-100 px-4 py-3 text-xs leading-5 text-slate-500">*Estimasi berdasarkan biaya pesanan yang telah dicatat. Belum tentu sama dengan laba akuntansi atau dasar penghitungan pajak.</p>
        </div>
      </section>

      <section v-if="summary" class="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5" aria-labelledby="historic-summary-title">
        <div class="mb-4">
          <h2 id="historic-summary-title" class="font-bold text-slate-900">Akumulasi usaha (seluruh data)</h2>
          <p class="mt-1 text-sm text-slate-600">Ringkasan historis dari pesanan lunas dan biaya tercatat; tidak dibatasi periode kas di atas.</p>
        </div>
        <dl class="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div class="rounded-xl bg-white p-3"><dt class="text-xs text-slate-500">Omzet</dt><dd class="mt-1 break-words font-bold text-slate-900">{{ formatMoney(summary.total_revenue) }}</dd></div>
          <div class="rounded-xl bg-white p-3"><dt class="text-xs text-slate-500">HPP</dt><dd class="mt-1 break-words font-bold text-slate-900">{{ formatMoney(summary.total_cogs) }}</dd></div>
          <div class="rounded-xl bg-white p-3"><dt class="text-xs text-slate-500">Biaya tenaga kerja</dt><dd class="mt-1 break-words font-bold text-slate-900">{{ formatMoney(summary.total_labor_cost) }}</dd></div>
          <div class="rounded-xl bg-white p-3"><dt class="text-xs text-slate-500">Laba kotor</dt><dd class="mt-1 break-words font-bold text-slate-900">{{ formatMoney(summary.gross_profit) }}</dd></div>
          <div class="col-span-2 rounded-xl bg-white p-3 lg:col-span-1"><dt class="text-xs text-slate-500">Laba bersih historis</dt><dd class="mt-1 break-words font-bold text-slate-900">{{ formatMoney(summary.net_profit) }}</dd></div>
        </dl>
      </section>
    </template>

    <p class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
      Laporan ini merupakan alat bantu operasional dan bukan dokumen SPT final, neraca tervalidasi, atau nasihat pajak. Periksa bukti dan klasifikasi transaksi bersama petugas pajak/konsultan sebelum pelaporan.
    </p>
  </main>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { BookOpen, Download, Loader2, RefreshCw, Wallet } from 'lucide-vue-next';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useFinance } from '@/composables/useFinance';
import type { CashFlowReport, ProductSalesRow } from '@/types/finance';

const {
  funds, summary, error,
  fetchFundsSummary, fetchCashFlowReport, fetchProductSalesReport,
} = useFinance();

const today = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};
const period = reactive({ from: `${today().slice(0, 7)}-01`, to: today() });
const cashFlow = ref<CashFlowReport | null>(null);
const productSales = ref<ProductSalesRow[]>([]);
const reportLoading = ref(false);
const reportError = ref('');
const periodError = ref('');

const formatMoney = (value: number | string) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value) || 0);

const formatDate = (value: string) => new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
}).format(new Date(`${value.slice(0, 10)}T12:00:00`));

const categoryLabel = (category: string) => {
  const labels: Record<string, string> = {
    penjualan: 'Penjualan',
    pengembalian: 'Pengembalian dana',
    bahan_baku: 'Bahan baku',
    tenaga_kerja: 'Tenaga kerja',
    biaya_order: 'Biaya pesanan',
    operasional: 'Operasional',
    pemasaran: 'Pemasaran',
    transportasi: 'Transportasi',
    modal: 'Modal',
    pemasukan: 'Pemasukan',
    pengeluaran: 'Pengeluaran',
    lainnya: 'Lainnya',
    alokasi_internal: 'Alokasi internal',
    cadangan_upah: 'Cadangan upah',
  };
  return labels[category] || category.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const loadReports = async () => {
  reportLoading.value = true;
  reportError.value = '';
  cashFlow.value = null;
  productSales.value = [];
  try {
    await fetchFundsSummary();
    if (error.value) throw new Error(error.value);
    const [cash, products] = await Promise.all([
      fetchCashFlowReport(period.from, period.to),
      fetchProductSalesReport(period.from, period.to),
    ]);
    cashFlow.value = cash;
    productSales.value = products.products;
  } catch (err) {
    reportError.value = err instanceof Error ? err.message : 'Laporan gagal dimuat. Coba lagi.';
  } finally {
    reportLoading.value = false;
  }
};

const applyPeriod = async () => {
  periodError.value = '';
  if (period.from > period.to) {
    periodError.value = 'Tanggal awal harus sama dengan atau sebelum tanggal akhir.';
    return;
  }
  await loadReports();
};

const refreshData = () => loadReports();

onMounted(() => {
  void loadReports();
});

const generatePDF = () => {
  if (!cashFlow.value) return;
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text('Laporan Keuangan — Happy Bouquet', 14, 20);
  doc.setFontSize(10);
  doc.text(`Periode kas: ${formatDate(cashFlow.value.period.from)} – ${formatDate(cashFlow.value.period.to)}`, 14, 28);
  doc.text(`Dibuat: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date())}`, 14, 34);
  doc.setTextColor(130, 75, 0);
  doc.text('Dokumen pendukung internal — bukan dokumen SPT final atau laporan pajak tervalidasi.', 14, 41);
  doc.setTextColor(0, 0, 0);

  autoTable(doc, {
    startY: 48,
    head: [['Ringkasan arus kas', 'Nilai']],
    body: [
      ['Uang masuk', formatMoney(cashFlow.value.cash_in)],
      ['Uang keluar', formatMoney(cashFlow.value.cash_out)],
      ['Arus kas neto', formatMoney(cashFlow.value.net_cash_flow)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42] },
  });

  doc.addPage();
  doc.setFontSize(14);
  doc.text('Rincian arus kas menurut kategori', 14, 20);
  autoTable(doc, {
    startY: 26,
    head: [['Kategori', 'Masuk', 'Keluar', 'Neto']],
    body: cashFlow.value.by_category.map((row) => [
      categoryLabel(row.category), formatMoney(row.cash_in), formatMoney(row.cash_out), formatMoney(row.net),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [136, 19, 55] },
  });

  doc.addPage();
  doc.setFontSize(14);
  doc.text('Analisis penjualan produk', 14, 20);
  doc.setFontSize(9);
  doc.text('Penjualan pesanan lunas; laba/margin merupakan estimasi dari biaya pesanan tercatat.', 14, 26);
  autoTable(doc, {
    startY: 32,
    head: [['Produk', 'Unit', 'Omzet', 'HPP + upah', 'Laba bersih', 'Margin']],
    body: productSales.value.map((product) => [
      product.product_name,
      product.units_sold.toLocaleString('id-ID'),
      formatMoney(product.revenue),
      formatMoney(product.cogs + product.labor_cost),
      formatMoney(product.net_profit),
      `${product.margin_percent.toFixed(1)}%`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42] },
  });
  doc.save(`happy-bouquet-laporan-kas-${period.from}-${period.to}.pdf`);
};
</script>

<style scoped>
.period-input {
  min-height: 3rem;
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  background-color: #fff;
  padding: 0.75rem 0.875rem;
  color: #0f172a;
  outline: none;
}

.period-input:focus-visible {
  border-color: #be123c;
  box-shadow: 0 0 0 2px rgb(255 228 230);
}
</style>

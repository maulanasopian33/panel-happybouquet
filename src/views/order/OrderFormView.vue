<template>
  <main class="mx-auto max-w-3xl space-y-6 pb-24">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <router-link to="/orders" class="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950">
          <ArrowLeft class="h-4 w-4" aria-hidden="true" />
          Kembali ke pesanan
        </router-link>
        <p class="mt-4 text-sm font-semibold text-[#85600e]">Penjualan / Pesanan</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Catat pesanan manual</h1>
        <p class="mt-2 text-sm leading-6 text-slate-600">Pilih pelanggan, produk, dan jumlah. Total akan dihitung dari harga katalog.</p>
      </div>
      <span class="inline-flex min-h-10 items-center self-start rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700">
        <Store class="mr-2 h-4 w-4 text-[#85600e]" aria-hidden="true" />
        Direct / Kasir
      </span>
    </header>

    <div v-if="dataError" class="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between" role="alert">
      <p class="text-sm text-rose-900">{{ dataError }}</p>
      <button type="button" class="min-h-11 shrink-0 rounded-xl border border-rose-300 bg-white px-4 text-sm font-semibold text-rose-800" @click="loadFormData">
        Muat ulang data
      </button>
    </div>

    <div v-if="fetching" class="rounded-2xl border border-slate-200 bg-white px-4 py-16 text-center" role="status" aria-live="polite">
      <Loader2 class="mx-auto h-8 w-8 animate-spin text-[#85600e]" aria-hidden="true" />
      <p class="mt-3 text-sm text-slate-600">Memuat pelanggan, produk, dan stok…</p>
    </div>

    <form v-else class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm" @submit.prevent="submitOrder">
      <div class="space-y-7 p-4 sm:p-6">
        <section aria-labelledby="customer-step-title">
          <div class="mb-4 flex items-start gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fbf5e2] text-sm font-bold text-[#85600e]">1</span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 id="customer-step-title" class="font-bold text-slate-950">Pelanggan</h2>
                  <p class="mt-1 text-sm text-slate-600">Cari pelanggan lama atau tambahkan tanpa meninggalkan pesanan.</p>
                </div>
                <button
                  type="button"
                  class="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  @click="toggleCustomerForm"
                >
                  <UserPlus class="h-4 w-4" aria-hidden="true" />
                  {{ isAddingCustomer ? 'Tutup form' : 'Tambah pelanggan' }}
                </button>
              </div>
            </div>
          </div>

          <div class="space-y-3 sm:pl-12">
            <div>
              <label for="customer-search" class="mb-1.5 block text-sm font-medium text-slate-700">Cari nama, email, atau nomor telepon</label>
              <div class="relative">
                <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="customer-search"
                  v-model.trim="customerQuery"
                  type="search"
                  autocomplete="off"
                  class="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base text-slate-900 outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100"
                  placeholder="Ketik untuk menyaring pelanggan"
                />
              </div>
            </div>

            <div v-if="!selectedCustomer || customerQuery" class="max-h-56 overflow-y-auto rounded-xl border border-slate-200" aria-label="Hasil pencarian pelanggan">
              <ul v-if="visibleCustomers.length" class="divide-y divide-slate-100">
                <li v-for="customer in visibleCustomers" :key="customer.id">
                  <button
                    type="button"
                    class="flex min-h-14 w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50"
                    :class="Number(customer.id) === form.customer_id ? 'bg-[#fbf5e2]' : ''"
                    :aria-pressed="Number(customer.id) === form.customer_id"
                    @click="selectCustomer(customer)"
                  >
                    <span class="min-w-0">
                      <span class="block truncate text-sm font-semibold text-slate-900">{{ customer.name }}</span>
                      <span class="mt-0.5 block truncate text-xs text-slate-500">{{ customer.phone || customer.email }}</span>
                    </span>
                    <Check v-if="Number(customer.id) === form.customer_id" class="h-5 w-5 shrink-0 text-[#85600e]" aria-hidden="true" />
                  </button>
                </li>
              </ul>
              <p v-else class="p-4 text-sm text-slate-600">
                {{ customers.length ? 'Tidak ada pelanggan yang cocok.' : 'Belum ada pelanggan. Tambahkan pelanggan baru untuk melanjutkan.' }}
              </p>
              <p v-if="filteredCustomers.length > visibleCustomers.length" class="border-t border-slate-100 px-3.5 py-2 text-xs text-slate-500">
                {{ filteredCustomers.length - visibleCustomers.length }} hasil lainnya — persempit pencarian.
              </p>
            </div>

            <div v-if="selectedCustomer && !customerQuery" class="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
              <div class="min-w-0">
                <p class="text-xs font-semibold uppercase tracking-wide text-emerald-800">Pelanggan terpilih</p>
                <p class="mt-1 truncate font-semibold text-slate-900">{{ selectedCustomer.name }}</p>
                <p class="mt-0.5 truncate text-sm text-slate-600">{{ selectedCustomer.phone || selectedCustomer.email }}</p>
              </div>
              <Check class="mt-1 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            </div>

            <div v-if="isAddingCustomer" class="space-y-4 rounded-2xl border border-[#d4af37]/40 bg-[#faf8f4] p-4">
              <div>
                <h3 class="font-semibold text-slate-900">Pelanggan baru</h3>
                <p class="mt-1 text-xs leading-5 text-slate-600">Nama dan email wajib sesuai data pelanggan; telepon serta alamat boleh dilengkapi nanti.</p>
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label for="new-customer-name" class="mb-1.5 block text-sm font-medium text-slate-700">Nama lengkap</label>
                  <input id="new-customer-name" v-model.trim="customerDraft.name" required minlength="3" maxlength="255" autocomplete="name" class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100" placeholder="Nama pelanggan" />
                </div>
                <div>
                  <label for="new-customer-email" class="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
                  <input id="new-customer-email" v-model.trim="customerDraft.email" required type="email" maxlength="255" autocomplete="email" class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100" placeholder="nama@email.com" />
                </div>
                <div>
                  <label for="new-customer-phone" class="mb-1.5 block text-sm font-medium text-slate-700">Nomor telepon <span class="font-normal text-slate-500">(opsional)</span></label>
                  <input id="new-customer-phone" v-model.trim="customerDraft.phone" type="tel" inputmode="tel" autocomplete="tel" class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100" placeholder="08xx…" />
                </div>
                <div class="sm:col-span-2">
                  <label for="new-customer-address" class="mb-1.5 block text-sm font-medium text-slate-700">Alamat <span class="font-normal text-slate-500">(opsional)</span></label>
                  <input id="new-customer-address" v-model.trim="customerDraft.address" maxlength="500" autocomplete="street-address" class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100" placeholder="Alamat pelanggan" />
                </div>
              </div>
              <p v-if="customerError" class="text-sm font-medium text-rose-700" role="alert">{{ customerError }}</p>
              <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" class="min-h-12 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700" :disabled="creatingCustomer" @click="toggleCustomerForm">Batal</button>
                <button type="button" class="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-60" :disabled="creatingCustomer" @click="saveNewCustomer">
                  <Loader2 v-if="creatingCustomer" class="h-4 w-4 animate-spin" aria-hidden="true" />
                  <UserPlus v-else class="h-4 w-4" aria-hidden="true" />
                  {{ creatingCustomer ? 'Menyimpan pelanggan…' : 'Simpan & pilih pelanggan' }}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="product-step-title" class="border-t border-slate-100 pt-6">
          <div class="mb-4 flex items-start gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fbf5e2] text-sm font-bold text-[#85600e]">2</span>
            <div>
              <h2 id="product-step-title" class="font-bold text-slate-950">Produk dan jumlah</h2>
              <p class="mt-1 text-sm text-slate-600">Satu produk per order mengikuti format pencatatan saat ini.</p>
            </div>
          </div>

          <div class="space-y-4 sm:pl-12">
            <div>
              <label for="order-product" class="mb-1.5 block text-sm font-medium text-slate-700">Produk</label>
              <select id="order-product" v-model.number="form.product_id" required class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100" :disabled="activeProducts.length === 0">
                <option :value="0" disabled>Pilih produk</option>
                <option v-for="product in activeProducts" :key="product.id" :value="Number(product.id)">
                  {{ product.name }} · {{ formatMoney(product.price || 0) }}
                </option>
              </select>
              <p v-if="!activeProducts.length" class="mt-1.5 text-sm text-amber-800" role="status">Belum ada produk aktif yang bisa dipesan.</p>
              <p v-if="stockWarning" class="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
                <AlertTriangle class="mr-1 inline h-4 w-4" aria-hidden="true" />{{ stockWarning }}
              </p>
              <p v-if="stockCheckError" class="mt-2 text-sm text-rose-700" role="alert">{{ stockCheckError }}</p>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label for="order-quantity" class="mb-1.5 block text-sm font-medium text-slate-700">Jumlah</label>
                <input id="order-quantity" v-model.number="form.quantity" type="number" inputmode="numeric" min="1" step="1" required class="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100" />
              </div>
              <div class="rounded-xl border border-slate-200 bg-[#faf8f4] p-3.5">
                <p class="text-sm font-medium text-slate-600">Perkiraan total</p>
                <p class="mt-1 text-xl font-bold tabular-nums text-slate-950">{{ formatMoney(calculatedTotalPrice) }}</p>
                <p class="mt-1 text-xs leading-5 text-slate-500">Harga final dihitung kembali oleh server.</p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="notes-step-title" class="border-t border-slate-100 pt-6">
          <div class="mb-4 flex items-start gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fbf5e2] text-sm font-bold text-[#85600e]">3</span>
            <div>
              <h2 id="notes-step-title" class="font-bold text-slate-950">Catatan pesanan</h2>
              <p class="mt-1 text-sm text-slate-600">Tambahkan instruksi pengerjaan atau ucapan kartu.</p>
            </div>
          </div>
          <div class="sm:pl-12">
            <label for="order-notes" class="sr-only">Catatan pesanan</label>
            <textarea id="order-notes" v-model.trim="form.notes" maxlength="1000" rows="3" placeholder="Contoh: warna pilihan, ucapan, atau detail yang perlu diperhatikan" class="w-full resize-y rounded-xl border border-slate-300 px-3.5 py-3 text-base outline-none focus:border-[#85600e] focus:ring-2 focus:ring-amber-100" />
            <p class="mt-1 text-xs text-slate-500">Order dari panel dicatat sebagai Direct / Kasir. Detail kanal dan jadwal belum didukung API order manual.</p>
          </div>
        </section>
      </div>

      <footer class="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-slate-200 bg-white/95 p-4 backdrop-blur sm:flex-row sm:justify-end sm:gap-3 sm:px-6">
        <router-link to="/orders" class="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Batal
        </router-link>
        <button
          type="submit"
          :disabled="loading || !form.customer_id || !form.product_id || !Number.isInteger(form.quantity) || form.quantity < 1 || creatingCustomer || !activeProducts.length"
          class="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85600e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Loader2 v-if="loading" class="h-4 w-4 animate-spin" aria-hidden="true" />
          <Check v-else class="h-4 w-4" aria-hidden="true" />
          {{ loading ? 'Menyimpan pesanan…' : 'Simpan pesanan' }}
        </button>
      </footer>
    </form>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { AlertTriangle, ArrowLeft, Check, Loader2, Search, Store, UserPlus } from 'lucide-vue-next';
import { useOrder } from '@/composables/useOrder';
import { useProduct } from '@/composables/useProduct';
import { useCustomer } from '@/composables/useCustomer';
import { useInventory } from '@/composables/useInventory';
import { useToast } from '@/composables/useToast';
import { customerService } from '@/services/customerService';
import type { Customer, CustomerInput } from '@/types/customer';

const router = useRouter();
const toast = useToast();
const { createOrder } = useOrder();
const { products, fetchProducts, getCostTemplates, error: productLoadError } = useProduct();
const { customers, fetchCustomers, error: customerLoadError } = useCustomer();
const { materials, fetchMaterials, error: inventoryLoadError } = useInventory();

const loading = ref(false);
const fetching = ref(true);
const dataError = ref('');
const stockWarning = ref('');
const stockCheckError = ref('');
const customerQuery = ref('');
const customerError = ref('');
const isAddingCustomer = ref(false);
const creatingCustomer = ref(false);
const customerDraft = reactive({ name: '', email: '', phone: '', address: '' });
let stockCheckSequence = 0;

const form = reactive({
  customer_id: 0,
  product_id: 0,
  quantity: 1,
  notes: '',
});

const activeProducts = computed(() => products.value.filter((product) => product.is_active));
const selectedCustomer = computed(() => customers.value.find((customer) => Number(customer.id) === form.customer_id));
const filteredCustomers = computed(() => {
  const query = customerQuery.value.toLowerCase();
  return customers.value.filter((customer) => {
    const searchable = [customer.name, customer.email, customer.phone]
      .map((value) => String(value || '').toLowerCase());
    return !query || searchable.some((value) => value.includes(query));
  });
});
const visibleCustomers = computed(() => filteredCustomers.value.slice(0, 6));
const selectedProduct = computed(() => activeProducts.value.find((product) => Number(product.id) === form.product_id));
const calculatedTotalPrice = computed(() => Number(selectedProduct.value?.price || 0) * form.quantity);

const formatMoney = (value: number | string) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0);

const loadFormData = async () => {
  fetching.value = true;
  dataError.value = '';
  await Promise.all([fetchProducts(), fetchCustomers(), fetchMaterials()]);
  const errors = [productLoadError.value, customerLoadError.value, inventoryLoadError.value].filter(Boolean);
  if (errors.length) dataError.value = `Sebagian data belum berhasil dimuat: ${errors.join('. ')}. Coba muat ulang.`;
  fetching.value = false;
};

onMounted(loadFormData);

const selectCustomer = (customer: Customer) => {
  form.customer_id = Number(customer.id);
  customerQuery.value = '';
};

const toggleCustomerForm = () => {
  isAddingCustomer.value = !isAddingCustomer.value;
  customerError.value = '';
  if (!isAddingCustomer.value) {
    Object.assign(customerDraft, { name: '', email: '', phone: '', address: '' });
  }
};

const saveNewCustomer = async () => {
  const name = customerDraft.name.trim();
  const email = customerDraft.email.trim();
  if (name.length < 3) {
    customerError.value = 'Nama pelanggan minimal 3 karakter.';
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    customerError.value = 'Masukkan email yang valid; email wajib dan harus unik.';
    return;
  }

  creatingCustomer.value = true;
  customerError.value = '';
  const customerInput: CustomerInput = {
    name,
    email,
    phone: customerDraft.phone.trim(),
    address: customerDraft.address.trim(),
    status: 'active',
  };
  try {
    const created = await customerService.createCustomer(customerInput);
    const customer: Customer = { ...created, status: created.status || 'active' };
    customers.value.unshift(customer);
    form.customer_id = Number(customer.id);
    customerQuery.value = '';
    isAddingCustomer.value = false;
    Object.assign(customerDraft, { name: '', email: '', phone: '', address: '' });
    toast.success('Pelanggan berhasil ditambahkan dan dipilih.');
  } catch (error) {
    customerError.value = error instanceof Error ? error.message : 'Pelanggan gagal disimpan.';
  } finally {
    creatingCustomer.value = false;
  }
};

const checkStock = async () => {
  const sequence = ++stockCheckSequence;
  if (!form.product_id) {
    stockWarning.value = '';
    stockCheckError.value = '';
    return;
  }

  stockWarning.value = '';
  stockCheckError.value = '';
  try {
    const templates = await getCostTemplates(form.product_id);
    if (sequence !== stockCheckSequence) return;
    for (const template of templates) {
      if (template.cost_type !== 'material') continue;
      const match = template.name.match(/(.+) x(\d+)$/);
      if (!match) continue;
      const material = materials.value.find((item) => item.name === match[1].trim());
      const totalNeeded = Number(match[2]) * form.quantity;
      if (material && material.stock < totalNeeded) {
        stockWarning.value = `Stok ${material.name} kurang: perlu ${totalNeeded}, tersedia ${material.stock}.`;
        break;
      }
    }
  } catch {
    if (sequence === stockCheckSequence) {
      stockCheckError.value = 'Stok bahan belum berhasil diperiksa. Pastikan ketersediaan bahan sebelum menyimpan.';
    }
  }
};

watch([() => form.product_id, () => form.quantity], checkStock);

const submitOrder = async () => {
  if (!form.customer_id || !form.product_id || !Number.isInteger(form.quantity) || form.quantity < 1) return;
  loading.value = true;
  try {
    const order = await createOrder({
      customer_id: Number(form.customer_id),
      product_id: Number(form.product_id),
      quantity: form.quantity,
      notes: form.notes.trim(),
    });
    toast.success(`Pesanan ${order.order_code || ''} berhasil dicatat.`);
    await router.push(`/orders/${order.id}`);
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'Pesanan gagal disimpan.');
  } finally {
    loading.value = false;
  }
};
</script>

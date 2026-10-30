<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Page Header -->
    <PageHeader 
      title="Produk Google Business" 
      subtitle="Kelola produk untuk dipromosikan ke Google Maps & Search."
      :breadcrumbs="breadcrumbs"
    >
      <template #actions>
        <button @click="openForm()" class="btn-primary">
          <Plus class="w-4 h-4" />
          Tambah Produk
        </button>
      </template>
    </PageHeader>

    <!-- Filter Bar -->
    <div class="card">
      <div class="card-body">
        <div class="flex flex-wrap gap-3 items-end">
          <div class="flex-1 min-w-[200px]">
            <SearchInput v-model="filters.search" @input="debounceSearch" placeholder="Cari nama produk..." />
          </div>
          <div>
            <select v-model="filters.is_posted" @change="() => loadProducts()" class="select">
              <option value="">Semua Status</option>
              <option value="true">Sudah Diposting</option>
              <option value="false">Belum Diposting</option>
            </select>
          </div>
          <div>
            <select v-model="filters.is_active" @change="() => loadProducts()" class="select">
              <option value="">Semua Aktif</option>
              <option value="true">Aktif</option>
              <option value="false">Nonaktif</option>
            </select>
          </div>
          <button @click="resetFilters" class="btn btn-secondary btn-sm">
            Reset
          </button>
        </div>
      </div>
    </div>

    <!-- Products Table -->
    <div class="card overflow-hidden">
      <div v-if="loading" class="card-body flex items-center justify-center py-12">
        <div class="flex flex-col items-center gap-3">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
          <span class="text-sm text-slate-500 dark:text-slate-400">Memuat produk...</span>
        </div>
      </div>

      <EmptyState
        v-else-if="!products.length"
        icon="product"
        title="Belum ada produk"
        description="Tambahkan produk pertama untuk dipromosikan ke Google Maps & Search"
      >
        <button @click="openForm()" class="btn-primary">
          <Plus class="w-4 h-4" />
          Tambah Produk Pertama
        </button>
      </EmptyState>

      <div v-else class="table-container">
        <table class="table">
          <thead>
            <tr>
              <th class="text-left">Produk</th>
              <th class="text-left">Harga</th>
              <th class="text-left hidden md:table-cell">Kategori</th>
              <th class="text-center">Status</th>
              <th class="text-center">Posting</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100/50 dark:divide-white/[0.04]">
            <tr v-for="p in products" :key="p.id" class="hover:bg-white/60 dark:hover:bg-white/[0.02] transition-colors">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div v-if="p.photo_url" class="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 dark:bg-surface-800 flex-shrink-0">
                    <img :src="p.photo_url" :alt="p.name" class="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <div v-else class="w-12 h-12 rounded-lg bg-slate-100 dark:bg-surface-800 flex items-center justify-center flex-shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="text-slate-300 dark:text-slate-600">
                      <rect x="3" y="3" width="18" height="18" rx="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <path d="m21 15-5-5L5 21"/>
                    </svg>
                  </div>
                  <div class="min-w-0">
                    <p class="font-semibold text-slate-900 dark:text-white truncate max-w-[250px]">{{ p.name }}</p>
                    <p v-if="p.description" class="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[250px]">{{ p.description }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">{{ p.price ? `Rp ${formatNumber(p.price)}` : '-' }}</td>
              <td class="px-4 py-3 hidden md:table-cell">
                <span v-if="p.category" class="badge badge-neutral">{{ p.category }}</span>
                <span v-else class="text-slate-400 dark:text-slate-500">-</span>
              </td>
              <td class="px-4 py-3 text-center">
                <span :class="p.is_active ? 'badge-success' : 'badge-neutral'" class="badge">
                  {{ p.is_active ? 'Aktif' : 'Nonaktif' }}
                </span>
              </td>
              <td class="px-4 py-3 text-center">
                <span v-if="p.is_posted" class="badge badge-info">Terposting</span>
                <span v-else class="badge badge-warning">Draft</span>
              </td>
              <td class="px-4 py-3">
                <div class="flex items-center justify-end gap-1">
                  <button v-if="!p.is_posted" @click="openForm(p)" class="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 dark:text-slate-400 dark:hover:text-primary-400 rounded-xl transition-colors" title="Edit" aria-label="Edit">
                    <Edit class="w-4 h-4" />
                  </button>
                  <button v-if="!p.is_posted" @click="handleDelete(p)" class="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 dark:text-slate-400 dark:hover:text-rose-400 rounded-xl transition-colors" title="Hapus" aria-label="Hapus">
                    <Trash2 class="w-4 h-4" />
                  </button>
                  <button v-if="!p.is_posted" @click="openPromoteModal(p)" class="btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700" title="Promosikan ke Google Maps" aria-label="Promosikan">
                    <Send class="w-4 h-4" />
                  </button>
                  <button v-if="p.is_posted" @click="handleUnpromote(p)" class="p-2 text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 dark:text-slate-400 dark:hover:text-amber-400 rounded-xl transition-colors" title="Hapus dari Google Maps" aria-label="Hapus dari Google Maps">
                    <Ban class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="pagination.totalPages > 1" class="px-4 py-3 border-t border-slate-200/60 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p class="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
          Menampilkan <span class="font-bold text-slate-900 dark:text-white">{{ (pagination.page - 1) * pagination.limit + 1 }}</span>–<span class="font-bold text-slate-900 dark:text-white">{{ Math.min(pagination.page * pagination.limit, pagination.total) }}</span> dari <span class="font-bold text-slate-900 dark:text-white">{{ pagination.total }}</span>
        </p>
        <div class="flex items-center gap-1">
          <button v-for="pg in visiblePages" :key="pg" @click="goPage(pg)" class="btn btn-sm" :class="pg === pagination.page ? 'bg-primary-600 text-white border-primary-600' : 'btn-secondary'">{{ pg }}</button>
        </div>
      </div>
    </div>

    <!-- Create/Edit Modal -->
    <div v-if="showForm" class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" @click.self="showForm = false" role="dialog" aria-modal="true" aria-labelledby="form-title">
      <div class="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div class="card-header">
          <h3 id="form-title" class="text-lg font-semibold text-slate-900 dark:text-white">{{ editingProduct ? 'Edit Produk' : 'Tambah Produk Baru' }}</h3>
        </div>
        <div class="card-body space-y-4">
          <div>
            <label class="label">Nama Produk *</label>
            <input v-model="form.name" class="input" placeholder="Contoh: Bouquet Wisuda Premium" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label">Harga (Rp)</label>
              <input v-model.number="form.price" type="number" min="0" class="input" placeholder="150000" />
            </div>
            <div>
              <label class="label">Kategori</label>
              <input v-model="form.category" class="input" placeholder="Wisuda / Ulang Tahun" />
            </div>
          </div>
          <div>
            <label class="label">Deskripsi</label>
            <textarea v-model="form.description" rows="3" class="input" placeholder="Deskripsi singkat produk..."></textarea>
          </div>
          <div>
            <label class="label">URL Foto</label>
            <input v-model="form.photo_url" type="url" class="input" placeholder="https://example.com/foto.jpg" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label">Tipe CTA</label>
              <select v-model="form.cta_type" class="select">
                <option value="SHOP">Belanja</option>
                <option value="ORDER">Pesan</option>
                <option value="LEARN_MORE">Pelajari Lebih Lanjut</option>
                <option value="CALL">Telepon</option>
                <option value="BOOK">Booking</option>
              </select>
            </div>
            <div>
              <label class="label">Link CTA</label>
              <input v-model="form.cta_url" type="url" class="input" placeholder="https://..." />
            </div>
          </div>
          <div class="flex items-center gap-2">
            <input type="checkbox" v-model="form.is_active" id="is_active" class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-white/[0.12] dark:text-primary-500" />
            <label for="is_active" class="text-sm text-slate-700 dark:text-slate-300">Aktif</label>
          </div>
        </div>
        <div class="card-header flex justify-end gap-3">
          <button @click="showForm = false" class="btn btn-secondary">Batal</button>
          <button @click="handleSave" :disabled="saving || !form.name" class="btn-primary" :class="{ 'opacity-50 cursor-not-allowed': saving || !form.name }">
            {{ saving ? 'Menyimpan...' : (editingProduct ? 'Simpan' : 'Tambah') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Promote Modal -->
    <div v-if="showPromoteModal" class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" @click.self="showPromoteModal = false" role="dialog" aria-modal="true" aria-labelledby="promote-title">
      <div class="card w-full max-w-md">
        <div class="card-header">
          <h3 id="promote-title" class="text-lg font-semibold text-slate-900 dark:text-white">Promosikan ke Google Maps</h3>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Pilih lokasi untuk mempublikasikan produk ini sebagai postingan.</p>
        </div>
        <div class="card-body space-y-4">
          <div>
            <label class="label">Produk</label>
            <p class="text-sm font-medium text-slate-800 dark:text-white">{{ promotingProduct?.name }}</p>
          </div>
          <div>
            <label class="label">Pilih Lokasi</label>
            <select v-model="promoteLocation" class="select">
              <option value="">-- Pilih Lokasi --</option>
              <option v-for="loc in locations" :key="loc._v4name" :value="loc._v4name">{{ loc.title || loc.name }}</option>
            </select>
          </div>
        </div>
        <div class="card-header flex justify-end gap-3">
          <button @click="showPromoteModal = false" class="btn btn-secondary">Batal</button>
          <button @click="handlePromote" :disabled="promoting || !promoteLocation" class="btn bg-emerald-600 text-white hover:bg-emerald-700" :class="{ 'opacity-50 cursor-not-allowed': promoting || !promoteLocation }">
            {{ promoting ? 'Menerbitkan...' : 'Publikasikan' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toast.show" class="fixed bottom-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all" :class="toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'">
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { googleBusinessService } from '@/services/googleBusinessService'
import PageHeader from '@/components/PageHeader.vue'
import SearchInput from '@/components/common/SearchInput.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { Plus, Edit, Trash2, Send, Ban, ChevronLeft, ChevronRight } from 'lucide-vue-next'

const loading = ref(true)
const saving = ref(false)
const products = ref<any[]>([])
const pagination = ref({ total: 0, page: 1, limit: 15, totalPages: 0 })
const showForm = ref(false)
const editingProduct = ref<any>(null)
const locations = ref<any[]>([])

const filters = ref({ search: '', is_posted: '', is_active: '' })

const form = ref({ name: '', description: '', price: null as number | null, category: '', photo_url: '', cta_type: 'SHOP', cta_url: '', is_active: true })

const showPromoteModal = ref(false)
const promotingProduct = ref<any>(null)
const promoteLocation = ref('')
const promoting = ref(false)

const toast = ref({ show: false, message: '', type: 'success' })
let toastTimer: any = null

const showToast = (message: string, type = 'success') => {
  toast.value = { show: true, message, type }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value.show = false }, 3000)
}

const formatNumber = (n: number) => new Intl.NumberFormat('id-ID').format(n)

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Google Business', path: '/google-business' },
  { name: 'Produk GBP', path: '/google-business/products' },
])

const visiblePages = computed(() => {
  const { page, totalPages } = pagination.value
  const pages: number[] = []
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, page + 2)
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
})

let searchTimeout: any = null
const debounceSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => loadProducts(), 400)
}

const loadProducts = async (page = 1) => {
  loading.value = true
  try {
    const data = await googleBusinessService.listProducts({
      page, limit: 15,
      search: filters.value.search || undefined,
      is_posted: filters.value.is_posted || undefined,
      is_active: filters.value.is_active || undefined,
    })
    products.value = data.products
    pagination.value = data.pagination
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const loadLocations = async () => {
  try {
    const data = await googleBusinessService.listLocations()
    locations.value = data.locations || []
  } catch (e) { console.error(e) }
}

const goPage = (pg: number) => loadProducts(pg)

const resetFilters = () => {
  filters.value = { search: '', is_posted: '', is_active: '' }
  loadProducts()
}

const openForm = (product?: any) => {
  editingProduct.value = product || null
  if (product) {
    form.value = {
      name: product.name,
      description: product.description || '',
      price: product.price,
      category: product.category || '',
      photo_url: product.photo_url || '',
      cta_type: product.cta_type || 'SHOP',
      cta_url: product.cta_url || '',
      is_active: product.is_active,
    }
  } else {
    form.value = { name: '', description: '', price: null, category: '', photo_url: '', cta_type: 'SHOP', cta_url: '', is_active: true }
  }
  showForm.value = true
}

const handleSave = async () => {
  saving.value = true
  try {
    if (editingProduct.value) {
      await googleBusinessService.updateProduct(editingProduct.value.id, form.value)
      showToast('Produk berhasil diperbarui!')
    } else {
      await googleBusinessService.createProduct(form.value)
      showToast('Produk berhasil ditambahkan!')
    }
    showForm.value = false
    await loadProducts(pagination.value.page)
  } catch (e: any) {
    showToast(e.message || 'Gagal menyimpan produk', 'error')
  } finally {
    saving.value = false
  }
}

const handleDelete = async (product: any) => {
  if (!confirm(`Hapus produk "${product.name}"?`)) return
  try {
    await googleBusinessService.deleteProduct(product.id)
    showToast('Produk berhasil dihapus')
    await loadProducts(pagination.value.page)
  } catch (e: any) {
    showToast(e.message || 'Gagal menghapus produk', 'error')
  }
}

const openPromoteModal = (product: any) => {
  promotingProduct.value = product
  promoteLocation.value = ''
  showPromoteModal.value = true
}

const handlePromote = async () => {
  if (!promotingProduct.value || !promoteLocation.value) return
  promoting.value = true
  try {
    await googleBusinessService.promoteProduct(promotingProduct.value.id, promoteLocation.value)
    showToast('Produk berhasil dipromosikan ke Google Maps!')
    showPromoteModal.value = false
    await loadProducts(pagination.value.page)
  } catch (e: any) {
    showToast(e.message || 'Gagal mempromosikan produk', 'error')
  } finally {
    promoting.value = false
  }
}

const handleUnpromote = async (product: any) => {
  if (!confirm(`Hapus postingan "${product.name}" dari Google Maps? Produk tetap tersimpan.`)) return
  try {
    await googleBusinessService.unpromoteProduct(product.id)
    showToast('Postingan berhasil dihapus dari Google Maps')
    await loadProducts(pagination.value.page)
  } catch (e: any) {
    showToast(e.message || 'Gagal menghapus postingan', 'error')
  }
}

onMounted(() => {
  loadProducts()
  loadLocations()
})
</script>
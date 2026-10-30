<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { resellerAdminService } from '@/services/resellerAdminService'
import { Store, CheckCircle2, XCircle, PauseCircle, ShieldQuestion, Search, RefreshCw } from 'lucide-vue-next'

interface ResellerUser {
  name: string
  email: string
  phone: string
}

interface Reseller {
  id: number
  user_id: number
  slug: string
  shop_name: string
  shop_logo_url?: string | null
  shop_bio?: string | null
  whatsapp_number?: string | null
  tier: string
  status: string
  total_orders?: number
  approved_at?: string | null
  rejection_reason?: string | null
  createdAt: string
  updatedAt: string
  user?: ResellerUser
}

const statusMeta: Record<string, { label: string; classes: string }> = {
  pending_review: { label: 'Menunggu Review', classes: 'bg-amber-50 text-amber-700 border-amber-200' },
  active: { label: 'Aktif', classes: 'bg-green-50 text-green-700 border-green-200' },
  suspended: { label: 'Ditangguhkan', classes: 'bg-red-50 text-red-700 border-red-200' },
  rejected: { label: 'Ditolak', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
}

const tierMeta: Record<string, { label: string; classes: string }> = {
  silver: { label: 'Silver', classes: 'bg-gray-100 text-gray-700 border-gray-200' },
  gold: { label: 'Gold', classes: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  platinum: { label: 'Platinum', classes: 'bg-purple-50 text-purple-700 border-purple-200' },
}

const statusOptions = ['', 'pending_review', 'active', 'suspended', 'rejected']
const tierOptions = ['', 'silver', 'gold', 'platinum']

const resellers = ref<Reseller[]>([])
const loading = ref(false)
const error = ref('')
const statusFilter = ref('')
const tierFilter = ref('')
const tierDrafts = reactive<Record<number, string>>({})
const actionLoading = ref<number | null>(null)
const tierLoading = ref<number | null>(null)

const rejectTarget = ref<Reseller | null>(null)
const rejectReason = ref('')
const isRejectModalOpen = ref(false)
const rejectLoading = ref(false)

const fetchResellers = async () => {
  loading.value = true
  error.value = ''
  try {
    resellers.value = await resellerAdminService.listResellers({
      status: statusFilter.value || undefined,
      tier: tierFilter.value || undefined,
    })
  } catch (err: any) {
    error.value = err.message || 'Gagal memuat daftar reseller'
  } finally {
    loading.value = false
  }
}

const applyFilters = () => {
  fetchResellers()
}

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '-'

const approveReseller = async (r: Reseller) => {
  if (!confirm(`Setujui "${r.shop_name}" sebagai reseller aktif?`)) return
  actionLoading.value = r.id
  error.value = ''
  try {
    await resellerAdminService.approve(r.id)
    await fetchResellers()
  } catch (err: any) {
    error.value = err.message || 'Gagal menyetujui reseller'
  } finally {
    actionLoading.value = null
  }
}

const openRejectModal = (r: Reseller) => {
  rejectTarget.value = r
  rejectReason.value = ''
  isRejectModalOpen.value = true
}

const closeRejectModal = () => {
  isRejectModalOpen.value = false
  rejectTarget.value = null
  rejectReason.value = ''
}

const submitReject = async () => {
  if (!rejectTarget.value || rejectReason.value.trim().length < 5) return
  rejectLoading.value = true
  error.value = ''
  try {
    await resellerAdminService.reject(rejectTarget.value.id, rejectReason.value.trim())
    closeRejectModal()
    await fetchResellers()
  } catch (err: any) {
    error.value = err.message || 'Gagal menolak reseller'
  } finally {
    rejectLoading.value = false
  }
}

const toggleSuspend = async (r: Reseller) => {
  if (r.status === 'suspended') {
    if (!confirm(`Aktifkan kembali reseller "${r.shop_name}"?`)) return
    approveReseller(r)
    return
  }
  if (!confirm(`Tangguhkan reseller "${r.shop_name}"?`)) return
  actionLoading.value = r.id
  error.value = ''
  try {
    await resellerAdminService.suspend(r.id)
    await fetchResellers()
  } catch (err: any) {
    error.value = err.message || 'Gagal menangguhkan reseller'
  } finally {
    actionLoading.value = null
  }
}

const handleTierChange = async (r: Reseller, tier: string) => {
  if (tier === r.tier) return
  tierDrafts[r.id] = tier
  tierLoading.value = r.id
  try {
    await resellerAdminService.changeTier(r.id, tier)
    r.tier = tier
  } catch (err: any) {
    error.value = err.message || 'Gagal mengubah tier reseller'
    delete tierDrafts[r.id]
  } finally {
    tierLoading.value = null
  }
}

const onTierChange = (r: Reseller, event: Event) => {
  handleTierChange(r, (event.target as HTMLSelectElement).value)
}

onMounted(() => {
  fetchResellers()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Manajemen Reseller</h1>
        <p class="mt-1 text-sm text-gray-500">
          Kelola pendaftaran, status, dan tier toko reseller Happy Bouquet.
        </p>
      </div>
      <button
        @click="fetchResellers"
        :disabled="loading"
        class="inline-flex items-center justify-center px-4 py-2.5 border border-gray-200 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <RefreshCw class="w-5 h-5 mr-2" :class="loading ? 'animate-spin' : ''" />
        Muat Ulang
      </button>
    </div>

    <!-- Filters & Toolbar -->
    <div
      class="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-start md:items-center md:justify-between"
    >
      <div class="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
        <div>
          <label class="block text-xs font-medium text-gray-500 mb-1">Status</label>
          <select
            v-model="statusFilter"
            class="block w-full sm:w-52 pl-3 pr-8 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors"
          >
            <option value="">Semua Status</option>
            <option v-for="opt in statusOptions.slice(1)" :key="opt" :value="opt">
              {{ statusMeta[opt]?.label ?? opt }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-500 mb-1">Tier</label>
          <select
            v-model="tierFilter"
            class="block w-full sm:w-40 pl-3 pr-8 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors"
          >
            <option value="">Semua Tier</option>
            <option v-for="t in tierOptions.slice(1)" :key="t" :value="t">
              {{ tierMeta[t]?.label ?? t }}
            </option>
          </select>
        </div>
        <button
          @click="applyFilters"
          class="self-end inline-flex items-center justify-center px-4 py-2 mt-0 sm:mt-5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 transition-all hover:shadow-lg hover:shadow-rose-500/20"
        >
          <Search class="w-4 h-4 mr-2" />
          Terapkan Filter
        </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 border border-red-100">
      <div class="flex">
        <div class="flex-shrink-0">
          <XCircle class="h-5 w-5 text-red-400" />
        </div>
        <div class="ml-3">
          <h3 class="text-sm font-medium text-red-800">Terjadi kesalahan</h3>
          <div class="mt-1 text-sm text-red-700">{{ error }}</div>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <!-- Loading State -->
      <div v-if="loading && resellers.length === 0" class="p-12 flex flex-col items-center justify-center text-gray-500">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-600 mb-4"></div>
        <p>Memuat data reseller...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="resellers.length === 0" class="p-12 flex flex-col items-center justify-center text-center">
        <div class="h-24 w-24 bg-rose-50 rounded-full flex items-center justify-center mb-4">
          <Store class="h-10 w-10 text-rose-300" />
        </div>
        <h3 class="text-lg font-medium text-gray-900">Tidak ada reseller ditemukan</h3>
        <p class="mt-1 text-gray-500 max-w-sm mx-auto">
          {{ statusFilter || tierFilter ? 'Tidak ada reseller yang cocok dengan filter saat ini.' : 'Belum ada pendaftaran reseller.' }}
        </p>
      </div>

      <!-- Table -->
      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50/50">
            <tr>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Toko</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Pemilik</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">WhatsApp</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tier</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Pesanan</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Bergabung</th>
              <th scope="col" class="relative px-6 py-3">
                <span class="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="r in resellers" :key="r.id" class="hover:bg-gray-50/80 transition-colors">
              <td class="px-6 py-4">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10">
                    <img
                      v-if="r.shop_logo_url"
                      :src="r.shop_logo_url"
                      :alt="r.shop_name"
                      class="h-10 w-10 rounded-full object-cover border border-gray-200 shadow-sm"
                    />
                    <div
                      v-else
                      class="h-10 w-10 rounded-full bg-gradient-to-br from-rose-400 to-pink-600 flex items-center justify-center text-white font-bold text-sm shadow-md"
                    >
                      {{ r.shop_name.charAt(0).toUpperCase() }}
                    </div>
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-medium text-gray-900">{{ r.shop_name }}</div>
                    <div class="text-xs text-gray-500">
                      /{{ r.slug }}{{ r.shop_bio ? ` - ${r.shop_bio}` : '' }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4">
                <div class="flex flex-col">
                  <div class="text-sm text-gray-900">{{ r.user?.name ?? '-' }}</div>
                  <div class="text-xs text-gray-500">{{ r.user?.email ?? '-' }}</div>
                  <div class="text-xs text-gray-400">{{ r.user?.phone ?? '-' }}</div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{{ r.whatsapp_number || '-' }}</td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span
                  class="px-2.5 py-0.5 inline-flex text-xs font-medium rounded-full border"
                  :class="tierMeta[r.tier]?.classes ?? 'bg-gray-100 text-gray-700 border-gray-200'"
                >
                  {{ tierMeta[r.tier]?.label ?? r.tier }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span
                  class="px-2.5 py-0.5 inline-flex items-center gap-1 text-xs font-medium rounded-full border"
                  :class="statusMeta[r.status]?.classes ?? 'bg-gray-100 text-gray-700 border-gray-200'"
                >
                  <ShieldQuestion class="w-3.5 h-3.5" />
                  {{ statusMeta[r.status]?.label ?? r.status }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{{ r.total_orders ?? 0 }}</td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{{ formatDate(r.createdAt) }}</td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center justify-end gap-2">
                  <select
                    :value="tierDrafts[r.id] ?? r.tier"
                    @change="onTierChange(r, $event)"
                    :disabled="tierLoading === r.id || actionLoading === r.id"
                    class="pl-2 pr-6 py-1 border border-gray-200 rounded-lg bg-gray-50 text-xs text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors disabled:opacity-50"
                    title="Ubah tier"
                  >
                    <option value="silver">Silver</option>
                    <option value="gold">Gold</option>
                    <option value="platinum">Platinum</option>
                  </select>

                  <button
                    v-if="r.status === 'pending_review'"
                    @click="approveReseller(r)"
                    :disabled="actionLoading === r.id"
                    class="inline-flex items-center px-2.5 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Setujui reseller"
                  >
                    <div v-if="actionLoading === r.id" class="animate-spin w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full mr-1"></div>
                    <CheckCircle2 v-else class="w-4 h-4 mr-1" />
                    Setujui
                  </button>

                  <button
                    v-if="r.status === 'pending_review'"
                    @click="openRejectModal(r)"
                    :disabled="actionLoading === r.id"
                    class="inline-flex items-center px-2.5 py-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Tolak pendaftaran"
                  >
                    <XCircle class="w-4 h-4 mr-1" />
                    Tolak
                  </button>

                  <button
                    v-if="r.status === 'active'"
                    @click="toggleSuspend(r)"
                    :disabled="actionLoading === r.id"
                    class="inline-flex items-center px-2.5 py-1 text-xs font-medium text-red-600 border border-red-200 bg-white hover:bg-red-50 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Tangguhkan reseller"
                  >
                    <div v-if="actionLoading === r.id" class="animate-spin w-3.5 h-3.5 border-2 border-red-500 border-t-transparent rounded-full mr-1"></div>
                    <PauseCircle v-else class="w-4 h-4 mr-1" />
                    Suspend
                  </button>

                  <button
                    v-if="r.status === 'suspended'"
                    @click="toggleSuspend(r)"
                    :disabled="actionLoading === r.id"
                    class="inline-flex items-center px-2.5 py-1 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Aktifkan kembali reseller"
                  >
                    <div v-if="actionLoading === r.id" class="animate-spin w-3.5 h-3.5 border-2 border-green-600 border-t-transparent rounded-full mr-1"></div>
                    <CheckCircle2 v-else class="w-4 h-4 mr-1" />
                    Aktifkan
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Reject Modal -->
    <div
      v-if="isRejectModalOpen"
      class="fixed inset-0 z-50 overflow-y-auto"
      aria-labelledby="reject-modal-title"
      role="dialog"
      aria-modal="true"
    >
      <div class="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div class="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity" @click="closeRejectModal"></div>
        <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        <div
          class="inline-block align-bottom bg-white rounded-t-2xl sm:rounded-2xl text-left overflow-hidden shadow-xl transform transition-all sm:align-middle sm:max-w-lg w-full"
        >
          <div class="px-6 pt-6 pb-4">
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-3">
                <div class="h-10 w-10 rounded-full bg-red-50 flex items-center justify-center">
                  <XCircle class="h-6 w-6 text-red-500" />
                </div>
                <div>
                  <h3 class="text-lg font-semibold text-gray-900">Tolak Reseller</h3>
                  <p class="text-sm text-gray-500">Masukkan alasan penolakan untuk {{ rejectTarget?.shop_name }}</p>
                </div>
              </div>
              <button @click="closeRejectModal" class="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors">
                <XCircle class="w-5 h-5" />
              </button>
            </div>

            <div class="mt-4">
              <label class="block text-sm font-medium text-gray-700 mb-1">Alasan Penolakan</label>
              <textarea
                v-model="rejectReason"
                rows="4"
                class="block w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors resize-none"
                placeholder="Contoh: Foto toko tidak jelas, NIB tidak terverifikasi..."
              ></textarea>
              <p class="mt-1 text-xs text-gray-500">Alasan wajib diisi minimal 5 karakter.</p>
              <p
                v-if="rejectReason.trim().length > 0 && rejectReason.trim().length < 5"
                class="mt-1 text-xs text-red-600"
              >
                Alasan terlalu pendek ({{ rejectReason.trim().length }}/5 karakter).
              </p>
            </div>
          </div>

          <div class="px-6 py-4 bg-gray-50 rounded-b-2xl flex flex-col sm:flex-row-reverse gap-3">
            <button
              @click="submitReject"
              :disabled="rejectReason.trim().length < 5 || rejectLoading"
              class="inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span v-if="rejectLoading" class="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></span>
              Tolak Reseller
            </button>
            <button
              @click="closeRejectModal"
              class="inline-flex items-center justify-center px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200 transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
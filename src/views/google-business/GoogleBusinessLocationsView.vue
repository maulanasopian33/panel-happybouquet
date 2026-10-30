<template>
  <div class="space-y-6 animate-fade-in">
    <PageHeader 
      title="Lokasi & Jam Operasional" 
      subtitle="Kelola info bisnis dan jam buka di Google Maps."
      :breadcrumbs="breadcrumbs"
    >
      <template #actions>
        <button @click="loadLocations" :disabled="loading" class="btn btn-secondary">
          {{ loading ? 'Memuat...' : 'Muat Ulang' }}
        </button>
      </template>
    </PageHeader>

    <div v-if="loading" class="card-body flex items-center justify-center py-12">
      <div class="flex flex-col items-center gap-3">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        <span class="text-sm text-slate-500 dark:text-slate-400">Memuat data lokasi...</span>
      </div>
    </div>

    <div v-else-if="!locations.length" class="card border-amber-200/60 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/20">
      <div class="card-body text-center">
        <p class="text-amber-800 dark:text-amber-200">Tidak ada lokasi ditemukan. Pastikan akun Google Business sudah terhubung dan memiliki lokasi terverifikasi.</p>
      </div>
    </div>

    <div v-else class="space-y-6">
      <div v-for="loc in locations" :key="loc.name" class="card">
        <div class="card-header flex items-start justify-between">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-white">{{ loc.title || 'Toko' }}</h3>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">{{ formatAddress(loc.storefrontAddress) }}</p>
          </div>
          <span class="badge badge-success">Aktif</span>
        </div>

        <!-- Edit Info Bisnis -->
        <div class="card-body pt-0">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label class="label text-sm">Nama Bisnis</label>
              <input v-model="loc._editTitle" class="input" />
            </div>
            <div>
              <label class="label text-sm">Telepon</label>
              <input v-model="loc._editPhone" class="input" />
            </div>
            <div>
              <label class="label text-sm">Website</label>
              <input v-model="loc._editWebsite" class="input" type="url" />
            </div>
          </div>
          <button @click="saveLocation(loc)" :disabled="loc._saving" class="btn btn-primary btn-sm">
            {{ loc._saving ? 'Menyimpan...' : 'Simpan Info' }}
          </button>
        </div>

        <!-- Jam Operasional -->
        <div class="card-body pt-4 border-t border-slate-200/60 dark:border-white/[0.06]">
          <h4 class="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Jam Operasional</h4>
          <div class="mb-4">
            <div class="flex flex-wrap gap-2 mb-4">
              <label v-for="(label, key) in dayLabels" :key="key" class="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                <input type="checkbox" :value="key" v-model="loc._editDays" class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-white/[0.12] dark:text-primary-500" />
                {{ label }}
              </label>
            </div>
            <div class="flex gap-3 items-end">
              <div class="flex-1">
                <label class="label text-sm">Buka</label>
                <input type="time" v-model="loc._editOpenTime" class="input" />
              </div>
              <div class="flex-1">
                <label class="label text-sm">Tutup</label>
                <input type="time" v-model="loc._editCloseTime" class="input" />
              </div>
              <button @click="saveHours(loc)" :disabled="loc._savingHours" class="btn bg-emerald-600 text-white hover:bg-emerald-700 btn-sm mt-6">
                {{ loc._savingHours ? 'Menyimpan...' : 'Simpan Jam' }}
              </button>
            </div>
          </div>
          <div v-if="loc.regularHours?.periods?.length" class="mt-4">
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-2">Jam yang berlaku:</p>
            <div class="flex flex-wrap gap-2">
              <span v-for="p in loc.regularHours.periods" :key="p.openDay" class="badge badge-neutral text-xs px-2 py-1">
                {{ dayLabels[p.openDay] }}: {{ pad(p.openTime) }}–{{ pad(p.closeTime) }}
              </span>
            </div>
          </div>
        </div>

        <div v-if="loc._msg" class="card-body pt-4 border-t border-slate-200/60 dark:border-white/[0.06]">
          <p class="text-sm" :class="loc._msgType === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ loc._msg }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { googleBusinessService } from '@/services/googleBusinessService'
import PageHeader from '@/components/PageHeader.vue'
import { RefreshCw } from 'lucide-vue-next'

const loading = ref(true)
const locations = ref<any[]>([])

const dayLabels: Record<string, string> = {
  MONDAY: 'Senin', TUESDAY: 'Selasa', WEDNESDAY: 'Rabu',
  THURSDAY: 'Kamis', FRIDAY: 'Jumat', SATURDAY: 'Sabtu', SUNDAY: 'Minggu',
}

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Google Business', path: '/google-business' },
  { name: 'Lokasi & Jam', path: '/google-business/locations' },
])

const pad = (t: any) => `${String(t?.hours ?? 0).padStart(2, '0')}:${String(t?.minutes ?? 0).padStart(2, '0')}`

const formatAddress = (addr: any) => {
  if (!addr) return ''
  const lines = addr.addressLines || []
  return [...lines, addr.locality, addr.administrativeArea, addr.postalCode].filter(Boolean).join(', ')
}

const loadLocations = async () => {
  loading.value = true
  try {
    const data = await googleBusinessService.listLocations()
    locations.value = (data.locations || []).map((loc: any) => ({
      ...loc,
      _editTitle: loc.title || '',
      _editPhone: loc.phoneNumbers?.primaryPhone || '',
      _editWebsite: loc.websiteUri || '',
      _editDays: (loc.regularHours?.periods || []).map((p: any) => p.openDay),
      _editOpenTime: loc.regularHours?.periods?.[0] ? pad(loc.regularHours.periods[0].openTime) : '09:00',
      _editCloseTime: loc.regularHours?.periods?.[0] ? pad(loc.regularHours.periods[0].closeTime) : '17:00',
      _saving: false,
      _savingHours: false,
      _msg: '',
      _msgType: '',
    }))
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const saveLocation = async (loc: any) => {
  loc._saving = true
  loc._msg = ''
  try {
    await googleBusinessService.updateLocation(loc.name, {
      title: loc._editTitle,
      phone: loc._editPhone,
      website: loc._editWebsite,
    })
    loc._msg = 'Info bisnis berhasil diperbarui!'
    loc._msgType = 'success'
  } catch (e: any) {
    loc._msg = e.message || 'Gagal menyimpan'
    loc._msgType = 'error'
  } finally {
    loc._saving = false
  }
}

const saveHours = async (loc: any) => {
  loc._savingHours = true
  loc._msg = ''
  try {
    await googleBusinessService.updateHours(loc.name, loc._editDays, loc._editOpenTime, loc._editCloseTime)
    loc._msg = 'Jam operasional berhasil diperbarui!'
    loc._msgType = 'success'
    await loadLocations()
  } catch (e: any) {
    loc._msg = e.message || 'Gagal menyimpan jam'
    loc._msgType = 'error'
  } finally {
    loc._savingHours = false
  }
}

onMounted(loadLocations)
</script>
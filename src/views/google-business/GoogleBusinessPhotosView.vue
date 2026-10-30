<template>
  <div class="space-y-6 animate-fade-in">
    <PageHeader 
      title="Foto Toko" 
      subtitle="Kelola foto profil bisnis di Google Maps. Foto di-cache untuk menghindari rate limit."
      :breadcrumbs="breadcrumbs"
    />

    <!-- Upload Form -->
    <div class="card">
      <div class="card-header">
        <h3 class="text-lg font-semibold text-slate-900 dark:text-white">Unggah Foto</h3>
      </div>
      <div class="card-body">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="label">Lokasi</label>
            <select v-model="uploadForm.locationV4Name" class="select">
              <option value="">-- Pilih --</option>
              <option v-for="loc in locations" :key="loc._v4name" :value="loc._v4name">{{ loc.title || loc.name }}</option>
            </select>
          </div>
          <div class="md:col-span-2">
            <label class="label">URL Foto (publik)</label>
            <input v-model="uploadForm.photoUrl" type="url" class="input" placeholder="https://example.com/foto.jpg" />
          </div>
          <div>
            <label class="label">Kategori</label>
            <select v-model="uploadForm.category" class="select">
              <option value="COVER">Cover</option>
              <option value="PROFILE">Profil</option>
              <option value="EXTERIOR">Eksterior</option>
              <option value="INTERIOR">Interior</option>
              <option value="PRODUCT">Produk</option>
              <option value="ADDITIONAL">Lainnya</option>
            </select>
          </div>
        </div>
        <button @click="handleUpload" :disabled="!uploadForm.locationV4Name || !uploadForm.photoUrl || uploading" class="mt-4 btn bg-emerald-600 text-white hover:bg-emerald-700">
          {{ uploading ? 'Mengunggah...' : 'Unggah Foto' }}
        </button>
        <p v-if="uploadMsg" class="mt-2 text-sm" :class="uploadMsgType === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ uploadMsg }}</p>
      </div>
    </div>

    <!-- Galeri -->
    <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-4">Galeri Foto</h3>
    <div v-if="loading" class="card-body flex items-center justify-center py-12">
      <div class="flex flex-col items-center gap-3">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        <span class="text-sm text-slate-500 dark:text-slate-400">Memuat galeri...</span>
      </div>
    </div>
    <div v-else class="space-y-6">
      <div v-for="loc in locations" :key="loc._v4name">
        <h4 class="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2">{{ loc.title || loc.name }}</h4>
        <div v-if="!loc._media?.length" class="card border-slate-200/60 dark:border-white/[0.06]">
          <div class="card-body text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada foto.
          </div>
        </div>
        <div v-else class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div v-for="item in loc._media" :key="item.name" class="card overflow-hidden">
            <div class="aspect-square bg-slate-100 dark:bg-surface-800 flex items-center justify-center overflow-hidden p-0">
              <img :src="item.thumbnailUrl || item.googleUrl" :alt="item.mediaFormat" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
            </div>
            <div class="card-body p-2 flex items-center justify-between">
              <span class="text-xs text-slate-400 dark:text-slate-500">{{ item.locationAssociation?.category || '-' }}</span>
              <button @click="handleDelete(item)" class="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 font-medium">Hapus</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, computed } from 'vue'
import { googleBusinessService } from '@/services/googleBusinessService'
import PageHeader from '@/components/PageHeader.vue'

const loading = ref(true)
const uploading = ref(false)
const locations = ref<any[]>([])
const uploadMsg = ref('')
const uploadMsgType = ref('')

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Google Business', path: '/google-business' },
  { name: 'Foto', path: '/google-business/photos' },
])

const uploadForm = reactive({ locationV4Name: '', photoUrl: '', category: 'ADDITIONAL' })

const loadData = async () => {
  loading.value = true
  try {
    const data = await googleBusinessService.listLocations()
    const locs = data.locations || []
    for (const loc of locs) {
      loc._media = []
      try {
        const mediaData = await googleBusinessService.listMedia(loc._v4name)
        loc._media = mediaData.mediaItems || []
      } catch { loc._media = [] }
    }
    locations.value = locs
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const handleUpload = async () => {
  uploading.value = true
  uploadMsg.value = ''
  try {
    await googleBusinessService.uploadPhoto(uploadForm.locationV4Name, uploadForm.photoUrl, uploadForm.category)
    uploadMsg.value = 'Foto berhasil diunggah!'
    uploadMsgType.value = 'success'
    uploadForm.photoUrl = ''
    await loadData()
  } catch (e: any) {
    uploadMsg.value = e.message || 'Gagal mengunggah foto'
    uploadMsgType.value = 'error'
  } finally {
    uploading.value = false
  }
}

const handleDelete = async (item: any) => {
  if (!confirm('Hapus foto ini?')) return
  try {
    await googleBusinessService.deleteMedia(item.name)
    await loadData()
  } catch (e: any) {
    alert(e.message || 'Gagal menghapus foto')
  }
}

onMounted(loadData)
</script>
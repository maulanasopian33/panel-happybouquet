<template>
  <div class="space-y-6 animate-fade-in">
    <PageHeader 
      title="Postingan Google Maps" 
      subtitle="Buat dan kelola postingan promo di profil bisnis Anda."
      :breadcrumbs="breadcrumbs"
    />

    <!-- Form Buat Postingan -->
    <div class="card">
      <div class="card-header">
        <h3 class="text-lg font-semibold text-slate-900 dark:text-white">Buat Postingan Baru</h3>
      </div>
      <div class="card-body space-y-4">
        <div>
          <label class="label">Pilih Lokasi</label>
          <select v-model="form.locationV4Name" class="select">
            <option value="">-- Pilih Lokasi --</option>
            <option v-for="loc in locations" :key="loc._v4name" :value="loc._v4name">{{ loc.title || loc.name }}</option>
          </select>
        </div>
        <div>
          <label class="label">Deskripsi Promo</label>
          <textarea v-model="form.summary" rows="4" class="input" placeholder="Contoh: Ready Stock Special Graduation Bouquet edisi terbatas!"></textarea>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label class="label">Tipe CTA</label>
            <select v-model="form.ctaType" class="select">
              <option value="SHOP">Belanja</option>
              <option value="ORDER">Pesan</option>
              <option value="LEARN_MORE">Pelajari Lebih Lanjut</option>
              <option value="CALL">Telepon</option>
              <option value="BOOK">Booking</option>
            </select>
          </div>
          <div class="md:col-span-2">
            <label class="label">Link CTA</label>
            <input v-model="form.ctaUrl" type="url" class="input" placeholder="https://..." />
          </div>
        </div>
        <button @click="handleCreate" :disabled="!form.locationV4Name || !form.summary || creating" class="btn btn-primary">
          {{ creating ? 'Menerbitkan...' : 'Publikasikan ke Google Maps' }}
        </button>
        <p v-if="formMsg" class="text-sm" :class="formMsgType === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ formMsg }}</p>
      </div>
    </div>

    <!-- Daftar Postingan -->
    <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-4">Daftar Postingan Aktif</h3>
    <div v-if="loading" class="card-body flex items-center justify-center py-12">
      <div class="flex flex-col items-center gap-3">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        <span class="text-sm text-slate-500 dark:text-slate-400">Memuat postingan...</span>
      </div>
    </div>
    <div v-else class="space-y-6">
      <div v-for="loc in locations" :key="loc._v4name">
        <h4 class="text-sm font-semibold text-slate-600 dark:text-slate-400 mb-2">{{ loc.title || loc.name }}</h4>
        <div v-if="!loc._posts?.length" class="card border-slate-200/60 dark:border-white/[0.06]">
          <div class="card-body text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada postingan aktif.
          </div>
        </div>
        <div v-else class="space-y-3">
          <div v-for="post in loc._posts" :key="post.name" class="card">
            <div class="card-body">
              <p class="text-sm text-slate-800 dark:text-white">{{ post.summary }}</p>
              <div class="flex items-center justify-between mt-3">
                <span class="text-xs text-slate-400 dark:text-slate-500">Status: {{ post.state || '-' }}</span>
                <button @click="handleDelete(post)" class="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 font-medium">Hapus</button>
              </div>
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
const creating = ref(false)
const locations = ref<any[]>([])
const formMsg = ref('')
const formMsgType = ref('')

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Google Business', path: '/google-business' },
  { name: 'Postingan', path: '/google-business/posts' },
])

const form = reactive({ locationV4Name: '', summary: '', ctaType: 'SHOP', ctaUrl: '' })

const loadData = async () => {
  loading.value = true
  try {
    const data = await googleBusinessService.listLocations()
    const locs = data.locations || []
    for (const loc of locs) {
      loc._posts = []
      try {
        const postData = await googleBusinessService.listPosts(loc._v4name)
        loc._posts = postData.localPosts || []
      } catch { loc._posts = [] }
    }
    locations.value = locs
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const handleCreate = async () => {
  creating.value = true
  formMsg.value = ''
  try {
    await googleBusinessService.createPost(form.locationV4Name, {
      summary: form.summary,
      ctaType: form.ctaType,
      ctaUrl: form.ctaUrl,
    })
    formMsg.value = 'Postingan berhasil dipublikasikan!'
    formMsgType.value = 'success'
    form.summary = ''
    form.ctaUrl = ''
    await loadData()
  } catch (e: any) {
    formMsg.value = e.message || 'Gagal membuat postingan'
    formMsgType.value = 'error'
  } finally {
    creating.value = false
  }
}

const handleDelete = async (post: any) => {
  if (!confirm('Hapus postingan ini?')) return
  try {
    await googleBusinessService.deletePost(post.name)
    await loadData()
  } catch (e: any) {
    alert(e.message || 'Gagal menghapus postingan')
  }
}

onMounted(loadData)
</script>
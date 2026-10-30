<template>
  <div class="space-y-6 animate-fade-in">
    <PageHeader 
      title="Ulasan Pelanggan" 
      subtitle="Balas dan kelola ulasan dari Google Maps."
      :breadcrumbs="breadcrumbs"
    />

    <div v-if="loading" class="card-body flex items-center justify-center py-12">
      <div class="flex flex-col items-center gap-3">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        <span class="text-sm text-slate-500 dark:text-slate-400">Memuat ulasan...</span>
      </div>
    </div>

    <div v-else-if="!locations.length" class="card border-amber-200/60 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/20">
      <div class="card-body text-center">
        <p class="text-amber-800 dark:text-amber-200">Tidak ada lokasi ditemukan.</p>
      </div>
    </div>

    <div v-else class="space-y-8">
      <div v-for="loc in locations" :key="loc._v4name">
        <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-4">{{ loc.title || loc.name }}</h3>

        <div v-if="loc._reviewsLoading" class="card-body text-center py-8">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto mb-2"></div>
          <span class="text-sm text-slate-500 dark:text-slate-400">Memuat ulasan...</span>
        </div>

        <div v-else-if="!loc._reviews?.length" class="card border-slate-200/60 dark:border-white/[0.06]">
          <div class="card-body text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada ulasan di lokasi ini.
          </div>
        </div>

        <div v-else class="space-y-4">
          <div v-for="rev in loc._reviews" :key="rev.name" class="card">
            <div class="card-body">
              <div class="flex items-start justify-between">
                <div>
                  <p class="font-semibold text-slate-900 dark:text-white">{{ rev.reviewer?.displayName || 'Pelanggan' }}</p>
                  <p class="text-amber-500 text-sm tracking-wider">{{ starLabel(rev.starRating) }}</p>
                </div>
                <span class="text-xs text-slate-400 dark:text-slate-500">{{ formatDate(rev.updateTime) }}</span>
              </div>
              <p class="mt-3 text-sm text-slate-700 dark:text-slate-300 italic">"{{ rev.comment || 'Tanpa komentar' }}"</p>

              <!-- Balasan toko -->
              <div v-if="rev.reviewReply?.comment" class="mt-4 p-3 bg-blue-50/50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-lg">
                <p class="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">Balasan Toko:</p>
                <p class="text-sm text-blue-800 dark:text-blue-300">{{ rev.reviewReply.comment }}</p>
                <button @click="handleDeleteReply(rev)" class="mt-2 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 font-medium">Hapus Balasan</button>
              </div>

              <!-- Form balas -->
              <div v-else class="mt-4 flex gap-2">
                <input v-model="rev._replyText" placeholder="Tulis balasan..." class="input flex-1" />
                <button @click="handleReply(rev)" :disabled="!rev._replyText || rev._replying" class="btn btn-primary btn-sm whitespace-nowrap">
                  {{ rev._replying ? 'Mengirim...' : 'Kirim' }}
                </button>
              </div>

              <div v-if="rev._msg" class="mt-2 text-xs" :class="rev._msgType === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ rev._msg }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { googleBusinessService } from '@/services/googleBusinessService'
import PageHeader from '@/components/PageHeader.vue'

const loading = ref(true)
const locations = ref<any[]>([])

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Google Business', path: '/google-business' },
  { name: 'Ulasan', path: '/google-business/reviews' },
])

const starLabel = (rating: string) => {
  const map: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 }
  const n = map[rating] || 0
  return '★'.repeat(n) + '☆'.repeat(5 - n)
}

const formatDate = (d: string) => d ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(d)) : '-'

const loadData = async () => {
  loading.value = true
  try {
    const data = await googleBusinessService.listLocations()
    const locs = data.locations || []
    for (const loc of locs) {
      loc._reviews = []
      loc._reviewsLoading = true
      try {
        const revData = await googleBusinessService.listReviews(loc._v4name)
        loc._reviews = (revData.reviews || []).map((r: any) => ({ ...r, _replyText: '', _replying: false, _msg: '', _msgType: '' }))
      } catch { loc._reviews = [] }
      loc._reviewsLoading = false
    }
    locations.value = locs
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const handleReply = async (rev: any) => {
  rev._replying = true
  rev._msg = ''
  try {
    await googleBusinessService.replyReview(rev.name, rev._replyText)
    rev.reviewReply = { comment: rev._replyText }
    rev._replyText = ''
    rev._msg = 'Balasan berhasil dikirim!'
    rev._msgType = 'success'
  } catch (e: any) {
    rev._msg = e.message || 'Gagal mengirim balasan'
    rev._msgType = 'error'
  } finally {
    rev._replying = false
  }
}

const handleDeleteReply = async (rev: any) => {
  if (!confirm('Hapus balasan ini?')) return
  try {
    await googleBusinessService.deleteReply(rev.name)
    rev.reviewReply = null
  } catch (e: any) {
    alert(e.message || 'Gagal menghapus balasan')
  }
}

onMounted(loadData)
</script>
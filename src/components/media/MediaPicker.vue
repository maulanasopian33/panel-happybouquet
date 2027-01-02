<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useMedia } from '@/composables/useMedia'
import { getMediaUrl } from '@/lib/mediaUrl'
import type { MediaItem } from '@/services/mediaService'
import {
  X,
  Trash2,
  Search,
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
} from 'lucide-vue-next'

const props = defineProps<{
  show: boolean
  accept?: string
}>()

const emit = defineEmits<{
  (e: 'select', media: MediaItem): void
  (e: 'close'): void
}>()

const { media, loading, pagination, fetchMedia, deleteMedia } = useMedia()

const searchQuery = ref('')
const deletingId = ref<number | null>(null)
const selectedId = ref<number | null>(null)

const filteredMedia = computed(() => {
  const choices=props.accept==='image/*' ? media.value.filter(m=>m.mimeType?.startsWith('image/')) : media.value
  if (!searchQuery.value) return choices
  const q = searchQuery.value.toLowerCase()
  return choices.filter(
    m => m.originalName.toLowerCase().includes(q) || (m.alt && m.alt.toLowerCase().includes(q))
  )
})

const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

const getImageUrl = (item: MediaItem) => {
  return getMediaUrl(item.path)
}

const handleDelete = async (id: number) => {
  if (!confirm('Hapus media ini?')) return
  deletingId.value = id
  try {
    await deleteMedia(id)
    if (selectedId.value === id) selectedId.value = null
  } catch (err: any) {
    alert(err.message || 'Gagal menghapus')
  } finally {
    deletingId.value = null
  }
}

const handleSelect = (item: MediaItem) => {
  selectedId.value = item.id
  emit('select', item)
}

const nextPage = () => {
  if (pagination.value.page < pagination.value.totalPages) {
    fetchMedia({ page: pagination.value.page + 1, limit: 20 })
  }
}

const prevPage = () => {
  if (pagination.value.page > 1) {
    fetchMedia({ page: pagination.value.page - 1, limit: 20 })
  }
}

watch(
  () => props.show,
  (val) => {
    if (val) {
      fetchMedia({ page: 1, limit: 20 })
      selectedId.value = null
      searchQuery.value = ''
    }
  }
)
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="emit('close')" />
        <div
          class="relative bg-white dark:bg-surface-800 rounded-3xl w-full max-w-4xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
        >
          <!-- Header -->
          <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-white/10">
            <div class="flex items-center gap-3">
              <div class="h-10 w-10 bg-rose-50 dark:bg-rose-500/10 rounded-xl flex items-center justify-center">
                <ImageIcon class="h-5 w-5 text-rose-500" />
              </div>
              <div>
                <h2 class="text-lg font-bold text-gray-900 dark:text-white">Media Library</h2>
                <p class="text-xs text-gray-500 dark:text-slate-400">{{ pagination.total }} file</p>
              </div>
            </div>
            <button
              type="button" aria-label="Tutup pemilih media" @click="emit('close')"
              class="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
            >
              <X class="w-5 h-5" />
            </button>
          </div>

          <!-- Search -->
          <div class="px-6 py-3 border-b border-gray-100 dark:border-white/10">
            <div class="relative">
              <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                v-model="searchQuery"
                type="text" aria-label="Cari media"
                placeholder="Cari media..."
                class="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-white/[0.06] border border-gray-200 dark:border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
              >
            </div>
          </div>

          <!-- Grid -->
          <div class="flex-1 overflow-y-auto p-6">
            <div v-if="loading && media.length === 0" class="py-12 text-center">
              <div class="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full mx-auto mb-2" />
              <p class="text-sm text-gray-500 dark:text-slate-400">Memuat media...</p>
            </div>

            <div v-else-if="filteredMedia.length === 0" class="py-12 text-center">
              <div class="w-16 h-16 bg-gray-100 dark:bg-white/[0.06] rounded-full flex items-center justify-center mx-auto mb-4">
                <ImageIcon class="w-8 h-8 text-gray-300 dark:text-slate-500" />
              </div>
              <p class="text-gray-500 dark:text-slate-400">Belum ada media</p>
              <p class="text-xs text-gray-400 dark:text-slate-500 mt-1">Upload melalui halaman Media Library</p>
            </div>

            <div v-else class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              <div
                v-for="item in filteredMedia"
                :key="item.id"
                class="group relative aspect-square rounded-2xl overflow-hidden border-2 transition-all cursor-pointer"
                :class="
                  selectedId === item.id
                    ? 'border-rose-500 ring-2 ring-rose-500/20 shadow-lg'
                    : 'border-transparent hover:border-gray-200 dark:hover:border-white/20 hover:shadow-md'
                "
              >
                <img
                  :src="getImageUrl(item)"
                  :alt="item.alt || item.originalName"
                  class="w-full h-full object-cover"
                  loading="lazy"
                >
                <!-- Overlay -->
                <div
                  class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2.5"
                >
                  <p class="text-white text-xs font-medium truncate">{{ item.originalName }}</p>
                  <p class="text-white/60 text-[10px]">{{ formatSize(item.size) }}</p>
                </div>

                <!-- Selected check -->
                <div
                  v-if="selectedId === item.id"
                  class="absolute top-2 right-2 w-6 h-6 bg-rose-500 rounded-full flex items-center justify-center shadow-lg"
                >
                  <Check class="w-3.5 h-3.5 text-white" />
                </div>

                <button type="button" class="absolute inset-0 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-amber-500"
                  :aria-label="'Pilih '+item.originalName" @click="handleSelect(item)" />
                <button
                  v-if="!accept" type="button" :aria-label="'Hapus '+item.originalName" @click.stop="handleDelete(item.id)"
                  :disabled="deletingId === item.id"
                  class="absolute top-2 left-2 w-7 h-7 bg-black/50 hover:bg-red-500 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
                >
                  <div v-if="deletingId === item.id" class="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full" />
                  <Trash2 v-else class="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            </div>
          </div>

          <!-- Pagination -->
          <div
            v-if="pagination.totalPages > 1"
            class="flex items-center justify-between px-6 py-3 border-t border-gray-100 dark:border-white/10"
          >
            <p class="text-xs text-gray-500 dark:text-slate-400">
              Halaman {{ pagination.page }} / {{ pagination.totalPages }}
            </p>
            <div class="flex gap-2">
              <button
                type="button" aria-label="Halaman sebelumnya" @click="prevPage"
                :disabled="pagination.page <= 1"
                class="p-2 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/[0.06] disabled:opacity-30 transition-colors"
              >
                <ChevronLeft class="w-4 h-4" />
              </button>
              <button
                type="button" aria-label="Halaman berikutnya" @click="nextPage"
                :disabled="pagination.page >= pagination.totalPages"
                class="p-2 rounded-lg border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/[0.06] disabled:opacity-30 transition-colors"
              >
                <ChevronRight class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>

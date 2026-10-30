<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useMedia } from '@/composables/useMedia'
import { getMediaUrl } from '@/lib/mediaUrl'
import type { MediaItem } from '@/services/mediaService'
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  Search,
  Check,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Eye,
  Pencil,
} from 'lucide-vue-next'

const { media, loading, error, pagination, fetchMedia, uploadMedia, deleteMedia, updateMedia } = useMedia()

const searchQuery = ref('')
const uploadInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const deletingId = ref<number | null>(null)
const editingItem = ref<MediaItem | null>(null)
const editAlt = ref('')

const filteredMedia = computed(() => {
  if (!searchQuery.value) return media.value
  const q = searchQuery.value.toLowerCase()
  return media.value.filter(
    m => m.originalName.toLowerCase().includes(q) || (m.alt && m.alt.toLowerCase().includes(q))
  )
})

const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

const getImageUrl = (item: MediaItem) => getMediaUrl(item.path)

const handleUpload = async (e: Event) => {
  const target = e.target as HTMLInputElement
  if (!target.files || target.files.length === 0) return
  uploading.value = true
  try {
    for (const file of Array.from(target.files)) {
      await uploadMedia(file)
    }
    target.value = ''
  } catch (err: any) {
    alert(err.message || 'Upload gagal')
  } finally {
    uploading.value = false
  }
}

const handleDelete = async (id: number) => {
  if (!confirm('Hapus media ini?')) return
  deletingId.value = id
  try {
    await deleteMedia(id)
  } catch (err: any) {
    alert(err.message || 'Gagal menghapus')
  } finally {
    deletingId.value = null
  }
}

const openEdit = (item: MediaItem) => {
  editingItem.value = item
  editAlt.value = item.alt || ''
}

const saveAlt = async () => {
  if (!editingItem.value) return
  try {
    await updateMedia(editingItem.value.id, { alt: editAlt.value })
    editingItem.value = null
  } catch (err: any) {
    alert(err.message || 'Gagal update')
  }
}

const copyUrl = (item: MediaItem) => {
  navigator.clipboard.writeText(getImageUrl(item))
}

const nextPage = () => {
  if (pagination.value.page < pagination.value.totalPages) {
    fetchMedia({ page: pagination.value.page + 1, limit: 24 })
  }
}

const prevPage = () => {
  if (pagination.value.page > 1) {
    fetchMedia({ page: pagination.value.page - 1, limit: 24 })
  }
}

onMounted(() => {
  fetchMedia({ page: 1, limit: 24 })
})
</script>

<template>
  <div class="p-6 max-w-7xl mx-auto pb-20">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ImageIcon class="w-6 h-6 text-rose-600" />
          Media Library
        </h1>
        <p class="text-gray-500 mt-1">Kelola semua gambar dan file media.</p>
      </div>
      <div class="flex items-center gap-3">
        <button
          @click="fetchMedia({ page: 1, limit: 24 })"
          class="p-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl transition-colors"
          title="Refresh"
        >
          <RefreshCw class="w-5 h-5" :class="{ 'animate-spin': loading }" />
        </button>
        <button
          @click="uploadInput?.click()"
          :disabled="uploading"
          class="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div v-if="uploading" class="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
          <Upload v-else class="w-5 h-5" />
          {{ uploading ? 'Uploading...' : 'Upload Baru' }}
        </button>
      </div>
    </div>

    <input
      ref="uploadInput"
      type="file"
      class="hidden"
      accept=".jpg,.jpeg,.png,.webp"
      multiple
      @change="handleUpload"
    >

    <!-- Search -->
    <div class="mb-6">
      <div class="relative max-w-md">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari media..."
          class="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
        >
      </div>
    </div>

    <!-- Error -->
    <div v-if="error" class="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
      {{ error }}
    </div>

    <!-- Loading -->
    <div v-if="loading && media.length === 0" class="py-12 text-center">
      <div class="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full mx-auto mb-2" />
      <p class="text-gray-500">Memuat media...</p>
    </div>

    <!-- Empty -->
    <div v-else-if="media.length === 0" class="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center">
      <div class="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
        <ImageIcon class="w-8 h-8 text-rose-300" />
      </div>
      <h3 class="text-lg font-bold text-gray-900 mb-1">Belum Ada Media</h3>
      <p class="text-gray-500 mb-6">Upload gambar pertama Anda.</p>
      <button
        @click="uploadInput?.click()"
        class="text-rose-600 font-bold hover:underline"
      >
        Upload Sekarang
      </button>
    </div>

    <!-- Grid -->
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      <div
        v-for="item in filteredMedia"
        :key="item.id"
        class="group relative aspect-square bg-gray-100 rounded-2xl overflow-hidden border border-gray-100 hover:border-rose-300 hover:shadow-lg transition-all"
      >
        <img
          :src="getImageUrl(item)"
          :alt="item.alt || item.originalName"
          class="w-full h-full object-cover"
          loading="lazy"
        >
        <!-- Overlay -->
        <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
          <p class="text-white text-xs font-medium truncate">{{ item.originalName }}</p>
          <p class="text-white/60 text-[10px]">{{ formatSize(item.size) }}</p>
          <div class="flex gap-1.5 mt-2">
            <button
              @click="openEdit(item)"
              class="flex-1 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-white text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
            >
              <Pencil class="w-3 h-3" /> Alt
            </button>
            <button
              @click="copyUrl(item)"
              class="flex-1 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-white text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
            >
              <Eye class="w-3 h-3" /> URL
            </button>
            <button
              @click="handleDelete(item.id)"
              :disabled="deletingId === item.id"
              class="py-1 px-2 bg-red-500/80 hover:bg-red-500 rounded-lg text-white transition-colors disabled:opacity-50 flex items-center justify-center"
            >
              <div v-if="deletingId === item.id" class="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full" />
              <Trash2 v-else class="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div
      v-if="pagination.totalPages > 1"
      class="flex items-center justify-between mt-8"
    >
      <p class="text-sm text-gray-500">
        Halaman {{ pagination.page }} dari {{ pagination.totalPages }} ({{ pagination.total }} file)
      </p>
      <div class="flex gap-2">
        <button
          @click="prevPage"
          :disabled="pagination.page <= 1"
          class="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-30 transition-colors text-sm font-medium"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>
        <button
          @click="nextPage"
          :disabled="pagination.page >= pagination.totalPages"
          class="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-30 transition-colors text-sm font-medium"
        >
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- Edit Alt Modal -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="editingItem" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="editingItem = null" />
          <div class="relative bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 class="text-lg font-bold text-gray-900 mb-4">Edit Alt Text</h3>
            <img
              :src="getImageUrl(editingItem)"
              class="w-full h-40 object-cover rounded-xl mb-4"
            >
            <input
              v-model="editAlt"
              type="text"
              placeholder="Alt text (untuk aksesibilitas)"
              class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            >
            <div class="flex gap-3 mt-4">
              <button
                @click="editingItem = null"
                class="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                @click="saveAlt"
                class="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-colors"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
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

import { ref } from 'vue'
import { mediaService } from '@/services/mediaService'
import type { MediaItem, MediaListResponse } from '@/services/mediaService'

export function useMedia() {
  const media = ref<MediaItem[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const pagination = ref({ total: 0, page: 1, limit: 20, totalPages: 0 })

  const fetchMedia = async (params: { page?: number; limit?: number; mimeType?: string } = {}) => {
    loading.value = true
    error.value = null
    try {
      const result = await mediaService.getAll(params)
      media.value = result.media
      pagination.value = result.pagination
    } catch (e: any) {
      error.value = e.message || 'Gagal memuat media'
    } finally {
      loading.value = false
    }
  }

  const uploadMedia = async (file: File, alt?: string) => {
    loading.value = true
    error.value = null
    try {
      const item = await mediaService.upload(file, alt)
      media.value.unshift(item)
      return item
    } catch (e: any) {
      error.value = e.message || 'Gagal upload media'
      throw e
    } finally {
      loading.value = false
    }
  }

  const updateMedia = async (id: number, data: { alt?: string }) => {
    loading.value = true
    error.value = null
    try {
      const item = await mediaService.update(id, data)
      const idx = media.value.findIndex(m => m.id === id)
      if (idx !== -1) media.value[idx] = item
      return item
    } catch (e: any) {
      error.value = e.message || 'Gagal update media'
      throw e
    } finally {
      loading.value = false
    }
  }

  const deleteMedia = async (id: number) => {
    loading.value = true
    error.value = null
    try {
      await mediaService.remove(id)
      media.value = media.value.filter(m => m.id !== id)
    } catch (e: any) {
      error.value = e.message || 'Gagal hapus media'
      throw e
    } finally {
      loading.value = false
    }
  }

  return {
    media,
    loading,
    error,
    pagination,
    fetchMedia,
    uploadMedia,
    updateMedia,
    deleteMedia,
  }
}

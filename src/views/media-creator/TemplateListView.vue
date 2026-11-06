<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useMediaCreator } from '@/composables/useMediaCreator'
import { useToast } from '@/composables/useToast'
import { getMediaUrl } from '@/lib/mediaUrl'
import { logoOverlayStyle } from '@/lib/mediaCreatorPreview'
import type { MediaCreatorTemplate } from '@/types/mediaCreator'
import PageHeader from '@/components/PageHeader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import { Plus, Pencil, Trash2, Power, AlertCircle, Layers } from 'lucide-vue-next'

const {
  templates,
  loading,
  saving,
  error,
  fetchTemplates,
  toggleTemplate,
  removeTemplate,
} = useMediaCreator()
const toast = useToast()

const logoAspects = ref<Record<number, number>>({})
const deleteTarget = ref<MediaCreatorTemplate | null>(null)

onMounted(() => fetchTemplates({ limit: 50 }))

const setAspect = (mediaId: number | null | undefined, event: Event) => {
  if (!mediaId) return
  const img = event.target as HTMLImageElement
  if (img.naturalWidth && img.naturalHeight) {
    logoAspects.value[mediaId] = img.naturalWidth / img.naturalHeight
  }
}

const handleToggle = async (template: MediaCreatorTemplate) => {
  try {
    await toggleTemplate(template)
    toast.success(template.is_active ? 'Template dinonaktifkan' : 'Template diaktifkan')
  } catch (e: any) {
    toast.error(e.message || 'Gagal mengubah status template')
  }
}

const handleDelete = async () => {
  if (!deleteTarget.value) return
  try {
    await removeTemplate(deleteTarget.value.id)
    toast.success('Template dihapus')
    deleteTarget.value = null
  } catch (e: any) {
    toast.error(e.message || 'Gagal menghapus template')
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto">
    <PageHeader
      title="Template Watermark"
      subtitle="Atur ukuran kanvas dan posisi logo untuk hasil generate."
      :breadcrumbs="[
        { name: 'Media Kreator', path: '/media-creator' },
        { name: 'Template Watermark' },
      ]"
    >
      <template #actions>
        <RouterLink to="/media-creator/templates/new" class="btn-primary">
          <Plus class="w-4 h-4" />
          Template Baru
        </RouterLink>
      </template>
    </PageHeader>

    <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div v-for="n in 4" :key="n" class="card h-64 animate-pulse" />
    </div>

    <div v-else-if="error" class="card p-6 flex items-center gap-3 text-rose-600 dark:text-rose-400">
      <AlertCircle class="w-5 h-5 shrink-0" />
      <span class="text-sm">{{ error }}</span>
      <button class="btn-secondary btn-sm ml-auto" @click="fetchTemplates({ limit: 50 })">Coba lagi</button>
    </div>

    <EmptyState
      v-else-if="templates.length === 0"
      icon="generic"
      title="Belum ada template"
      description="Buat template pertama untuk mulai membuat materi promosi."
    >
      <RouterLink to="/media-creator/templates/new" class="btn-primary">Template Baru</RouterLink>
    </EmptyState>

    <div v-else class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        v-for="template in templates"
        :key="template.id"
        class="card flex flex-col"
        :class="{ 'opacity-60': !template.is_active }"
      >
        <div class="h-44 flex items-center justify-center p-3 bg-slate-100/70 dark:bg-surface-800/60">
          <div
            class="relative overflow-hidden bg-slate-200 dark:bg-slate-700"
            :style="{
              aspectRatio: `${template.width} / ${template.height}`,
              maxWidth: `calc(160px * ${template.width} / ${template.height})`,
              width: '100%',
            }"
          >
            <span class="absolute inset-0 flex items-center justify-center text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Preview
            </span>
            <img
              v-if="template.watermark"
              :src="getMediaUrl(template.watermark.path)"
              :alt="template.watermark.originalName"
              class="absolute object-contain"
              :style="logoOverlayStyle(template, logoAspects[template.watermark.id] || 1)"
              @load="setAspect(template.watermark.id, $event)"
            >
          </div>
        </div>

        <div class="p-4 flex flex-col gap-3 flex-1">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h3 class="font-semibold text-slate-900 dark:text-white truncate">{{ template.name }}</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                {{ template.width }} × {{ template.height }} px
              </p>
            </div>
            <span :class="template.is_active ? 'badge-success' : 'badge-neutral'">
              {{ template.is_active ? 'Aktif' : 'Nonaktif' }}
            </span>
          </div>

          <div class="flex items-center gap-2 mt-auto">
            <RouterLink
              :to="`/media-creator/templates/${template.id}/edit`"
              class="btn-secondary btn-sm flex-1"
            >
              <Pencil class="w-3.5 h-3.5" />
              Edit
            </RouterLink>
            <button
              class="btn-ghost btn-sm"
              :aria-label="template.is_active ? 'Nonaktifkan template' : 'Aktifkan template'"
              :disabled="saving"
              @click="handleToggle(template)"
            >
              <Power class="w-3.5 h-3.5" />
            </button>
            <button
              class="btn-ghost btn-sm text-rose-600"
              aria-label="Hapus template"
              @click="deleteTarget = template"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Petunjuk singkat, bukan elemen wajib -->
    <p v-if="templates.length > 0" class="mt-6 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
      <Layers class="w-4 h-4" />
      Template aktif bisa dipilih saat membuat project media.
    </p>

    <ConfirmModal
      :show="!!deleteTarget"
      title="Hapus template?"
      message="Template dihapus permanen. Hasil generate lama tetap tersimpan di Media Library."
      confirm-text="Hapus"
      variant="danger"
      @confirm="handleDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

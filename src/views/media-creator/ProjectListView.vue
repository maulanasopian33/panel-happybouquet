<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useMediaCreator } from '@/composables/useMediaCreator'
import { useToast } from '@/composables/useToast'
import { getMediaUrl } from '@/lib/mediaUrl'
import type { MediaCreatorProject, ProjectStatus } from '@/types/mediaCreator'
import PageHeader from '@/components/PageHeader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import SearchInput from '@/components/common/SearchInput.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import { Plus, FolderOpen, Trash2, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-vue-next'

const {
  projects,
  loading,
  saving,
  error,
  projectPagination,
  fetchProjects,
  removeProject,
} = useMediaCreator()
const toast = useToast()

const q = ref('')
const status = ref('')
const deleteTarget = ref<MediaCreatorProject | null>(null)

const statusMeta: Record<ProjectStatus, { label: string; badge: string }> = {
  draft: { label: 'Draft', badge: 'badge-neutral' },
  done: { label: 'Selesai', badge: 'badge-success' },
  partial: { label: 'Sebagian', badge: 'badge-warning' },
}

const load = (page = 1) =>
  fetchProjects({ page, limit: 12, status: status.value || undefined, q: q.value.trim() || undefined })

onMounted(() => load())

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—'

const handleDelete = async () => {
  if (!deleteTarget.value) return
  try {
    await removeProject(deleteTarget.value.id)
    toast.success('Project dihapus')
    deleteTarget.value = null
    await load(projectPagination.value.page)
  } catch (e: any) {
    toast.error(e.message || 'Gagal menghapus project')
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto">
    <PageHeader
      title="Media Kreator"
      subtitle="Buat materi promosi dari satu foto dengan banyak template watermark."
      :breadcrumbs="[
        { name: 'Media Kreator', path: '/media-creator' },
        { name: 'Project Media' },
      ]"
    >
      <template #actions>
        <RouterLink to="/media-creator/new" class="btn-primary">
          <Plus class="w-4 h-4" />
          Project Baru
        </RouterLink>
      </template>
    </PageHeader>

    <div class="card mb-5">
      <div class="p-4 flex flex-col sm:flex-row gap-3">
        <div class="flex-1 min-w-0">
          <SearchInput v-model="q" placeholder="Cari nama project…" @keyup.enter="load()" />
        </div>
        <select v-model="status" class="select sm:w-48" aria-label="Filter status" @change="load()">
          <option value="">Semua status</option>
          <option value="draft">Draft</option>
          <option value="partial">Sebagian</option>
          <option value="done">Selesai</option>
        </select>
        <button class="btn-secondary" @click="load()">Terapkan</button>
      </div>
    </div>

    <div v-if="loading" class="card p-10 text-center text-slate-500">Memuat project…</div>

    <div v-else-if="error" class="card p-6 flex items-center gap-3 text-rose-600 dark:text-rose-400">
      <AlertCircle class="w-5 h-5 shrink-0" />
      <span class="text-sm">{{ error }}</span>
      <button class="btn-secondary btn-sm ml-auto" @click="load(projectPagination.page)">Coba lagi</button>
    </div>

    <EmptyState
      v-else-if="projects.length === 0"
      icon="folder"
      title="Belum ada project"
      description="Pilih satu foto, lalu hasilkan beberapa ukuran sekaligus untuk media sosial."
    >
      <RouterLink to="/media-creator/new" class="btn-primary">Project Baru</RouterLink>
    </EmptyState>

    <template v-else>
      <div class="card table-container">
        <table class="table">
          <thead>
            <tr>
              <th>Foto</th>
              <th>Nama</th>
              <th>Output</th>
              <th>Status</th>
              <th>Tanggal</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in projects" :key="item.id">
              <td class="w-20">
                <img
                  v-if="item.sourceMedia"
                  :src="getMediaUrl(item.sourceMedia.path)"
                  :alt="item.name"
                  class="w-12 h-12 rounded-lg object-cover bg-slate-100 dark:bg-surface-700"
                >
                <div v-else class="w-12 h-12 rounded-lg bg-slate-100 dark:bg-surface-700" />
              </td>
              <td>
                <RouterLink :to="`/media-creator/${item.id}`" class="font-semibold text-slate-900 dark:text-white hover:text-rose-600">
                  {{ item.name }}
                </RouterLink>
                <p class="text-xs text-slate-500 dark:text-slate-400">{{ item.template_ids.length }} template dipilih</p>
              </td>
              <td class="text-slate-600 dark:text-slate-300">{{ item.outputs?.length || 0 }}</td>
              <td>
                <span :class="statusMeta[item.status]?.badge || 'badge-neutral'">
                  {{ statusMeta[item.status]?.label || item.status }}
                </span>
              </td>
              <td class="text-slate-600 dark:text-slate-300 whitespace-nowrap">{{ formatDate(item.createdAt) }}</td>
              <td>
                <div class="flex items-center justify-end gap-2">
                  <RouterLink :to="`/media-creator/${item.id}`" class="btn-secondary btn-sm">
                    <FolderOpen class="w-3.5 h-3.5" />
                    Buka
                  </RouterLink>
                  <button
                    class="btn-ghost btn-sm text-rose-600"
                    aria-label="Hapus project"
                    :disabled="saving"
                    @click="deleteTarget = item"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="projectPagination.totalPages > 1" class="flex items-center justify-between mt-4">
        <p class="text-xs text-slate-500 dark:text-slate-400">
          Halaman {{ projectPagination.page }} / {{ projectPagination.totalPages }}
          ({{ projectPagination.total }} project)
        </p>
        <div class="flex gap-2">
          <button
            class="btn-secondary btn-sm"
            :disabled="projectPagination.page <= 1"
            @click="load(projectPagination.page - 1)"
          >
            <ChevronLeft class="w-4 h-4" />
            Sebelumnya
          </button>
          <button
            class="btn-secondary btn-sm"
            :disabled="projectPagination.page >= projectPagination.totalPages"
            @click="load(projectPagination.page + 1)"
          >
            Berikutnya
            <ChevronRight class="w-4 h-4" />
          </button>
        </div>
      </div>
    </template>

    <ConfirmModal
      :show="!!deleteTarget"
      title="Hapus project?"
      message="Hapus project ini? Semua file hasil generate ikut terhapus dan tidak bisa dikembalikan."
      confirm-text="Hapus"
      variant="danger"
      @confirm="handleDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

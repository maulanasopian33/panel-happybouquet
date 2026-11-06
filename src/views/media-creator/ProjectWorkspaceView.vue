<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useMediaCreator } from '@/composables/useMediaCreator'
import { useMedia } from '@/composables/useMedia'
import { useToast } from '@/composables/useToast'
import { getMediaUrl } from '@/lib/mediaUrl'
import type { MediaCreatorOutput, MediaCreatorProjectInput } from '@/types/mediaCreator'
import type { MediaItem } from '@/services/mediaService'
import PageHeader from '@/components/PageHeader.vue'
import MediaPicker from '@/components/media/MediaPicker.vue'
import ConfirmModal from '@/components/common/ConfirmModal.vue'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const {
  project,
  templates,
  loading,
  saving,
  generating,
  error,
  generateState,
  fetchProject,
  fetchTemplates,
  createProject,
  updateProject,
  generateAll,
  removeOutput,
  findOutput,
} = useMediaCreator()
const { uploadMedia } = useMedia()

const name = ref('')
const sourceMedia = ref<MediaItem | null>(null)
const selectedIds = ref<number[]>([])
const errors = ref<Record<string, string>>({})
const showMediaPicker = ref(false)
const uploading = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const previewOutput = ref<MediaCreatorOutput | null>(null)
const deleteOutputTarget = ref<MediaCreatorOutput | null>(null)

const projectId = computed(() => (route.params.id ? Number(route.params.id) : null))
const activeTemplates = computed(() => templates.value.filter((t) => t.is_active))
const selectedTemplates = computed(() =>
  selectedIds.value
    .map((id) => templates.value.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => !!t)
)
const doneCount = computed(
  () =>
    selectedIds.value.filter(
      (id) => findOutput(id) || generateState.value[id]?.status === 'done'
    ).length
)
const allGenerated = computed(
  () => selectedIds.value.length > 0 && selectedIds.value.every((id) => findOutput(id))
)

onMounted(async () => {
  await fetchTemplates({ limit: 50 })
  if (!projectId.value) return

  const data = await fetchProject(projectId.value)
  if (!data) return

  name.value = data.name
  sourceMedia.value = data.sourceMedia || null
  selectedIds.value = [...(data.template_ids || [])]
})

const formatSize = (bytes?: number) => {
  if (!bytes) return '—'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const toggleTemplate = (id: number) => {
  const index = selectedIds.value.indexOf(id)
  if (index >= 0) {
    selectedIds.value.splice(index, 1)
    return
  }
  if (selectedIds.value.length >= 8) {
    toast.warning('Maksimal 8 template per project')
    return
  }
  selectedIds.value.push(id)
}

const validate = () => {
  const next: Record<string, string> = {}
  if (!name.value.trim()) next.name = 'Nama project wajib diisi'
  if (!sourceMedia.value) next.source = 'Pilih atau unggah foto sumber'
  if (selectedIds.value.length === 0) next.templates = 'Pilih minimal satu template'
  errors.value = next
  return Object.keys(next).length === 0
}

const buildPayload = (): MediaCreatorProjectInput => ({
  name: name.value.trim(),
  source_media_id: sourceMedia.value!.id,
  template_ids: [...selectedIds.value],
})

const saveProject = async (silent = false) => {
  if (!validate()) return false
  try {
    if (project.value?.id) {
      await updateProject(project.value.id, buildPayload())
    } else {
      const created = await createProject(buildPayload())
      await router.replace(`/media-creator/${created.id}`)
    }
    generateState.value = {}
    if (!silent) toast.success('Project disimpan')
    return true
  } catch (e: any) {
    toast.error(e.message || 'Gagal menyimpan project')
    return false
  }
}

const handleGenerate = async () => {
  if (!(await saveProject(true))) return
  const id = project.value?.id
  if (!id) return

  const pending = selectedIds.value.filter((templateId) => !findOutput(templateId))
  const targets = pending.length > 0 ? pending : [...selectedIds.value]
  const { success, failed } = await generateAll(id, targets)

  if (success > 0 && failed > 0) toast.warning(`${success} berhasil, ${failed} gagal`)
  else if (failed > 0) toast.error(`${failed} output gagal dibuat`)
  else toast.success(`${success} output berhasil dibuat`)
}

const retryTemplate = async (templateId: number) => {
  const id = project.value?.id
  if (!id) return
  const { success } = await generateAll(id, [templateId])
  if (success) toast.success('Output berhasil dibuat')
}

const handleMediaSelect = (media: MediaItem) => {
  sourceMedia.value = media
  showMediaPicker.value = false
  errors.value.source = ''
}

const handleFile = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    sourceMedia.value = await uploadMedia(file)
    errors.value.source = ''
    toast.success('Foto diunggah')
  } catch (e: any) {
    toast.error(e.message || 'Gagal mengunggah foto')
  } finally {
    uploading.value = false
    input.value = ''
  }
}

const handleDeleteOutput = async () => {
  if (!deleteOutputTarget.value || !project.value?.id) return
  try {
    await removeOutput(project.value.id, deleteOutputTarget.value.id)
    toast.success('Hasil dihapus')
    deleteOutputTarget.value = null
  } catch (e: any) {
    toast.error(e.message || 'Gagal menghapus hasil')
  }
}

const stateFor = (templateId: number) => {
  const state = generateState.value[templateId]
  if (state) return state
  return findOutput(templateId) ? { status: 'done' as const, message: undefined } : null
}
</script>

<template>
  <div class="max-w-7xl mx-auto">
    <PageHeader
      :title="project?.id ? 'Workspace Project' : 'Project Baru'"
      subtitle="Satu foto sumber, banyak ukuran siap unggah."
      :breadcrumbs="[
        { name: 'Media Kreator', path: '/media-creator' },
        { name: project?.id ? 'Workspace' : 'Project Baru' },
      ]"
    />

    <div v-if="loading && projectId && !project" class="card p-10 text-center text-slate-500">
      Memuat project…
    </div>

    <div v-else-if="error && projectId && !project" class="card p-6 flex items-center gap-3 text-rose-600 dark:text-rose-400">
      <AlertCircle class="w-5 h-5 shrink-0" />
      <span class="text-sm">{{ error }}</span>
      <RouterLink to="/media-creator" class="btn-secondary btn-sm ml-auto">Kembali</RouterLink>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
      <div class="space-y-6">
        <!-- Sumber -->
        <section class="card">
          <div class="card-header flex items-center justify-between">
            <h3 class="font-semibold text-slate-900 dark:text-white">1. Foto sumber & nama</h3>
            <span class="text-xs text-slate-500 dark:text-slate-400">JPG / PNG</span>
          </div>
          <div class="card-body grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4">
            <button
              type="button"
              class="relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-surface-700 flex items-center justify-center group"
              @click="showMediaPicker = true"
            >
              <img
                v-if="sourceMedia"
                :src="getMediaUrl(sourceMedia.path)"
                :alt="sourceMedia.originalName"
                class="w-full h-full object-cover"
              >
              <span v-else class="flex flex-col items-center gap-2 text-slate-400">
                <ImageIcon class="w-8 h-8" />
                <span class="text-xs font-semibold">Pilih Foto</span>
              </span>
              <span
                v-if="sourceMedia"
                class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-semibold transition-opacity"
              >
                Ganti foto
              </span>
            </button>

            <div class="space-y-4 min-w-0">
              <div>
                <label class="label" for="project-name">Nama project</label>
                <input
                  id="project-name"
                  v-model="name"
                  type="text"
                  class="input"
                  maxlength="120"
                  placeholder="Contoh: Rose Bouquet - Promo November"
                >
                <p v-if="errors.name" class="mt-1.5 text-xs text-rose-600">{{ errors.name }}</p>
                <p v-if="errors.source" class="mt-1.5 text-xs text-rose-600">{{ errors.source }}</p>
              </div>

              <div class="flex flex-wrap gap-2">
                <button type="button" class="btn-secondary btn-sm" @click="showMediaPicker = true">
                  <ImageIcon class="w-3.5 h-3.5" />
                  Pilih Foto
                </button>
                <button
                  type="button"
                  class="btn-secondary btn-sm"
                  :disabled="uploading"
                  @click="fileInput?.click()"
                >
                  <Loader2 v-if="uploading" class="w-3.5 h-3.5 animate-spin" />
                  <Upload v-else class="w-3.5 h-3.5" />
                  {{ uploading ? 'Mengunggah…' : 'Unggah Foto' }}
                </button>
                <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="handleFile">
              </div>
            </div>
          </div>
        </section>

        <!-- Template -->
        <section class="card">
          <div class="card-header flex items-center justify-between">
            <div>
              <h3 class="font-semibold text-slate-900 dark:text-white">2. Pilih template</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                {{ selectedIds.length }}/8 dipilih
              </p>
            </div>
            <RouterLink to="/media-creator/templates" class="btn-ghost btn-sm">
              Kelola template
            </RouterLink>
          </div>
          <div class="card-body">
            <p v-if="errors.templates" class="mb-3 text-xs text-rose-600">{{ errors.templates }}</p>

            <p v-if="activeTemplates.length === 0" class="text-sm text-slate-500 dark:text-slate-400">
              Belum ada template aktif.
              <RouterLink to="/media-creator/templates/new" class="text-rose-600 font-semibold hover:underline">
                Buat template dulu
              </RouterLink>
            </p>

            <div v-else class="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label
                v-for="template in activeTemplates"
                :key="template.id"
                class="relative cursor-pointer rounded-xl border p-3 transition-all"
                :class="selectedIds.includes(template.id)
                  ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/40 dark:bg-rose-500/5'
                  : 'border-slate-200 dark:border-white/10 hover:border-rose-300'"
              >
                <input
                  type="checkbox"
                  class="sr-only"
                  :checked="selectedIds.includes(template.id)"
                  @change="toggleTemplate(template.id)"
                >
                <div class="h-24 flex items-center justify-center mb-2">
                  <div
                    class="bg-slate-200 dark:bg-slate-700 rounded-md flex items-center justify-center text-[9px] uppercase tracking-widest text-slate-400"
                    :style="{
                      aspectRatio: `${template.width} / ${template.height}`,
                      maxWidth: `calc(88px * ${template.width} / ${template.height})`,
                      width: '100%',
                    }"
                  >
                    {{ template.width }}×{{ template.height }}
                  </div>
                </div>
                <p class="text-xs font-semibold text-slate-900 dark:text-white truncate">{{ template.name }}</p>
                <p class="text-[10px] text-slate-500 dark:text-slate-400">
                  {{ template.watermark ? 'Dengan logo' : 'Tanpa logo' }}
                </p>
                <CheckCircle2
                  v-if="selectedIds.includes(template.id)"
                  class="absolute top-2 right-2 w-4 h-4 text-rose-600"
                />
              </label>
            </div>
          </div>
        </section>

        <!-- Hasil -->
        <section class="card">
          <div class="card-header flex items-center justify-between">
            <h3 class="font-semibold text-slate-900 dark:text-white">4. Hasil</h3>
            <span class="text-xs text-slate-500 dark:text-slate-400">
              {{ project?.outputs?.length || 0 }} file PNG
            </span>
          </div>
          <div class="card-body">
            <p v-if="!project?.outputs?.length" class="text-sm text-slate-500 dark:text-slate-400">
              Belum ada hasil. Klik Generate untuk membuat output pertama.
            </p>

            <div v-else class="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div
                v-for="output in project.outputs"
                :key="output.id"
                class="rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden bg-white dark:bg-surface-800"
              >
                <button type="button" class="block w-full h-40 bg-slate-100 dark:bg-surface-700" @click="previewOutput = output">
                  <img
                    :src="getMediaUrl(output.media?.path)"
                    :alt="output.template_name"
                    class="w-full h-full object-contain"
                  >
                </button>
                <div class="p-3 space-y-2">
                  <div>
                    <p class="text-xs font-semibold text-slate-900 dark:text-white truncate">{{ output.template_name }}</p>
                    <p class="text-[10px] text-slate-500 dark:text-slate-400">
                      {{ output.width }} × {{ output.height }} · {{ formatSize(output.file_size) }}
                    </p>
                  </div>
                  <div class="flex items-center gap-2">
                    <a
                      :href="getMediaUrl(output.media?.path)"
                      :download="output.media?.filename"
                      class="btn-secondary btn-sm flex-1"
                    >
                      <Download class="w-3.5 h-3.5" />
                      Unduh
                    </a>
                    <button
                      class="btn-ghost btn-sm text-rose-600"
                      aria-label="Hapus hasil"
                      @click="deleteOutputTarget = output"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Panel generate -->
      <aside class="card lg:sticky lg:top-24">
        <div class="card-header">
          <h3 class="font-semibold text-slate-900 dark:text-white">3. Generate</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            {{ doneCount }}/{{ selectedIds.length }} selesai
          </p>
        </div>
        <div class="card-body space-y-4">
          <div class="h-2 rounded-full bg-slate-200 dark:bg-surface-700 overflow-hidden">
            <div
              class="h-full bg-rose-600 transition-all"
              :style="{ width: `${selectedIds.length ? (doneCount / selectedIds.length) * 100 : 0}%` }"
            />
          </div>

          <div v-if="selectedTemplates.length === 0" class="text-xs text-slate-500 dark:text-slate-400">
            Pilih template untuk melihat status per ukuran.
          </div>

          <ul v-else class="space-y-2">
            <li
              v-for="template in selectedTemplates"
              :key="template.id"
              class="flex items-start gap-2 text-xs"
            >
              <Loader2 v-if="stateFor(template.id)?.status === 'processing'" class="w-4 h-4 mt-0.5 text-rose-600 animate-spin shrink-0" />
              <XCircle v-else-if="stateFor(template.id)?.status === 'error'" class="w-4 h-4 mt-0.5 text-rose-600 shrink-0" />
              <CheckCircle2 v-else-if="stateFor(template.id)?.status === 'done'" class="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
              <span v-else class="w-4 h-4 mt-0.5 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" />

              <div class="min-w-0 flex-1">
                <p class="font-medium text-slate-800 dark:text-slate-200 truncate">{{ template.name }}</p>
                <p v-if="stateFor(template.id)?.status === 'processing'" class="text-slate-500">Memproses…</p>
                <p v-else-if="stateFor(template.id)?.status === 'error'" class="text-rose-600 break-words">
                  {{ stateFor(template.id)?.message }}
                </p>
                <p v-else-if="stateFor(template.id)?.status === 'done'" class="text-emerald-600">
                  Selesai
                </p>
                <p v-else class="text-slate-400">Menunggu</p>
              </div>

              <button
                v-if="stateFor(template.id)?.status === 'error'"
                class="btn-ghost btn-sm shrink-0"
                :disabled="generating"
                @click="retryTemplate(template.id)"
              >
                <RefreshCw class="w-3 h-3" />
                Ulangi
              </button>
            </li>
          </ul>

          <div class="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              class="btn-primary w-full"
              :disabled="saving || generating || selectedIds.length === 0"
              @click="handleGenerate"
            >
              <Loader2 v-if="generating" class="w-4 h-4 animate-spin" />
              <Plus v-else class="w-4 h-4" />
              {{ generating ? 'Memproses…' : allGenerated ? 'Generate Ulang Semua' : 'Generate Semua' }}
            </button>
            <button
              type="button"
              class="btn-secondary w-full"
              :disabled="saving || generating"
              @click="saveProject()"
            >
              <Save class="w-4 h-4" />
              {{ saving ? 'Menyimpan…' : 'Simpan' }}
            </button>
            <RouterLink to="/media-creator" class="btn-ghost w-full">Kembali ke daftar</RouterLink>
          </div>
        </div>
      </aside>
    </div>

    <MediaPicker
      :show="showMediaPicker"
      @select="handleMediaSelect"
      @close="showMediaPicker = false"
    />

    <ConfirmModal
      :show="!!deleteOutputTarget"
      title="Hapus hasil?"
      message="File PNG dan baris Media hasil ini akan dihapus dari Media Library."
      confirm-text="Hapus"
      variant="danger"
      @confirm="handleDeleteOutput"
      @cancel="deleteOutputTarget = null"
    />

    <!-- Preview / unduh -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="previewOutput" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-black/80 backdrop-blur-sm" @click="previewOutput = null" />
          <div class="relative bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            <div class="flex items-center justify-between px-5 py-3 border-b border-white/10">
              <div class="min-w-0">
                <p class="text-sm font-semibold text-white truncate">{{ previewOutput.template_name }}</p>
                <p class="text-xs text-slate-400">
                  {{ previewOutput.width }} × {{ previewOutput.height }} · {{ formatSize(previewOutput.file_size) }}
                </p>
              </div>
              <button
                class="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10"
                aria-label="Tutup preview"
                @click="previewOutput = null"
              >
                <X class="w-5 h-5" />
              </button>
            </div>
            <div class="flex-1 overflow-auto p-4 flex items-center justify-center">
              <img
                :src="getMediaUrl(previewOutput.media?.path)"
                :alt="previewOutput.template_name"
                class="max-h-[70vh] w-auto max-w-full object-contain rounded-lg"
              >
            </div>
            <div class="px-5 py-4 border-t border-white/10 flex justify-end">
              <a
                :href="getMediaUrl(previewOutput.media?.path)"
                :download="previewOutput.media?.filename"
                class="btn-primary"
              >
                <Download class="w-4 h-4" />
                Unduh PNG
              </a>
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

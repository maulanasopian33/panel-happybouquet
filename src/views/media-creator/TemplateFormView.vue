<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useMediaCreator } from '@/composables/useMediaCreator'
import { useToast } from '@/composables/useToast'
import { mediaCreatorService } from '@/services/mediaCreatorService'
import { getMediaUrl } from '@/lib/mediaUrl'
import { logoOverlayStyle, POSITION_OPTIONS } from '@/lib/mediaCreatorPreview'
import type { MediaCreatorTemplateInput, WatermarkPosition } from '@/types/mediaCreator'
import type { MediaItem } from '@/services/mediaService'
import PageHeader from '@/components/PageHeader.vue'
import MediaPicker from '@/components/media/MediaPicker.vue'
import { AlertCircle, Image as ImageIcon, Save, Trash2 } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { saving, error, saveTemplate } = useMediaCreator()

const templateId = route.params.id ? Number(route.params.id) : null
const initializing = ref(!!templateId)
const notFound = ref(false)
const showMediaPicker = ref(false)
const logo = ref<Pick<MediaItem, 'id' | 'path' | 'originalName'> | null>(null)
const logoAspect = ref(1)

const form = ref({
  name: '',
  width: 1080,
  height: 1080,
  watermark_position: 'bottom-right' as WatermarkPosition,
  watermark_x: 50,
  watermark_y: 90,
  watermark_scale: 18,
  watermark_opacity: 80,
  margin: 32,
  is_active: true,
})

const errors = ref<Record<string, string>>({})

const presets = [
  { label: '1:1', width: 1080, height: 1080 },
  { label: '4:5', width: 1080, height: 1350 },
  { label: '3:4', width: 1080, height: 1440 },
  { label: '9:16', width: 1080, height: 1920 },
  { label: '16:9', width: 1920, height: 1080 },
]

const isCustom = computed(() => form.value.watermark_position === 'custom')

const previewStyle = computed(() =>
  logoOverlayStyle({
    ...form.value,
    watermark_x: form.value.watermark_x,
    watermark_y: form.value.watermark_y,
  }, logoAspect.value)
)

onMounted(async () => {
  if (!templateId) return
  try {
    const template = await mediaCreatorService.getTemplate(templateId)
    if (!template) {
      notFound.value = true
      return
    }

    form.value = {
      name: template.name,
      width: template.width,
      height: template.height,
      watermark_position: template.watermark_position,
      watermark_x: template.watermark_x ?? 50,
      watermark_y: template.watermark_y ?? 90,
      watermark_scale: template.watermark_scale,
      watermark_opacity: template.watermark_opacity,
      margin: template.margin,
      is_active: template.is_active,
    }
    logo.value = template.watermark || null
  } catch (_) {
    notFound.value = true
  } finally {
    initializing.value = false
  }
})

const applyPreset = (preset: { width: number; height: number }) => {
  form.value.width = preset.width
  form.value.height = preset.height
  errors.value = {}
}

const selectLogo = (media: MediaItem) => {
  logo.value = { id: media.id, path: media.path, originalName: media.originalName }
  showMediaPicker.value = false
}

const setLogoAspect = (event: Event) => {
  const img = event.target as HTMLImageElement
  if (img.naturalWidth && img.naturalHeight) logoAspect.value = img.naturalWidth / img.naturalHeight
}

const validate = () => {
  const next: Record<string, string> = {}
  if (!form.value.name.trim()) next.name = 'Nama template wajib diisi'
  if (form.value.width < 200 || form.value.width > 2048) next.width = 'Lebar harus 200–2048 px'
  if (form.value.height < 200 || form.value.height > 2048) next.height = 'Tinggi harus 200–2048 px'
  if (isCustom.value && (form.value.watermark_x < 0 || form.value.watermark_x > 100)) {
    next.watermark_x = 'Posisi X harus 0–100%'
  }
  if (isCustom.value && (form.value.watermark_y < 0 || form.value.watermark_y > 100)) {
    next.watermark_y = 'Posisi Y harus 0–100%'
  }
  errors.value = next
  return Object.keys(next).length === 0
}

const handleSave = async () => {
  if (!validate()) return

  const payload: MediaCreatorTemplateInput = {
    name: form.value.name.trim(),
    width: Number(form.value.width),
    height: Number(form.value.height),
    watermark_media_id: logo.value?.id ?? null,
    watermark_position: form.value.watermark_position,
    watermark_x: isCustom.value ? Number(form.value.watermark_x) : null,
    watermark_y: isCustom.value ? Number(form.value.watermark_y) : null,
    watermark_scale: Number(form.value.watermark_scale),
    watermark_opacity: Number(form.value.watermark_opacity),
    margin: Number(form.value.margin),
    is_active: form.value.is_active,
  }

  try {
    await saveTemplate(payload, templateId ?? undefined)
    toast.success('Template disimpan')
    router.push('/media-creator/templates')
  } catch (e: any) {
    toast.error(e.message || 'Gagal menyimpan template')
  }
}
</script>

<template>
  <div class="max-w-6xl mx-auto">
    <PageHeader
      :title="templateId ? 'Edit Template' : 'Template Baru'"
      subtitle="Tentukan kanvas dan tampilan logo watermark."
      :breadcrumbs="[
        { name: 'Media Kreator', path: '/media-creator' },
        { name: 'Template Watermark', path: '/media-creator/templates' },
        { name: templateId ? 'Edit' : 'Baru' },
      ]"
    />

    <div v-if="initializing" class="card p-10 text-center text-slate-500">Memuat template…</div>

    <div v-else-if="notFound" class="card p-10 text-center">
      <p class="text-slate-600 dark:text-slate-300 mb-4">Template tidak ditemukan.</p>
      <RouterLink to="/media-creator/templates" class="btn-secondary">Kembali</RouterLink>
    </div>

    <form v-else class="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start" @submit.prevent="handleSave">
      <div class="space-y-6">
        <div v-if="error" class="card p-4 flex items-center gap-3 text-rose-600 dark:text-rose-400">
          <AlertCircle class="w-5 h-5 shrink-0" />
          <span class="text-sm">{{ error }}</span>
        </div>

        <!-- Identitas -->
        <section class="card">
          <div class="card-header">
            <h3 class="font-semibold text-slate-900 dark:text-white">Identitas</h3>
          </div>
          <div class="card-body">
            <label class="label" for="template-name">Nama template</label>
            <input
              id="template-name"
              v-model="form.name"
              type="text"
              class="input"
              placeholder="Contoh: Feed Instagram 1:1"
              maxlength="100"
            >
            <p v-if="errors.name" class="mt-1.5 text-xs text-rose-600">{{ errors.name }}</p>
          </div>
        </section>

        <!-- Rasio -->
        <section class="card">
          <div class="card-header">
            <h3 class="font-semibold text-slate-900 dark:text-white">Ukuran kanvas</h3>
          </div>
          <div class="card-body space-y-4">
            <div class="flex flex-wrap gap-2">
              <button
                v-for="preset in presets"
                :key="preset.label"
                type="button"
                class="btn-secondary btn-sm"
                :class="{ 'ring-2 ring-rose-500/40 border-rose-400': form.width === preset.width && form.height === preset.height }"
                @click="applyPreset(preset)"
              >
                {{ preset.label }} · {{ preset.width }}×{{ preset.height }}
              </button>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="label" for="template-width">Lebar (px)</label>
                <input id="template-width" v-model.number="form.width" type="number" min="200" max="2048" class="input">
                <p v-if="errors.width" class="mt-1.5 text-xs text-rose-600">{{ errors.width }}</p>
              </div>
              <div>
                <label class="label" for="template-height">Tinggi (px)</label>
                <input id="template-height" v-model.number="form.height" type="number" min="200" max="2048" class="input">
                <p v-if="errors.height" class="mt-1.5 text-xs text-rose-600">{{ errors.height }}</p>
              </div>
            </div>
          </div>
        </section>

        <!-- Logo -->
        <section class="card">
          <div class="card-header flex items-center justify-between">
            <h3 class="font-semibold text-slate-900 dark:text-white">Logo watermark</h3>
            <button v-if="logo" type="button" class="btn-ghost btn-sm text-rose-600" @click="logo = null">
              <Trash2 class="w-3.5 h-3.5" />
              Hapus logo
            </button>
          </div>
          <div class="card-body space-y-4">
            <button
              type="button"
              class="w-full flex items-center gap-4 p-4 rounded-xl border border-dashed border-slate-300 dark:border-white/10 hover:border-rose-400 transition-colors text-left"
              @click="showMediaPicker = true"
            >
              <img
                v-if="logo"
                :src="getMediaUrl(logo.path)"
                :alt="logo.originalName"
                class="h-14 w-14 object-contain rounded-lg bg-slate-100 dark:bg-surface-700 p-1"
                @load="setLogoAspect"
              >
              <span v-else class="h-14 w-14 rounded-lg bg-slate-100 dark:bg-surface-700 flex items-center justify-center">
                <ImageIcon class="w-6 h-6 text-slate-400" />
              </span>
              <span class="min-w-0">
                <span class="block text-sm font-semibold text-slate-900 dark:text-white">
                  {{ logo ? 'Ganti logo' : 'Pilih logo' }}
                </span>
                <span class="block text-xs text-slate-500 dark:text-slate-400 truncate">
                  {{ logo ? logo.originalName : 'Dari Media Library. Tanpa logo, output tetap dibuat.' }}
                </span>
              </span>
            </button>

            <div>
              <span class="label">Posisi</span>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="option in POSITION_OPTIONS"
                  :key="option.value"
                  type="button"
                  class="px-2 py-2 text-xs font-medium rounded-lg border transition-colors"
                  :class="form.watermark_position === option.value
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white dark:bg-surface-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-rose-300'"
                  @click="form.watermark_position = option.value"
                >
                  {{ option.label }}
                </button>
              </div>
            </div>

            <div v-if="isCustom" class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="label" for="watermark-x">Posisi X: {{ form.watermark_x }}%</label>
                <input id="watermark-x" v-model.number="form.watermark_x" type="range" min="0" max="100" class="w-full">
                <p v-if="errors.watermark_x" class="mt-1.5 text-xs text-rose-600">{{ errors.watermark_x }}</p>
              </div>
              <div>
                <label class="label" for="watermark-y">Posisi Y: {{ form.watermark_y }}%</label>
                <input id="watermark-y" v-model.number="form.watermark_y" type="range" min="0" max="100" class="w-full">
                <p v-if="errors.watermark_y" class="mt-1.5 text-xs text-rose-600">{{ errors.watermark_y }}</p>
              </div>
            </div>
          </div>
        </section>

        <!-- Tampilan -->
        <section class="card">
          <div class="card-header">
            <h3 class="font-semibold text-slate-900 dark:text-white">Tampilan watermark</h3>
          </div>
          <div class="card-body grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="label" for="watermark-scale">Skala: {{ form.watermark_scale }}%</label>
              <input id="watermark-scale" v-model.number="form.watermark_scale" type="range" min="5" max="100" class="w-full">
            </div>
            <div>
              <label class="label" for="watermark-opacity">Opacity: {{ form.watermark_opacity }}%</label>
              <input id="watermark-opacity" v-model.number="form.watermark_opacity" type="range" min="0" max="100" class="w-full">
            </div>
            <div>
              <label class="label" for="watermark-margin" :class="{ 'opacity-50': isCustom }">
                Margin: {{ form.margin }} px
              </label>
              <input
                id="watermark-margin"
                v-model.number="form.margin"
                type="range"
                min="0"
                max="500"
                class="w-full"
                :disabled="isCustom"
              >
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-body flex items-center justify-between">
            <div>
              <p class="text-sm font-semibold text-slate-900 dark:text-white">Template aktif</p>
              <p class="text-xs text-slate-500 dark:text-slate-400">Hanya template aktif yang bisa dipilih di project.</p>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="form.is_active"
              aria-label="Template aktif"
              class="relative w-11 h-6 rounded-full transition-colors"
              :class="form.is_active ? 'bg-rose-600' : 'bg-slate-300 dark:bg-slate-600'"
              @click="form.is_active = !form.is_active"
            >
              <span
                class="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform"
                :class="{ 'translate-x-5': form.is_active }"
              />
            </button>
          </div>
        </section>

        <div class="flex gap-3">
          <button type="submit" class="btn-primary" :disabled="saving">
            <Save class="w-4 h-4" />
            {{ saving ? 'Menyimpan…' : 'Simpan' }}
          </button>
          <RouterLink to="/media-creator/templates" class="btn-secondary">Batal</RouterLink>
        </div>
      </div>

      <!-- Preview -->
      <aside class="card lg:sticky lg:top-24">
        <div class="card-header">
          <h3 class="font-semibold text-slate-900 dark:text-white">Preview</h3>
        </div>
        <div class="card-body">
          <div class="flex items-center justify-center bg-slate-100 dark:bg-surface-800 rounded-xl p-3 min-h-72">
            <div
              class="relative overflow-hidden bg-slate-300 dark:bg-slate-700"
              :style="{
                aspectRatio: `${form.width || 1} / ${form.height || 1}`,
                maxWidth: `calc(340px * ${form.width || 1} / ${form.height || 1})`,
                width: '100%',
              }"
            >
              <span class="absolute inset-0 flex items-center justify-center text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Preview
              </span>
              <img
                v-if="logo"
                :src="getMediaUrl(logo.path)"
                :alt="logo.originalName"
                class="absolute object-contain"
                :style="previewStyle"
              >
            </div>
          </div>
          <p class="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
            {{ form.width || 0 }} × {{ form.height || 0 }} px
          </p>
        </div>
      </aside>
    </form>

    <MediaPicker :show="showMediaPicker" @select="selectLogo" @close="showMediaPicker = false" />
  </div>
</template>

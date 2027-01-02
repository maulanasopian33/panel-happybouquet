<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Globe, Wrench, Scissors } from 'lucide-vue-next'
import { apiJson } from '@/lib/apiFetch'

const modes = [
  { id: 'open', label: 'Buka', hint: 'Pelanggan bisa berbelanja.', icon: Globe },
  { id: 'maintenance', label: 'Pemeliharaan', hint: 'Tampilkan informasi perbaikan.', icon: Wrench },
  { id: 'prelaunch', label: 'Prapeluncuran', hint: 'Sambut pengunjung sebelum peresmian.', icon: Scissors },
] as const
type Mode = typeof modes[number]['id']
type Site = { mode: Mode; title: string; message: string; expectedAt: string | null; revision: number }
const saved = ref<Site>()
const draft = ref<Site>({ mode: 'open', revision: 0, title: '', message: '', expectedAt: null })
const busy = ref(false)
const confirming = ref(false)
const error = ref('')
const notice = ref('')
const dirty = computed(() => JSON.stringify(saved.value) !== JSON.stringify(draft.value))
const current = computed(() => modes.find(m => m.id === saved.value?.mode))
const schedule = computed({
  get: () => draft.value.expectedAt ? new Date(Date.parse(draft.value.expectedAt) + 7 * 3600000).toISOString().slice(0,16) : '',
  set: value => { draft.value.expectedAt = value ? new Date(value + ':00+07:00').toISOString() : null },
})

function select(mode: Mode) {
  confirming.value = false
  notice.value = ''
  if (draft.value.mode === mode) return
  if (saved.value?.mode === mode) {
    draft.value = { ...saved.value }
    return
  }
  const launch = mode === 'prelaunch'
  draft.value = {
    mode, revision: draft.value.revision, expectedAt: null,
    title: mode === 'open' ? '' : launch ? 'Toko kami segera hadir' : 'Kami sedang memperbarui toko',
    message: mode === 'open' ? '' : launch ? 'Sampai jumpa saat pembukaan toko kami.' : 'Terima kasih atas kesabaran Anda. Silakan kembali lagi nanti.',
  }
}

async function run(action: 'load' | 'save' | 'grant') {
  if (busy.value) return
  busy.value = true
  error.value = notice.value = ''
  confirming.value = false
  try {
    const grant = action === 'grant'
    const response = await apiJson(grant ? '/site-status/grant' : '/site-status', action === 'load' ? {} : {
      method: grant ? 'POST' : 'PUT',
      body: JSON.stringify(grant ? { revision: saved.value?.revision } : draft.value),
    })
    const result = await response.json()
    if (!response.ok || !result.status) throw new Error(result.message || 'Status situs tidak tersedia.')
    if (grant) {
      // Kirim hanya izin peresmian ke asal storefront dari konfigurasi build.
      const origin = import.meta.env.VITE_STOREFRONT_URL || (import.meta.env.DEV ? 'http://localhost:3000' : 'https://happybouquet.web.id')
      const target = new URL('/api/peresmian', origin)
      if (target.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(target.hostname)) throw new Error('Gunakan HTTPS untuk alamat toko.')
      const form = document.createElement('form')
      form.method = 'post'
      form.action = target.href
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = 'code'
      input.value = result.data.code
      form.append(input)
      document.body.append(form)
      form.submit()
      form.remove()
      return
    }
    saved.value = result.data
    draft.value = { ...result.data }
    if (action === 'save') notice.value = 'Status situs berhasil diperbarui.'
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Gagal menghubungi toko.'
  } finally { busy.value = false }
}
onMounted(() => run('load'))
</script>

<template>
  <section class="site mx-auto max-w-5xl space-y-5 text-slate-900 dark:text-slate-100">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Status situs</h1>
        <p role="status" class="mt-2 text-sm">{{ current ? 'Status saat ini · ' + current.label : 'Memeriksa status situs…' }}</p>
      </div>
      <button type="button" :disabled="busy" @click="run('load')">Muat ulang</button>
    </header>
    <p v-if="error" role="alert" class="rounded-xl bg-red-50 p-4 text-red-900">{{ error }}</p>
    <p v-if="notice" role="status" class="rounded-xl bg-emerald-50 p-4 text-emerald-900">{{ notice }}</p>
    <form v-if="saved" @submit.prevent="confirming = true">
      <fieldset class="space-y-5" :disabled="busy">
        <legend class="mb-3 font-bold">Pilih akses pengunjung</legend>
        <div class="grid gap-3 md:grid-cols-3">
          <label v-for="mode in modes" :key="mode.id" class="box cursor-pointer" :class="{ active: draft.mode === mode.id }">
            <span class="mb-2 flex items-center justify-between gap-2">
              <component :is="mode.icon" aria-hidden="true" />
              <input type="radio" name="mode" :value="mode.id" :checked="draft.mode === mode.id" @change="select(mode.id)" />
            </span>
            <strong>{{ mode.label }}</strong>
            <span class="mt-1 block text-sm">{{ mode.hint }}</span>
          </label>
        </div>
        <div v-if="draft.mode !== 'open'" class="grid gap-4 lg:grid-cols-2">
          <div class="box space-y-4" @input="confirming = false; notice = ''">
            <label class="block">Judul pengumuman<input v-model="draft.title" type="text" maxlength="100" required /></label>
            <label class="block">Pesan kepada pengunjung<textarea v-model="draft.message" rows="4" maxlength="1200" required /></label>
            <label class="block">Perkiraan buka (WIB, opsional)<input v-model="schedule" type="datetime-local" /></label>
            <p class="text-sm">Waktu ini hanya informasi. Toko tetap tertutup sampai admin membukanya.</p>
          </div>
          <aside class="box grid content-center gap-4 text-center">
            <span class="text-xs font-bold uppercase tracking-widest">Pratinjau pengumuman</span>
            <h2 class="text-2xl font-bold">{{ draft.title }}</h2>
            <p class="whitespace-pre-line">{{ draft.message }}</p>
            <p v-if="schedule">{{ schedule.replace('T', ' · ') }} WIB</p>
          </aside>
        </div>
        <div v-if="confirming" class="box space-y-3">
          <p role="alert">{{ draft.mode === 'open' ? 'Buka situs dan aktifkan checkout untuk semua pengunjung?' : 'Tampilkan pengumuman dan hentikan checkout publik sekarang?' }}</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" @click="confirming = false">Batal</button>
            <button type="button" class="primary" @click="run('save')">Ya, terapkan</button>
          </div>
        </div>
        <button v-else class="primary" type="submit" :disabled="!dirty || (draft.mode !== 'open' && (!draft.title.trim() || !draft.message.trim()))">Terapkan perubahan</button>
        <div v-if="saved.mode === 'prelaunch' && !dirty" class="box space-y-3">
          <h2 class="text-lg font-bold">Peresmian khusus admin</h2>
          <p>Layar gunting pita dibuka di situs toko selama 5 menit. Setelah pita dipotong, toko terbuka dan akses peresmian berakhir.</p>
          <button type="button" class="primary" @click="run('grant')"><Scissors aria-hidden="true" /> Buka layar gunting pita</button>
        </div>
      </fieldset>
    </form>
  </section>
</template>

<style scoped>
.site { overflow-wrap: anywhere; }
.box { min-width: 0; padding: 1.25rem; border: 1px solid #d4cbb9; background: white; border-radius: 1rem; }
.dark .box { background: #2b2a26; border-color: #635f57; }
.box.active { outline: 2px solid #b38a1f; outline-offset: -2px; }
input:not([type=radio]),textarea { display: block; width: 100%; min-height: 48px; margin-top: .4rem; background: transparent; border: 1px solid #9b9589; border-radius: .75rem; padding: .75rem; }
input[type=radio] { width: 1.25rem; height: 1.25rem; accent-color: #85600e; }
button { min-height: 48px; padding: .625rem 1rem; border-radius: .75rem; border: 1px solid #9b9589; display: inline-flex; gap: .5rem; align-items: center; justify-content: center; font-weight: 700; }
button.primary { color: #181818; background: #e1c05b; border-color: transparent; }
button:disabled { opacity: .55; cursor: not-allowed; }
:focus-visible { outline: 3px solid #ac8123; outline-offset: 3px; }
</style>

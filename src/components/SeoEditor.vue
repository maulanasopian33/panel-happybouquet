<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { apiJson } from '@/lib/apiFetch'

const props = defineProps<{scope: 'page'|'product'|'category'; target: string|number; fallback?:string; description?: string}>()
const fields = {
  title:'Judul lengkap', description:'Deskripsi', og_title:'Judul kartu berbagi',
  og_description:'Deskripsi kartu', og_image:'Gambar HTTPS', image_alt:'Deskripsi gambar', canonical_path:'Jalur canonical',
}
const path = computed(() => '/admin/seo/' + props.scope + '/' + props.target)
const locked = computed(() => ['tracking','checkout','account','wishlist','maintenance'].includes(String(props.target)))
const entry = ref<Record<string,string>>({})
const message = ref('')
const busy = ref(false)
const ready = ref(false)
async function request(method: 'GET'|'PUT'|'DELETE') {
  if (method === 'DELETE' && !confirm('Hapus penyesuaian SEO dan gunakan bawaan?')) return
  const key = path.value
  busy.value = true
  message.value = ''
  if (method === 'GET') { ready.value = false; entry.value = {} }
  try {
    const response = await apiJson(key, {method, body:method === 'PUT' ? JSON.stringify(entry.value) : undefined})
    const result = await response.json()
    if (!response.ok || !result.status) throw new Error(result.message)
    if (key !== path.value) return
    entry.value = Object.fromEntries([...Object.keys(fields),'index_policy'].map(k => [k,result.data?.[k] || '']))
    ready.value = true
    if (method !== 'GET') message.value = method === 'PUT' ? 'SEO tersimpan' : 'Kembali ke bawaan'
  } catch (err) {
    if (key === path.value) message.value = err instanceof Error ? err.message : 'Koneksi gagal'
  } finally { if (key === path.value) busy.value = false }
}
watch(path, () => request('GET'), {immediate:true})
</script>
<template>
  <details class="bg-white p-4 rounded-xl border my-3 text-sm">
    <summary class="cursor-pointer font-bold py-2">SEO dan pratinjau · {{ fallback || target }}</summary>
    <fieldset :disabled="busy || !ready" class="grid gap-3">
      <p>Kosongkan untuk memakai isi halaman atau data produk, lalu pengaturan global. Kartu berbagi mengikuti judul dan deskripsi halaman.</p>
      <label v-for="(label,key) in fields" :key="key" v-show="key !== 'canonical_path' || !locked">
        {{ label }}
        <textarea v-if="key.includes('description')" v-model="entry[key]" maxlength="1000" />
        <input v-else v-model="entry[key]" :maxlength="key === 'og_image' ? 1000 : 255" />
      </label>
      <p v-if="locked">Halaman ini selalu noindex.</p>
      <label v-else>Indeks
        <select v-model="entry.index_policy"><option value="">Ikuti global</option><option value="index">Index</option><option value="noindex">Noindex</option></select>
      </label>
      <article class="border rounded-lg p-3">
        <strong>Perkiraan hasil pencarian</strong>
        <p class="text-blue-800">{{ entry.title || fallback || 'Judul halaman' }}</p>
        <p>{{ entry.description || description || 'Deskripsi halaman' }}</p>
        <strong>Pratinjau berbagi</strong>
        <img v-if="entry.og_image?.startsWith('https://')" referrerpolicy="no-referrer" :src="entry.og_image" :alt="entry.image_alt" class="max-h-32" />
        <p>{{ entry.og_title || entry.title || fallback }} · {{ entry.og_description || entry.description || description }}</p>
      </article>
      <button type="button" class="rounded-lg p-3 bg-rose-700 text-white" @click="request('PUT')">Simpan SEO khusus</button>
      <button type="button" class="p-2" @click="request('DELETE')">Kembali ke bawaan</button>
    </fieldset>
    <p role="status">{{ busy ? 'Memproses…' : message }}</p>
    <button v-if="!busy && !ready" type="button" @click="request('GET')">Coba lagi</button>
  </details>
</template>
<style scoped>
input,textarea,select {display:block;border:1px solid #94a3b8;border-radius:.6rem;padding:.6rem;width:100%}
</style>

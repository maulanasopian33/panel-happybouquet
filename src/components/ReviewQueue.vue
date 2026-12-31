<script setup lang="ts">
import { ref, watch } from 'vue'
import { apiJson } from '@/lib/apiFetch'
const props = defineProps<{ productId:number|string }>()
const reviews = ref<{ id:number; public_order_id:number; rating:number; comment:string; state:string }[]>([])
const notice = ref('')
const busy = ref(false)
async function load(id = 0, state = '') {
  const target = props.productId
  busy.value = true
  notice.value = ''
  try {
    if (id) {
      const response = await apiJson('/reviews/' + id,{method:'PATCH',body:JSON.stringify({state})})
      if (!response.ok) throw new Error('Moderasi gagal')
    }
    const result = await (await apiJson('/reviews?product_id=' + target)).json()
    if (!result.status) throw new Error(result.message)
    if (target === props.productId) reviews.value = result.data
  } catch (err) { notice.value = err instanceof Error ? err.message : 'Gagal memuat antrean' }
  finally { busy.value = false }
}
watch(()=>props.productId,()=>{reviews.value=[];load()},{immediate:true})
</script>
<template>
  <details class="p-4 bg-white border rounded-xl mb-4">
    <summary class="cursor-pointer font-bold">Ulasan pembeli · {{ reviews.filter(r=>r.state==='pending').length }} menunggu</summary>
    <p role="status">{{ busy ? 'Memuat…' : notice }}</p>
    <p>Periksa dan tolak ulasan yang memuat data pribadi.</p>
    <article v-for="r in reviews" :key="r.id" class="border-t my-3 py-3">
      <strong>Pesanan publik #{{ r.public_order_id }} · {{ r.rating }}/5 · {{ r.state }}</strong>
      <p>{{ r.comment }}</p>
      <button :disabled="busy || r.state==='published'" class="p-3 underline" @click="load(r.id,'published')">Terbitkan</button>
      <button :disabled="busy || r.state==='rejected'" class="p-3 underline" @click="load(r.id,'rejected')">Tolak</button>
    </article>
  </details>
</template>

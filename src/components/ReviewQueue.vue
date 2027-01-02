<script setup lang="ts">
import { ref, watch } from 'vue'
import { apiJson } from '@/lib/apiFetch'
const props = defineProps<{ productId:number|string }>()
const reviews = ref<{ id:number; public_order_id:number; rating:number; comment:string; state:string }[]>([])
const notice = ref('')
const page=ref(1),pending=ref(true)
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
    const result = await (await apiJson('/reviews?product_id=' + target+'&page='+page.value+'&pending='+pending.value)).json()
    if (!result.status) throw new Error(result.message)
    if (target === props.productId) reviews.value = result.data
  } catch (err) { notice.value = err instanceof Error ? err.message : 'Gagal memuat antrean' }
  finally { busy.value = false }
}
watch(()=>props.productId,()=>{reviews.value=[];page.value=1;load()},{immediate:true})
</script>
<template>
  <details class="p-4 border rounded-xl mb-4">
    <summary class="cursor-pointer font-bold">Ulasan pembeli dan moderasi</summary>
    <p role="status">{{ busy ? 'Memuat…' : notice }}</p>
    <label class="check"><input type="checkbox" v-model="pending" :disabled="busy" @change="page=1;load()">Hanya yang menunggu persetujuan</label>
    <p>Periksa dan tolak ulasan yang memuat data pribadi.</p>
    <article v-for="r in reviews" :key="r.id" class="border-t my-3 py-3">
      <strong>Pesanan publik #{{ r.public_order_id }} · {{ r.rating }}/5 · {{ r.state }}</strong>
      <p>{{ r.comment }}</p>
      <button :disabled="busy || r.state==='published'" class="p-3 underline" @click="load(r.id,'published')">Terbitkan</button>
      <button :disabled="busy || r.state==='rejected'" class="p-3 underline" @click="load(r.id,'rejected')">Tolak</button>
    </article>
    <div class="line">
      <button class="action" :disabled="busy||page===1" @click="page--;load()">Sebelumnya</button>Halaman {{ page }}
      <button class="action" :disabled="busy||reviews.length<100" @click="page++;load()">Berikutnya</button>
    </div>
  </details>
</template>

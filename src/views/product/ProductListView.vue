<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useCategory } from '@/composables/useCategory'
import { productRequest, useProduct } from '@/composables/useProduct'
import { getMediaUrl } from '@/lib/mediaUrl'
import { money } from '@/lib/productEditor'
import type { Product } from '@/types/product'
import './products.css'

type Row=Product & {initial_price?:number}
const auth=useAuthStore()
const {categories,fetchCategories}=useCategory()
const {bulkDeleteProducts}=useProduct()
const filters=ref({q:'',category_id:'',type:'',stock:'',status:'',sort:'newest'})
const list=ref<Row[]>([]),page=ref(1),total=ref(0),limit=12
const selected=ref<(string|number)[]>([])
const busy=ref(false),deleting=ref(false),error=ref(''),result=ref('')
const showFilters=ref(window.matchMedia('(min-width: 768px)').matches)
const activeFilters=computed(()=>[filters.value.category_id,filters.value.stock,filters.value.type,filters.value.status].filter(Boolean).length)
const cards=ref(localStorage.getItem('product-layout')!=='rows')
const pages=computed(()=>Math.max(1,Math.ceil(total.value/limit)))
let request:AbortController|undefined
let timer:ReturnType<typeof setTimeout>
function changeView(value:boolean){
  cards.value=value
  localStorage.setItem('product-layout',value?'cards':'rows')
}
async function load(n=1){
  clearTimeout(timer)
  request?.abort()
  request=new AbortController()
  const signal=request.signal
  busy.value=true
  selected.value=[]
  error.value=''
  const params=new URLSearchParams({page:String(n),limit:String(limit)})
  for(const [key,value] of Object.entries(filters.value))if(value)params.set(key,value)
  try{
    const data=await productRequest<{rows:Row[];total:number}>('?'+params,'GET',undefined,signal)
    if(signal.aborted)return
    total.value=data.total
    if(n>pages.value){await load(pages.value);return}
    page.value=n
    list.value=data.rows
  }catch(e){if(!signal.aborted) error.value=e instanceof Error?e.message:'Daftar tidak bisa dimuat'}
  finally{if(!signal.aborted)busy.value=false}
}
watch(filters,()=>{
  clearTimeout(timer)
  request?.abort()
  busy.value=true
  result.value=''
  timer=setTimeout(()=>load(),300)
},{deep:true})
onMounted(()=>{fetchCategories();load()})
onUnmounted(()=>{clearTimeout(timer);request?.abort()})
async function remove(ids:(number|string)[]){
  if(!auth.isAdmin||!confirm('Hapus permanen '+ids.length+' produk terpilih?'))return
  deleting.value=true
  try{
    const failed=await bulkDeleteProducts(ids)
    const names=list.value.filter(p=>failed.includes(p.id)).map(p=>p.name)
    result.value=(ids.length-failed.length)+' produk dihapus.'+(failed.length?' Gagal menghapus '+names.join(', ')+'.':'')
    await load(page.value)
  }finally{deleting.value=false}
}
function cover(p:Row){
  const v=p.variants
  const first=v?.sizes?.find((s:{stock:number})=>!v.individual||s.stock>0)||v?.sizes?.[0]
  return first?.photo_url||p.photo_url||p.gallery_urls?.[0]||''
}
</script>
<template>
  <div class="product-editor stack">
    <header class="line">
      <div class="grow"><p class="caption">Katalog · {{ total }} produk</p><h1>Produk</h1></div>
      <RouterLink v-if="auth.isAdmin" class="action primary" to="/products/create">+ Tambah produk</RouterLink>
    </header>
    <fieldset :disabled="deleting" class="sheet stack">
      <div class="line">
        <label class="grow">Cari produk<input type="search" v-model="filters.q" maxlength="120" placeholder="Nama, SKU atau kategori"></label>
        <button class="action self-end" aria-controls="catalog-filters" :aria-expanded="showFilters" @click="showFilters=!showFilters">
          {{ showFilters?'Tutup filter':'Filter dan urutkan' }}{{ activeFilters?' ('+activeFilters+')':'' }}
        </button>
      </div>
      <div v-show="showFilters" id="catalog-filters" class="line">
        <label class="grow">Kategori<select v-model="filters.category_id"><option value="">Semua kategori</option>
          <option v-for="c in categories" :key="c.id" :value="String(c.id)">{{ c.name }}</option></select></label>
        <label v-if="auth.isAdmin" class="grow">Publikasi<select v-model="filters.status"><option value="">Semua status</option><option value="active">Terbit</option><option value="inactive">Draf</option></select></label>
        <label class="grow">Pemesanan<select v-model="filters.type"><option value="">Semua jenis</option><option value="ready">Siap dipesan</option><option value="preorder">Pre-order</option></select></label>
        <label class="grow">Stok<select v-model="filters.stock"><option value="">Semua stok</option><option value="available">Tersedia</option><option value="empty">Habis</option></select></label>
        <label class="grow">Urutkan<select v-model="filters.sort"><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="asc">Harga terendah</option><option value="desc">Harga tertinggi</option><option value="name">Nama A–Z</option><option value="name_desc">Nama Z–A</option></select></label>
      </div>
      <div class="line">
        <label v-if="auth.isAdmin" class="check grow"><input type="checkbox" :disabled="busy||!list.length" :checked="!!selected.length && selected.length===list.length" :indeterminate="!!selected.length && selected.length<list.length" @change="selected=selected.length===list.length?[]:list.map(p=>p.id)">Pilih satu halaman</label>
        <button v-if="selected.length" :disabled="busy" class="remove" @click="remove(selected)">Hapus {{ selected.length }} terpilih</button>
        <button class="action" :aria-pressed="cards" @click="changeView(true)">Kartu</button>
        <button class="action" :aria-pressed="!cards" @click="changeView(false)">Tabel</button>
      </div>
    </fieldset>
    <p v-if="result" role="status" class="notice">{{ result }}</p>
    <p v-if="busy" role="status">Memuat produk…</p>
    <p v-else-if="error" role="alert">{{ error }} <button class="action" @click="load()">Coba lagi</button></p>
    <p v-else-if="!list.length" class="sheet">Produk tidak ditemukan. Coba ubah kata kunci atau filter.</p>
    <div v-else :class="cards?'catalog-cards':'stack'">
      <article v-for="p in list" :key="p.id" class="sheet" :class="cards?'stack':'table-row-product'">
        <div class="line">
          <label v-if="auth.isAdmin" class="check"><input type="checkbox" v-model="selected" :value="p.id" :aria-label="'Pilih '+p.name" :disabled="deleting"></label>
          <span class="caption">{{ p.is_active?'Terbit':'Draf' }}</span>
        </div>
        <img v-if="cover(p)" :src="getMediaUrl(cover(p))" :alt="p.image_alts?.[cover(p)]||p.name" :class="cards?'picture':'thumb'" loading="lazy">
        <div v-else class="notice">Tanpa foto</div>
        <div class="grow"><p class="hint">{{ p.category?.name||'Tanpa kategori' }}</p><h2>{{ p.name }}</h2><p>{{ p.sku }}</p></div>
        <div class="grow"><strong>{{ money(Number(p.initial_price??p.price)) }}</strong>
          <small v-if="p.initial_price && Number(p.initial_price)!==Number(p.price)">Dasar {{ money(Number(p.price)) }}</small>
          <p>{{ p.stock?p.stock+' tersedia':'Stok habis' }} · {{ p.type==='ready'?'Siap dipesan':'Pre-order' }}</p>
          <small>{{ p.seo?.index_policy==='noindex'?'Tidak diindeks':p.seo?.title||p.seo?.description?'SEO khusus':'SEO otomatis' }}</small>
        </div>
        <RouterLink v-if="auth.isAdmin" class="action" :aria-label="'Edit '+p.name" :to="p.slug==='create'?'/products/create?edit=create':'/products/'+p.slug">Edit produk</RouterLink>
      </article>
    </div>
    <nav v-if="!error && total" aria-label="Halaman produk" class="line">
      <button class="action" :disabled="busy||deleting||page<=1" @click="load(page-1)">Sebelumnya</button>
      <span>{{ page }} / {{ pages }}</span>
      <button class="action" :disabled="busy||deleting||page>=pages" @click="load(page+1)">Berikutnya</button>
    </nav>
  </div>
</template>
<style scoped>
.catalog-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(225px,100%),1fr));gap:16px}
.table-row-product{display:grid;gap:12px;align-items:center;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr))}
.picture{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:12px}
.catalog-cards article{display:flex;flex-direction:column;gap:12px}
.catalog-cards .grow{flex:auto}
</style>

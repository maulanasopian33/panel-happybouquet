<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter, useRoute, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useCategory } from '@/composables/useCategory'
import { useSetting } from '@/composables/useSetting'
import { useOrderChannel } from '@/composables/useOrderChannel'
import { productRequest } from '@/composables/useProduct'
import { useToast } from '@/composables/useToast'
import { mediaService, type MediaItem } from '@/services/mediaService'
import { googleBusinessService } from '@/services/googleBusinessService'
import { getMediaUrl } from '@/lib/mediaUrl'
import { dirty, editForm, initialSize, money, productChanges, slugify, stockTotal } from '@/lib/productEditor'
import type { Product } from '@/types/product'
import ProductOptions from '@/components/product/ProductOptions.vue'
import ProductCosts from '@/components/product/ProductCosts.vue'
import ProductSeo from '@/components/product/ProductSeo.vue'
import MediaPicker from '@/components/media/MediaPicker.vue'
import ReviewQueue from '@/components/ReviewQueue.vue'
import './products.css'

const router=useRouter(), route=useRoute(), toast=useToast(), auth=useAuthStore()
const {categories,fetchCategories,error:categoryError}=useCategory()
const {settings,fetchSettings,error:storeError}=useSetting()
const {channels,fetchChannels}=useOrderChannel()
const form=ref(editForm()), before=ref(editForm()), product=ref<Product>()
const editor=ref<HTMLFormElement>(), notice=ref<HTMLElement>()
const loading=ref(false), saving=ref(false), uploading=ref(false), failed=ref(false), error=ref('')
const picker=ref<'gallery'|'seo'>(), duplicate=ref(false)
const locations=ref<{_v4name:string;title:string}[]>([])
const broken=ref<string[]>([])
const slug=computed(()=>String(route.params.slug || route.query.edit || ''))
const changed=computed(()=>dirty(form.value,before.value))
const category=computed(()=>categories.value.find(c=>Number(c.id)===form.value.category_id)?.name)
const origin=computed(()=>(settings.value.seo_canonical_url || 'https://happybouquet.web.id').replace(/\/$/,''))
const url=computed(()=>origin.value+'/products/'+(form.value.slug || slugify(form.value.name) || 'nama-produk'))
const price=computed(()=>Number(form.value.price)+Number(initialSize(form.value)?.priceModifier || 0))
const cover=computed(()=>initialSize(form.value)?.photo_url || form.value.photos[0])
const costs=computed(()=>form.value.costTemplates.reduce((total,c)=>total+Number(c.amount||0),0))
const saveText=computed(()=>!form.value.is_active?'Simpan draf':product.value?.is_active?'Simpan perubahan':'Terbitkan produk')
const busy=computed(()=>saving.value||uploading.value)
const warnLeave=()=>!busy.value && (!changed.value || confirm('Keluar dan abaikan perubahan yang belum disimpan?'))
onBeforeRouteLeave(warnLeave)
onBeforeRouteUpdate(warnLeave)
function protect(event:BeforeUnloadEvent){
  if(changed.value || busy.value){event.preventDefault();event.returnValue=''}
}
onMounted(async()=>{
  if(!auth.isAdmin) return
  window.addEventListener('beforeunload',protect)
  await Promise.allSettled([fetchCategories(),fetchSettings(),fetchChannels()])
  try {
    if((await googleBusinessService.getStatus()).connected){
      const data=await googleBusinessService.listLocations()
      locations.value=Array.isArray(data)?data:data.locations||[]
    }
  } catch { locations.value=[] }
})
onUnmounted(()=>window.removeEventListener('beforeunload',protect))
let loadId=0
async function load(){
  if(!auth.isAdmin) return
  const id=++loadId
  loading.value=true
  failed.value=false
  error.value=''
  broken.value=[]
  try {
    const result=slug.value ? await productRequest<Product>('/slug/'+encodeURIComponent(slug.value)+'?include_costs=true') : undefined
    if(id!==loadId)return
    product.value=result
    form.value=editForm(result)
    before.value=JSON.parse(JSON.stringify(form.value))
  }catch(e){
    if(id===loadId){failed.value=true;error.value=message(e)}
  }finally {if(id===loadId)loading.value=false}
}
watch(slug,load,{immediate:true})
watch(()=>[form.value.seo.title || form.value.name,product.value?.id],([title,id],_,cleanup)=>{
  duplicate.value=false
  if(!auth.isAdmin || !title)return
  const controller=new AbortController()
  const timeout=setTimeout(async()=>{
    try {
      const result=await productRequest<{duplicate:boolean}>('/seo-check?title='+encodeURIComponent(title)+(id?'&exclude='+id:''),'GET',undefined,controller.signal)
      if(!controller.signal.aborted)duplicate.value=result.duplicate
    }catch{/* Saran judul bersifat opsional. */}
  },450)
  cleanup(()=>{clearTimeout(timeout);controller.abort()})
})
function message(e:unknown){return e instanceof Error ? e.message : 'Terjadi kesalahan. Silakan coba lagi.'}
function choose(item:MediaItem){
  if(picker.value==='seo') form.value.seo.og_image=getMediaUrl(item.path)
  else if(!form.value.photos.includes(item.path)){
    form.value.photos.push(item.path)
    form.value.image_alts[item.path]=item.alt||''
  }
  picker.value=undefined
}
async function upload(event:Event){
  const input=event.target as HTMLInputElement
  uploading.value=true
  try {for(const file of Array.from(input.files||[])) choose(await mediaService.upload(file))}
  catch(e){toast.error(message(e))}
  finally{input.value='';uploading.value=false}
}
function removePhoto(path:string){
  form.value.photos=form.value.photos.filter(p=>p!==path)
  delete form.value.image_alts[path]
  for(const size of form.value.variants.sizes)if(size.photo_url===path)size.photo_url=undefined
}
function move(i:number,to:number){
  const [photo]=form.value.photos.splice(i,1)
  if(photo)form.value.photos.splice(to,0,photo)
}
function needsWhatsApp(id: number) {
  const channel = channels.value.find(c => c.id === id)
  const number = (settings.value.whatsapp_number || '').replace(/\D/g, '').replace(/^0/, '62')
  return channel?.is_active && /^(whatsapp|wa)$/i.test(channel.name.trim()) && !/^[1-9]\d{7,14}$/.test(number)
}
function toggle(id:number){
  const entries=form.value.channelEntries
  const i=entries.findIndex(c=>c.channel_id===id)
  if(i<0) entries.push({channel_id:id,store_url:''})
  else entries.splice(i,1)
}
function jumpTo(section:string){
  const el=editor.value?.querySelector<HTMLElement>('#'+section)
  if(el instanceof HTMLDetailsElement)el.open=true
  el?.focus()
  el?.scrollIntoView({block:'start'})
}
async function report(text:string,field?:HTMLElement|null){
  error.value=text
  if(field){
    for(let el=field.parentElement;el;el=el.parentElement)if(el instanceof HTMLDetailsElement)el.open=true
    field.setAttribute('aria-invalid','true')
    field.setAttribute('aria-describedby','product-error')
  }
  await nextTick()
  const target=field||notice.value
  target?.focus()
  target?.scrollIntoView({block:'center'})
}
async function save(){
  if(busy.value||!editor.value)return
  error.value=''
  editor.value.querySelectorAll('[aria-invalid]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')})
  const invalid=editor.value.querySelector<HTMLInputElement>('input:invalid,select:invalid,textarea:invalid')
  if(invalid){
    const label=invalid.labels?.[0]?.firstChild?.textContent?.trim() || 'kolom ini'
    return report('Periksa '+label+'. '+(invalid.validity.valueMissing?'Kolom ini wajib diisi.':invalid.validationMessage),invalid)
  }
  const current=product.value
  if(current?.is_active && !form.value.is_active && !confirm('Pindahkan ke draf? Produk akan hilang dari katalog.'))return
  saving.value=true
  try {
    const result=await productRequest<Product>(current?'/'+current.id :'',current?'PUT':'POST',productChanges(form.value,before.value,current))
    before.value=JSON.parse(JSON.stringify(form.value))
    if(result.warning)toast.warning(result.warning,10000)
    else toast.success(form.value.is_active?'Produk tersimpan dan terbit':'Draf tersimpan')
    saving.value=false
    const path=result.slug==='create'?'/products/create?edit=create':'/products/'+result.slug
    if(route.fullPath!==path)await router.replace(path)
    else await load()
  }catch(e:any){
    saving.value=false
    const issue=e.issues?.[0],key=issue?.path?.join('.')
    const field=key ? editor.value.elements.namedItem(key) : null
    await report(issue ? e.message+' '+issue.message : message(e),field instanceof HTMLElement?field:null)
  }
}
async function discard(){if(warnLeave())await load()}
async function remove(){
  if(!product.value || !confirm('Hapus permanen “'+product.value.name+'” beserta perubahan yang belum disimpan?'))return
  saving.value=true
  try{
    await productRequest('/'+product.value.id,'DELETE')
    before.value=JSON.parse(JSON.stringify(form.value))
    saving.value=false
    toast.success('Produk dihapus')
    await router.replace('/products')
  }catch(e){toast.error(message(e))}
  finally{saving.value=false}
}
</script>
<template>
  <div class="product-editor stack">
    <div class="line">
      <RouterLink to="/products" class="action">← Daftar produk</RouterLink>
      <h1 class="grow">{{ slug?'Edit produk':'Produk baru' }}</h1>
      <strong v-if="changed && !loading" class="caption">Belum disimpan</strong>
    </div>
    <p v-if="!auth.isAdmin">Hanya admin yang dapat mengelola produk.</p>
    <p v-else-if="loading" role="status">Memuat produk…</p>
    <p v-else-if="failed" role="alert">{{ error }} <button class="action" @click="load">Coba lagi</button></p>
    <template v-else>
      <form ref="editor" class="product-grid" novalidate @submit.prevent="save">
        <fieldset class="stack" :disabled="busy">
          <div class="line">
            <button class="action" type="button" @click="jumpTo('seo-section')">Atur SEO</button>
            <button class="action" type="button" @click="jumpTo('preview-section')">Pratinjau dan simpan</button>
          </div>
          <section class="stack sheet">
            <div><p class="caption">Informasi utama</p><h2>Yang dilihat pembeli</h2>
              <p class="hint">Mulai dari nama dan harga. Lengkapi kategori sebelum terbit.</p>
            </div>
            <label>Nama produk<input v-model.trim="form.name" name="name" minlength="3" maxlength="255" required pattern=".*\S.*" placeholder="Contoh, Buket Mawar Merah"></label>
            <div class="fields">
              <label>Kategori<select v-model="form.category_id" name="category_id" :required="form.is_active">
                <option :value="null">Pilih kategori</option>
                <option v-for="c in categories" :key="c.id" :value="Number(c.id)">{{ c.name }}</option>
              </select></label>
              <label>Harga dasar (Rp)<input v-model.number="form.price" name="price" type="number" min="1" step="0.01" inputmode="decimal" required placeholder="Contoh, 150000"><small v-if="form.price">{{ money(form.price) }}</small></label>
              <label>Stok tersedia<input v-if="!form.variants.individual" v-model.number="form.stock" name="stock" type="number" min="0" step="1" inputmode="numeric" required>
                <output v-else>{{ stockTotal(form) }} dari semua ukuran</output>
                <small>Isi 0 jika habis.</small>
              </label>
              <label>Waktu pemesanan<select v-model="form.type"><option value="ready">Siap dipesan</option><option value="preorder">Pre-order</option></select></label>
              <label v-if="form.type==='preorder'">Persiapan (hari)<input v-model.number="form.preorder_duration" name="preorder_duration" type="number" min="1" step="1" required inputmode="numeric"></label>
              <label>Kode produk (SKU, opsional)<input v-model.trim="form.sku" name="sku" maxlength="80"></label>
            </div>
            <p v-if="categoryError" role="alert">{{ categoryError }} <button type="button" class="action" @click="fetchCategories">Coba lagi</button></p>
            <label>Deskripsi<textarea name="description" v-model="form.description" rows="3" maxlength="15000" placeholder="Ceritakan isi, warna dan momen yang cocok untuk produk ini."/></label>
            <div class="line">
              <h2 class="grow">Foto produk</h2>
              <button class="action" type="button" @click="picker='gallery'">Pilih dari media</button>
              <label class="action file">Unggah foto<input class="sr-only" type="file" multiple accept="image/*" @change="upload"></label>
            </div>
            <p class="hint">Foto pertama menjadi sampul. Gunakan foto vertikal 4:5. Hapus di sini hanya melepas foto dari produk.</p>
            <p v-if="uploading" role="status">Mengunggah foto…</p>
            <article v-for="(path,i) in form.photos" :key="path" class="group-box line">
              <img :src="getMediaUrl(path)" :alt="form.image_alts[path]||'Foto '+(i+1)" class="thumb" @error="broken.push(path)">
              <div class="grow stack">
                <label>{{ i?'Foto '+(i+1):'Foto utama' }} · Deskripsi gambar
                  <input v-model="form.image_alts[path]" placeholder="Contoh, Mawar merah dibalut kertas krem" maxlength="255">
                </label>
                <p v-if="broken.includes(path)" class="notice">Gambar gagal dimuat. Pilih foto lain.</p>
                <div class="line">
                  <button type="button" class="action" v-if="i" @click="move(i,0)">Jadikan utama</button>
                  <button type="button" class="action" v-if="i>1" :aria-label="'Naikkan foto '+(i+1)" @click="move(i,i-1)">Naik</button>
                  <button type="button" class="remove" :aria-label="'Hapus foto '+(i+1)" @click="removePhoto(path)">Hapus foto</button>
                </div>
              </div>
            </article>
          </section>
          <ProductOptions v-model="form" :category="category"/>
          <ProductCosts v-model="form.costTemplates" :price="price" :total="costs"/>
          <details>
            <summary>Kanal penjualan <small>{{ form.channelEntries.length }} dipilih · Tautan toko dan Google Business</small></summary>
            <div class="stack">
              <p class="hint">Pilih kanal untuk produk ini. Hanya kanal aktif yang muncul di toko. Tautan produk diprioritaskan. Jika kosong, toko menggunakan kontak atau tautan platform dari profil toko.</p>
              <label v-for="c in channels" :key="c.id" class="check">
                <input type="checkbox" :checked="form.channelEntries.some(e=>e.channel_id===c.id)" @change="toggle(c.id)">{{ c.name }}{{ c.is_active ? '' : ' (nonaktif)' }}
              </label>
              <p v-if="!channels.length" class="hint">Kanal belum tersedia.</p>
              <label v-for="e in form.channelEntries" :key="e.channel_id">Tautan toko {{ channels.find(c=>c.id===e.channel_id)?.name || e.channel_id }} (opsional)
                <input v-model.trim="e.store_url" :name="'channelEntries.'+form.channelEntries.indexOf(e)+'.store_url'" type="url" pattern="https://.+" placeholder="https://">
                <span v-if="!e.store_url && needsWhatsApp(e.channel_id)" class="hint" role="status">Nomor WhatsApp di Profil toko belum valid. Isi tautan produk atau perbarui nomor agar pembeli bisa langsung menghubungi toko.</span>
              </label>
              <p v-if="product?.gbp_posted">Pernah dikirim ke Google Business.</p>
              <template v-if="locations.length">
                <label class="check"><input type="checkbox" v-model="form.gbp_post" :disabled="!form.is_active">Kirim ke Google Business saat terbit</label>
                <label v-if="form.gbp_post && form.is_active">Lokasi toko<select v-model="form.gbp_location" required>
                  <option value="">Pilih lokasi</option><option v-for="l in locations" :key="l._v4name" :value="l._v4name">{{ l.title }}</option>
                </select></label>
              </template>
              <RouterLink v-else to="/settings/google-business" class="action">Periksa koneksi Google Business</RouterLink>
            </div>
          </details>
          <details id="seo-section" tabindex="-1">
            <summary>Pencarian dan berbagi (SEO) <small>{{ dirty(form.seo,before.seo)||form.slug!==before.slug?'Belum disimpan · ':'' }}{{ Object.values(form.seo).some(Boolean)?'Disesuaikan':'Otomatis' }} · Google, media sosial dan data terstruktur</small></summary>
            <p v-if="storeError" role="alert">Pengaturan toko belum dimuat. Pratinjau memakai nilai awal.</p>
            <ProductSeo :form="form" :product="product" :store="settings" :category="category" :url="url" :origin="origin" :duplicate="duplicate" @choose="picker='seo'"/>
          </details>
        </fieldset>
        <aside id="preview-section" tabindex="-1" class="stack sheet publish">
          <p class="caption">Pratinjau pembeli</p>
          <div class="line">
            <img v-if="cover" :src="getMediaUrl(cover)" :alt="form.image_alts[cover]||form.name" class="thumb">
            <div class="grow">
              <h2>{{ form.name || 'Nama produk' }}</h2>
              <p v-if="initialSize(form)">{{ initialSize(form)?.name }}</p>
              <strong>{{ form.price?money(price):'Harga belum diisi' }}</strong>
              <p class="hint">{{ stockTotal(form)?stockTotal(form)+' tersedia':'Stok habis' }} · {{ form.type==='ready'?'Siap dipesan':'Pre-order '+form.preorder_duration+' hari' }}</p>
            </div>
          </div>
          <p v-if="!cover" class="notice">Tambahkan foto agar pembeli bisa melihat produk dan hasil pencarian lebih lengkap.</p>
          <label class="check"><input type="checkbox" v-model="form.is_active" :disabled="busy">Tampilkan di katalog</label>
          <p class="hint">{{ form.is_active?'Perubahan langsung terlihat setelah disimpan.':'Draf hanya terlihat oleh admin.' }}</p>
          <p v-if="error" ref="notice" id="product-error" tabindex="-1" role="alert">{{ error }}</p>
          <button type="submit" class="action primary" :disabled="busy || (!!product && !changed)">{{ saving?'Menyimpan…':saveText }}</button>
          <button type="button" class="action" v-if="changed" :disabled="busy" @click="discard">Batalkan perubahan</button>
          <a v-if="product?.is_active" class="action" :href="origin+'/products/'+product.slug" target="_blank" rel="noopener">Lihat versi terbit ↗</a>
        </aside>
      </form>
      <ReviewQueue v-if="product" :product-id="product.id"/>
      <details v-if="product"><summary>Hapus produk</summary><button type="button" class="remove" :disabled="busy" @click="remove">Hapus permanen</button></details>
      <MediaPicker :show="!!picker" accept="image/*" @select="choose" @close="picker=undefined"/>
    </template>
  </div>
</template>

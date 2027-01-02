<script setup lang="ts">
import {computed, ref} from 'vue'
import {emptySeo, initialSize, stockTotal, money, type ProductForm} from '@/lib/productEditor'
import type {Product} from '@/types/product'
import type {StoreSettings} from '@/composables/useSetting'
import {productMarkup} from '@/lib/productMarkup'
import {getMediaUrl} from '@/lib/mediaUrl'
import {useToast} from '@/composables/useToast'

const props=defineProps<{form:ProductForm; product?:Product; store:Partial<StoreSettings>; category?:string; url:string; origin:string; duplicate?:boolean}>()
defineEmits<{choose:[]}>()
const f=computed(()=>props.form)
const seo=computed(()=>props.form.seo)
const toast=useToast()
const broken=ref(false)
const brand=computed(()=>props.store.brand_name || 'HappyBouquet')
const title=computed(()=>{
  const name=f.value.name.trim()||'Nama produk'
  const pattern=props.store.seo_title_pattern||'{title} — {brand}'
  return seo.value.title.trim() || (name.toLowerCase().includes(brand.value.toLowerCase())?name:pattern.replace('{title}',name).replace('{brand}',brand.value))
})
const description=computed(()=>seo.value.description.trim()||f.value.description.trim()||f.value.name+' dari HappyBouquet.')
const photoAlt=computed(()=>f.value.image_alts[initialSize(f.value)?.photo_url||f.value.photos[0]||'']||f.value.name||title.value)
const socialImage=computed(()=>seo.value.og_image || getMediaUrl(initialSize(f.value)?.photo_url || f.value.photos[0]) || props.origin+'/default.png')
const status=computed(()=>!f.value.is_active?'Draf · belum tersedia untuk umum':
  props.store.seo_robots_directive?.includes('noindex')?'Indeks dinonaktifkan di pengaturan toko':
  seo.value.index_policy==='noindex'?'Tidak diindeks atas pilihan Anda':'Diizinkan untuk pengindeksan')
const listing=computed(()=>{
  const form=f.value
  const media=(path:string)=>new URL(getMediaUrl(path),location.origin).href
  const first=initialSize(form)
  const photos=[...new Set([first?.photo_url,...form.photos].filter(Boolean) as string[])]
  let policy
  try {policy=JSON.parse(props.store.seo_merchant||'{}')||{}} catch {policy={}}
  return productMarkup({
    origin:props.origin,url:props.url,id:props.product?.id || 'draf',name:form.name,category:props.category,sku:form.sku,
    description:form.description||description.value,brand:brand.value,images:photos.map(media),
    price:Number(form.price)+Number(first?.priceModifier||0),stock:stockTotal(form),preorder:form.type==='preorder',
    reviewCount:props.product?.review_count,rating:Number(props.product?.rating),
    shipping:policy.shipping,returns:policy.returns?{...policy.returns,url:props.origin+'/returns'}:undefined,
    sizes:form.variants.individual?form.variants.sizes.map((s,i)=>({
      id:s.id||'draf-'+i,sku:s.sku||'',stock:Number(s.stock),name:s.name,price:Number(form.price)+Number(s.priceModifier||0),
      image:s.photo_url?media(s.photo_url):undefined,
    })):undefined,
  })
})
function reset(){
  if(confirm('Kembalikan semua isian SEO ke nilai otomatis? Perubahan berlaku saat produk disimpan.')) f.value.seo=emptySeo()
}
async function copy(){
  try {await navigator.clipboard.writeText(props.url);toast.success('Alamat disalin')}
  catch {toast.info('Pilih dan salin alamat di pratinjau.')}
}
</script>
<template>
  <div class="stack">
    <p class="hint">Judul, deskripsi dan foto sudah mengikuti produk. Isi hanya bagian yang ingin dibedakan.</p>
    <div class="preview">
      <p class="caption">Pratinjau pencarian</p>
      <p class="address">{{ url }}</p>
      <p class="result">{{ title }}</p><p>{{ description }}</p>
      <small>Google dapat menampilkan teks berbeda sesuai pencarian.</small>
    </div>
    <label>Judul pencarian <input v-model="seo.title" maxlength="255" :placeholder="title" name="seo.title">
      <small>{{ title.length }} karakter · {{ seo.title ? 'Judul khusus' : 'Otomatis dari nama dan merek' }}</small>
    </label>
    <p v-if="duplicate" role="status" class="notice">Judul ini juga digunakan produk lain. Tambahkan ciri khas agar mudah dibedakan.</p>
    <label>Deskripsi pencarian<textarea v-model="seo.description" maxlength="1000" rows="3" :placeholder="description" name="seo.description"/>
      <small>{{ description.length }} karakter · Sebutkan bahan, ukuran dan momen yang sesuai.</small>
    </label>
    <details>
      <summary>Kartu berbagi di media sosial</summary>
      <div class="stack">
        <div class="preview">
          <img v-if="socialImage.startsWith('https://') || !seo.og_image" :key="socialImage" :src="socialImage" :alt="seo.image_alt||photoAlt" class="social" referrerpolicy="no-referrer" @error="broken=true" @load="broken=false">
          <p v-if="broken" class="notice">Foto berbagi gagal dimuat. Periksa tautannya.</p>
          <strong>{{ seo.og_title || title }}</strong><p>{{ seo.og_description || description }}</p>
        </div>
        <label>Judul kartu<input name="seo.og_title" v-model="seo.og_title" maxlength="255" :placeholder="title"></label>
        <label>Deskripsi kartu<textarea name="seo.og_description" v-model="seo.og_description" maxlength="1000" :placeholder="description"/></label>
        <label>Tautan foto berbagi<input v-model.trim="seo.og_image" type="url" pattern="https://.+" name="seo.og_image" placeholder="Otomatis dari foto produk"></label>
        <button type="button" class="action" @click="$emit('choose')">Pilih foto berbagi</button>
        <label>Deskripsi gambar berbagi<input name="seo.image_alt" v-model="seo.image_alt" maxlength="255" :placeholder="photoAlt"></label>
      </div>
    </details>
    <details>
      <summary>Alamat dan izin pencarian</summary>
      <div class="stack">
        <label>Bagian akhir alamat produk<input v-model.trim="f.slug" name="slug" maxlength="255" pattern="[a-z0-9]+(\-[a-z0-9]+)*" :required="!!product" placeholder="Otomatis dari nama">
          <small>Gunakan huruf kecil dan tanda hubung. Tautan lama akan dialihkan jika alamat berubah.</small>
        </label>
        <p class="address">Alamat utama otomatis (canonical) · {{ url }}</p>
        <button type="button" class="action" @click="copy">Salin alamat</button>
        <label>Tampil di mesin pencari<select v-model="seo.index_policy">
          <option value="">Ikuti pengaturan toko</option><option value="index">Izinkan jika toko mengizinkan</option>
          <option value="noindex">Sembunyikan dari hasil pencarian</option>
        </select></label>
        <small>Produk aktif tetap dapat dibeli lewat tautan. Gunakan draf untuk menutup akses publik.</small>
      </div>
    </details>
    <p class="notice">{{ status }}</p>
    <p v-if="!f.photos.length" class="hint">Hasil produk di Google membutuhkan foto asli. Foto berbagi saja tidak menggantikan foto produk.</p>
    <p v-else-if="!f.image_alts[f.photos[0]!] && !seo.image_alt" class="hint">Lengkapi deskripsi foto utama supaya pembaca layar dapat menjelaskan isi buket.</p>
    <details>
      <summary>Data produk untuk mesin pencari (JSON-LD)</summary>
      <div class="stack">
        <p>Harga awal {{ money(Number(f.price)+Number(initialSize(f)?.priceModifier||0)) }} · Stok {{ stockTotal(f) }} · {{ brand }}</p>
        <small>Data otomatis dari produk dan ulasan terbit. ID draf diganti saat disimpan.</small>
        <pre tabindex="0" aria-label="Pratinjau JSON-LD">{{ JSON.stringify(listing,null,2) }}</pre>
        <div class="line">
          <a class="action" href="https://search.google.com/test/rich-results" target="_blank" rel="noopener">Uji di Google</a>
          <a class="action" href="https://validator.schema.org/" target="_blank" rel="noopener">Periksa skema</a>
        </div>
      </div>
    </details>
    <button class="action" type="button" @click="reset">Kembali ke SEO otomatis</button>
  </div>
</template>
<style scoped>
.preview{border:1px solid #dcd8ce;background:white;color:#3e4147;border-radius:14px;padding:16px;overflow-wrap:anywhere;font-weight:400}
.result{font-size:1.16rem;color:#173c9d;line-height:1.4;margin:4px 0}
.preview small{display:block;margin-top:12px;color:#595958}
.social{max-height:190px;object-fit:contain;width:100%;margin-bottom:12px}
pre{background:#191918;color:#fff;padding:16px;max-width:100%;max-height:360px;overflow:auto;border-radius:12px;font-size:13px}
.address{overflow-wrap:anywhere;font-size:13px}
</style>

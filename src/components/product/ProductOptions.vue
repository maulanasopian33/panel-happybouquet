<script setup lang="ts">
import { computed } from 'vue'
import { money, type ProductForm } from '@/lib/productEditor'
defineProps<{category?:string}>()
const form=defineModel<ProductForm>({required:true})
const variants=computed(()=>form.value.variants)
const specs=computed(()=>form.value.specifications)
const optionId=()=>crypto.randomUUID()
const lists={composition:'Komposisi',dimensions:'Dimensi dan bahan'}
function move(list:unknown[],i:number) {
  list.unshift(...list.splice(i,1))
}
</script>
<template>
  <details>
    <summary>Ukuran, warna dan pelengkap <small>{{ variants.sizes.length }} ukuran · {{ variants.wrappings.length }} warna · {{ variants.addons.length }} tambahan</small></summary>
    <div class="stack">
      <p v-if="!variants.sizes.length && !variants.wrappings.length && !variants.addons.some(a => a.active !== false)" class="hint">
        Produk ini dijual tanpa pilihan tambahan. Tambahkan ukuran, pembungkus, atau pelengkap aktif agar pembeli dapat memilihnya di halaman produk.
      </p>
      <label>Jenis pilihan untuk pembeli
        <select v-model="variants.kind">
          <option value="">Otomatis dari kategori</option><option value="flower">Bunga · ukuran dan tangkai</option>
          <option value="money">Buket uang · jumlah slot</option><option value="package">Camilan atau hampers · pilihan paket</option>
          <option value="other">Lainnya · ukuran buket</option>
        </select>
      </label>
      <details>
        <summary>Contoh pengisian ukuran</summary>
        <div class="stack">
          <p>Harga dasar {{ money(Number(form.price)) }}. Sedang mengikuti harga dasar. Besar menambah Rp25.000. Sesuaikan nominal dan nama sesudah menyalin.</p>
          <button type="button" class="action" v-if="!variants.sizes.length" @click="variants.sizes.push(
            {id:optionId(),name:'Sedang',priceModifier:0,stock:0},{id:optionId(),name:'Besar',priceModifier:25000,stock:0})">Gunakan dua contoh ini</button>
        </div>
      </details>
      <h3>Ukuran atau paket</h3>
      <p class="hint">Tanpa pilihan, pembeli langsung memakai harga dasar. Pilihan pertama yang tersedia menjadi harga awal.</p>
      <label class="check"><input type="checkbox" v-model="variants.individual"> Pisahkan stok dan kode barang per ukuran</label>
      <div v-for="(s,i) in variants.sizes" :key="s.id || i" class="group-box stack">
        <div class="line"><strong>Pilihan {{ i+1 }}</strong>
          <button v-if="i" class="action" type="button" @click="move(variants.sizes,i)">Jadikan pertama</button>
          <button type="button" class="remove" :aria-label="'Hapus ukuran '+(s.name||i+1)" @click="variants.sizes.splice(i,1)">Hapus</button>
        </div>
        <div class="fields">
          <label>Nama pilihan<input v-model="s.name" required maxlength="255" :name="'variants.sizes.'+i+'.name'" placeholder="Misalnya, Sedang"></label>
          <label>Selisih harga (Rp)<input type="number" v-model.number="s.priceModifier" required :min="1-Number(form.price)" :name="'variants.sizes.'+i+'.priceModifier'"></label>
          <label v-if="variants.kind==='flower'||(!variants.kind && /bunga/i.test(category||''))">Jumlah tangkai<input v-model="s.stems" placeholder="12 tangkai"></label>
          <label>Dimensi<input v-model="s.diameter" placeholder="Diameter 30 cm"></label>
          <template v-if="variants.individual">
            <label>Kode barang (SKU)<input v-model.trim="s.sku" required maxlength="80" :name="'variants.sizes.'+i+'.sku'"></label>
            <label>Stok ukuran<input v-model.number="s.stock" required type="number" min="0" :name="'variants.sizes.'+i+'.stock'"></label>
          </template>
          <label v-if="form.photos.length">Foto pilihan<select v-model="s.photo_url"><option :value="undefined">Foto utama</option>
            <option v-for="(url,n) in form.photos" :key="url" :value="url">Foto {{ n+1 }} · {{ form.image_alts[url]||'Produk' }}</option>
          </select></label>
        </div>
        <p class="notice">Harga pembeli {{ money(Number(form.price)+Number(s.priceModifier)) }}</p>
      </div>
      <button class="action" type="button" @click="variants.sizes.push({id:optionId(),name:'',priceModifier:0,stock:0})">+ Tambah ukuran atau paket</button>
      <h3>Warna pembungkus</h3>
      <div v-for="(w,i) in variants.wrappings" :key="w.id || i" class="line">
        <label>Warna<input v-model="w.color" type="color"></label>
        <label class="grow">Nama warna<input v-model="w.name" required :name="'variants.wrappings.'+i+'.name'"></label>
        <button type="button" class="remove" :aria-label="'Hapus warna '+(w.name||i+1)" @click="variants.wrappings.splice(i,1)">Hapus</button>
      </div>
      <button class="action" type="button" @click="variants.wrappings.push({id:optionId(),name:'',color:'#181818'})">+ Tambah warna</button>
      <h3>Pelengkap opsional</h3>
      <div v-for="(a,i) in variants.addons" :key="a.id || i" class="group-box fields">
        <label>Nama pelengkap<input v-model="a.name" required :name="'variants.addons.'+i+'.name'" placeholder="Vas bunga"></label>
        <label>Harga tambahan (Rp)<input type="number" min="0" v-model.number="a.price" required :name="'variants.addons.'+i+'.price'"></label>
        <label class="check"><input type="checkbox" v-model="a.active"> Tersedia</label>
        <button type="button" class="remove" :aria-label="'Hapus pelengkap '+(a.name||i+1)" @click="variants.addons.splice(i,1)">Hapus</button>
      </div>
      <button class="action" type="button" @click="variants.addons.push({id:optionId(),name:'',price:0,active:true})">+ Tambah pelengkap</button>
    </div>
  </details>
  <details>
    <summary>Isi produk dan perawatan <small>Komposisi, dimensi dan petunjuk untuk penerima</small></summary>
    <div class="stack">
      <template v-for="(name,key) in lists" :key="key">
        <h3>{{ name }}</h3>
        <div v-for="(pair,i) in specs[key]" :key="i" class="line group-box">
          <label class="grow">Bagian<input v-model="pair.label" :name="'specifications.'+key+'.'+i+'.label'" maxlength="255" required :placeholder="key==='composition'?'Bahan utama':'Tinggi'"></label>
          <label class="grow">Keterangan<input v-model="pair.value" :name="'specifications.'+key+'.'+i+'.value'" maxlength="255" required></label>
          <button class="remove" type="button" :aria-label="'Hapus '+name+' '+(i+1)" @click="specs[key].splice(i,1)">Hapus</button>
        </div>
        <button class="action" type="button" @click="specs[key].push({label:'',value:''})">+ Tambah {{ name.toLowerCase() }}</button>
      </template>
      <h3>Petunjuk perawatan</h3>
      <div v-for="(step,i) in specs.careInstructions" :key="i" class="group-box stack">
        <label>Langkah {{ i+1 }}<input v-model="step.title" required></label>
        <label>Petunjuk<textarea v-model="step.description" rows="2" maxlength="2000" required/></label>
        <div class="line">
          <button v-if="i" type="button" class="action" @click="move(specs.careInstructions,i)">Jadikan pertama</button>
          <button type="button" class="remove" :aria-label="'Hapus langkah '+(i+1)" @click="specs.careInstructions.splice(i,1)">Hapus</button>
        </div>
      </div>
      <button class="action" type="button" @click="specs.careInstructions.push({step:specs.careInstructions.length+1,title:'',description:''})">+ Tambah langkah</button>
    </div>
  </details>
</template>

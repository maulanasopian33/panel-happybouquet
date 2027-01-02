<script setup lang="ts">
import { onMounted } from 'vue'
import { useInventory } from '@/composables/useInventory'
import { money, type Cost } from '@/lib/productEditor'
const costs=defineModel<Cost[]>({required:true})
defineProps<{total:number;price:number}>()
const {materials,fetchMaterials,error}=useInventory()
onMounted(fetchMaterials)
function calculate(c:Cost) {
  const mat=materials.value.find(m=>Number(m.id)===c.material_id)
  if(!mat){c.quantity=null;return}
  c.quantity ||= 1
  c.name=mat.name+' x'+c.quantity
  c.amount=Number((Number(mat.pricePerUnit)*c.quantity).toFixed(2))
}
function change(c:Cost){
  c.material_id=null
  c.quantity=null
}
</script>
<template>
  <details>
    <summary>Biaya produksi dan keuntungan <small>{{ costs.length }} komponen · Biaya {{ money(total) }} per produk</small></summary>
    <div class="stack">
      <p class="hint">Hanya terlihat oleh admin. Catat biaya untuk satu produk. Gunakan bahan persediaan untuk menghitung biaya dari harga satuan.</p>
      <p role="alert" v-if="error">{{ error }}</p>
      <div v-for="(c,i) in costs" :key="c.id || 'new'+i" class="group-box stack">
        <div class="fields">
          <label>Jenis biaya<select v-model="c.cost_type" @change="change(c)"><option value="material">Bahan</option><option value="labor">Jasa</option><option value="overhead">Biaya lainnya</option></select></label>
          <label v-if="c.cost_type==='material'">Persediaan<select v-model="c.material_id" @change="calculate(c)">
            <option :value="null">Isi manual</option>
            <option v-for="m in materials" :key="m.id" :value="Number(m.id)">{{ m.name }} · {{ money(m.pricePerUnit) }}/{{ m.unit }}</option>
          </select></label>
          <label v-if="c.material_id">Jumlah bahan<input type="number" required min="1" v-model.number="c.quantity" @input="calculate(c)"></label>
          <label v-else>Nama biaya<input required v-model="c.name" maxlength="255"></label>
          <label>Total biaya (Rp)<input required type="number" min="0.01" step="0.01" v-model.number="c.amount" :readonly="!!c.material_id"></label>
        </div>
        <button class="remove" type="button" :aria-label="'Hapus biaya '+(c.name||i+1)" @click="costs.splice(i,1)">Hapus biaya</button>
      </div>
      <button type="button" class="action" @click="costs.push({cost_type:'material',material_id:null,name:'',amount:0})">+ Tambah biaya</button>
      <p class="notice">Estimasi keuntungan pada harga awal {{ money(price-total) }} {{ price>0 ? ' · Margin '+((price-total)/price*100).toFixed(1)+'%' : '' }}</p>
    </div>
  </details>
</template>

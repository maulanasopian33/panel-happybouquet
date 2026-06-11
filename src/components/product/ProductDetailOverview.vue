<script setup lang="ts">
import { computed } from 'vue';
import { Layers, TrendingUp, DollarSign, Calculator, Tag, Info } from 'lucide-vue-next';

const props = defineProps<{
  form: any;
  totalHPP: number;
  profitMargin: number;
  activePromos: any[];
  selectedPromoId: string;
  discountAmount: number;
  netProfit: number;
  netMargin: number;
}>();

const emit = defineEmits<{ (e: 'update:selectedPromoId', v: string): void }>();
</script>

<template>
  <div class="space-y-5">
    <!-- Stats Row -->
    <div class="grid grid-cols-3 gap-3">
      <div class="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div class="flex items-center gap-1.5 mb-1.5 text-slate-400">
          <Layers class="w-3.5 h-3.5" /><span class="text-[10px] font-black uppercase">Total HPP</span>
        </div>
        <p class="text-lg font-bold text-slate-800">Rp {{ totalHPP.toLocaleString('id-ID') }}</p>
      </div>
      <div class="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div class="flex items-center gap-1.5 mb-1.5 text-slate-400">
          <TrendingUp class="w-3.5 h-3.5" /><span class="text-[10px] font-black uppercase">Margin</span>
        </div>
        <p class="text-lg font-bold" :class="profitMargin > 30 ? 'text-emerald-500' : 'text-amber-500'">{{ profitMargin.toFixed(1) }}%</p>
      </div>
      <div class="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div class="flex items-center gap-1.5 mb-1.5 text-slate-400">
          <DollarSign class="w-3.5 h-3.5" /><span class="text-[10px] font-black uppercase">Profit</span>
        </div>
        <p class="text-lg font-bold text-rose-600">Rp {{ (form.sellingPrice - totalHPP).toLocaleString('id-ID') }}</p>
      </div>
    </div>

    <!-- Simulator -->
    <div class="bg-slate-900 rounded-2xl p-5 text-white relative overflow-hidden">
      <div class="absolute top-0 right-0 w-40 h-40 bg-rose-500/10 rounded-bl-full -z-0"></div>
      <div class="relative z-10">
        <h3 class="text-sm font-bold mb-4 flex items-center gap-2"><Calculator class="w-4 h-4 text-rose-400" /> Profit Simulator</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label class="block text-xs font-bold text-slate-400 uppercase mb-2">Simulasi Promo</label>
            <select
              :value="selectedPromoId"
              @change="emit('update:selectedPromoId', ($event.target as HTMLSelectElement).value)"
              class="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm focus:border-rose-500 outline-none text-white"
            >
              <option value="">Tanpa Promo</option>
              <option v-for="promo in activePromos" :key="promo.id" :value="promo.id">
                {{ promo.name }} ({{ promo.type === 'percentage' ? promo.value + '%' : '-Rp ' + (promo.value/1000) + 'k' }})
              </option>
            </select>
          </div>
          <div class="space-y-2 bg-slate-800/50 p-4 rounded-xl border border-slate-700 text-sm">
            <div class="flex justify-between"><span class="text-slate-400">Harga Jual</span><span class="font-bold">Rp {{ form.sellingPrice?.toLocaleString('id-ID') }}</span></div>
            <div v-if="selectedPromoId" class="flex justify-between text-rose-400"><span>Diskon</span><span class="font-bold">- Rp {{ discountAmount.toLocaleString('id-ID') }}</span></div>
            <div class="h-px bg-slate-700"></div>
            <div class="flex justify-between items-center">
              <div>
                <p class="text-[10px] text-slate-400 uppercase font-bold">Net Profit</p>
                <p class="text-xl font-bold text-emerald-400">Rp {{ netProfit.toLocaleString('id-ID') }}</p>
              </div>
              <span class="px-2 py-1 rounded bg-slate-700 text-xs font-bold" :class="netMargin > 30 ? 'text-emerald-400' : 'text-amber-400'">{{ netMargin.toFixed(1) }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

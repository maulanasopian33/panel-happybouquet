<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useOrderChannel } from '@/composables/useOrderChannel';
import type { OrderChannel, ProductChannelEntry } from '@/types/orderChannel';
import { ShoppingBag, Save, Link } from 'lucide-vue-next';

const props = defineProps<{ productId: string | number; currentChannels: OrderChannel[] }>();
const emit = defineEmits<{ (e: 'saved'): void }>();

const { channels, fetchChannels } = useOrderChannel();
const saving = ref(false);
const storeUrls = ref<Record<number, string>>({});

// Track selected channel IDs
const selectedIds = ref<Set<number>>(new Set());

watch(() => props.currentChannels, (val) => {
  selectedIds.value = new Set(val.map(c => c.id));
  val.forEach(c => { storeUrls.value[c.id] = ''; });
}, { immediate: true });

fetchChannels();

const toggle = (id: number) => {
  if (selectedIds.value.has(id)) selectedIds.value.delete(id);
  else selectedIds.value.add(id);
};

const handleSave = async () => {
  saving.value = true;
  try {
    const entries: ProductChannelEntry[] = [...selectedIds.value].map(id => ({
      channel_id: id,
      store_url: storeUrls.value[id] || undefined,
    }));
    if (entries.length === 0) { alert('Pilih minimal 1 platform.'); return; }
    const { setProductChannels } = useOrderChannel();
    await setProductChannels(props.productId, entries);
    emit('saved');
  } catch (err: any) {
    alert(err.message);
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h3 class="font-bold text-gray-900">Platform Pemesanan</h3>
        <p class="text-sm text-gray-500">Pilih saluran order yang tersedia untuk produk ini.</p>
      </div>
      <button @click="handleSave" :disabled="saving" class="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 disabled:opacity-60 transition-colors">
        <span v-if="saving" class="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
        <Save v-else class="w-3.5 h-3.5" />
        {{ saving ? 'Menyimpan...' : 'Simpan' }}
      </button>
    </div>

    <div v-if="channels.length === 0" class="text-center py-10 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
      <ShoppingBag class="w-10 h-10 text-gray-300 mx-auto mb-2" />
      <p class="text-sm text-gray-400">Belum ada platform. Buat platform di menu <strong>Pengaturan > Platform Order</strong>.</p>
    </div>

    <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div
        v-for="ch in channels"
        :key="ch.id"
        class="flex flex-col gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all"
        :class="selectedIds.has(ch.id) ? 'border-rose-400 bg-rose-50' : 'border-gray-200 bg-white hover:border-gray-300'"
        @click="toggle(ch.id)"
      >
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-xl flex-shrink-0">
            {{ ch.icon_url || '📦' }}
          </div>
          <div class="flex-1">
            <p class="font-bold text-gray-900 text-sm">{{ ch.name }}</p>
            <div class="flex items-center gap-1 mt-0.5">
              <div class="w-1.5 h-1.5 rounded-full" :class="ch.is_active ? 'bg-emerald-500' : 'bg-gray-300'"></div>
              <span class="text-xs" :class="ch.is_active ? 'text-emerald-600' : 'text-gray-400'">{{ ch.is_active ? 'Aktif' : 'Nonaktif' }}</span>
            </div>
          </div>
          <div class="w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all"
               :class="selectedIds.has(ch.id) ? 'border-rose-500 bg-rose-500' : 'border-gray-300'">
            <svg v-if="selectedIds.has(ch.id)" class="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>
          </div>
        </div>
        <!-- Store URL input (shown when selected) -->
        <div v-if="selectedIds.has(ch.id)" @click.stop>
          <div class="flex items-center gap-2 bg-white border border-rose-200 rounded-lg px-3 py-2">
            <Link class="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <input
              v-model="storeUrls[ch.id]"
              type="text"
              :placeholder="`Link toko ${ch.name} (opsional)`"
              class="flex-1 text-xs outline-none bg-transparent text-slate-700 placeholder-slate-400"
            >
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Product } from '@/types/product';
import { getMediaUrl } from '@/lib/mediaUrl';
import { Trash2, Eye } from 'lucide-vue-next';

defineProps<{
  product: Product;
  selected?: boolean;
}>();

defineEmits<{
  select: [id: string | number];
  view: [id: string | number];
  delete: [id: string | number];
}>();

const formatPrice = (price: number | undefined) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price || 0);
};
</script>

<template>
  <div
    :class="[
      'card group relative overflow-hidden transition-all duration-200',
      selected ? 'border-primary-500 ring-2 ring-primary-200 dark:ring-primary-900/30' : 'hover:shadow-elevated dark:hover:shadow-elevated-dark'
    ]"
  >
    <!-- Checkbox -->
    <div class="absolute top-2 left-2 z-10">
      <label class="flex items-center cursor-pointer">
        <input
          type="checkbox"
          :checked="selected"
          @change="$emit('select', product.id)"
          class="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500 dark:border-white/[0.12] dark:text-primary-500"
        />
      </label>
    </div>

    <!-- Image -->
    <div class="aspect-square bg-slate-100 dark:bg-surface-800 overflow-hidden">
      <img
        v-if="product.photo_url"
        :src="getMediaUrl(product.photo_url)"
        :alt="product.name"
        class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        loading="lazy"
      />
      <div v-else class="w-full h-full flex items-center justify-center">
        <svg class="w-8 h-8 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    </div>

    <!-- Content -->
    <div class="p-4">
      <div class="flex items-start justify-between gap-2 mb-2">
        <h3 class="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 leading-tight min-w-0">{{ product.name }}</h3>
        <div class="flex items-center gap-1 flex-shrink-0">
          <span
            v-if="product.gbp_posted"
            class="badge badge-info"
            title="Sudah diposting ke Google Maps"
          >
            <svg class="w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z"/>
              <path d="M12 7v5l3 3"/>
            </svg>
          </span>
          <span
            :class="[
              'badge',
              product.is_active ? 'badge-success' : 'badge-neutral'
            ]"
          >
            {{ product.is_active ? 'Aktif' : 'Draft' }}
          </span>
        </div>
      </div>

      <p v-if="product.category" class="text-xs text-slate-500 dark:text-slate-400 mb-2 truncate">
        {{ product.category.name }}
      </p>

      <div class="flex items-center justify-between">
        <span class="text-base font-bold text-primary-600 dark:text-primary-400">
          {{ formatPrice(product.price ?? 0) }}
        </span>
        <span class="badge" :class="product.type === 'preorder' ? 'badge-warning' : 'badge-info'">
          {{ product.type === 'preorder' ? 'Pre-order' : 'Ready Stock' }}
        </span>
      </div>
    </div>

    <!-- Actions -->
    <div class="px-4 pb-4 flex gap-2">
      <button
        @click="$emit('view', product.id)"
        class="btn btn-secondary btn-sm flex-1"
      >
        <Eye class="w-3.5 h-3.5 mr-1.5" />
        Detail
      </button>
      <button
        @click="$emit('delete', product.id)"
        class="btn btn-sm bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800 hover:dark:bg-rose-900/50"
        aria-label="Hapus"
      >
        <Trash2 class="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
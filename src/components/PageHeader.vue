<template>
  <div class="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
    <div>
      <nav class="flex items-center text-sm font-medium mb-2 space-x-2 text-slate-500 dark:text-slate-400">
        <router-link to="/" class="hover:text-rose-500 transition-colors flex items-center" aria-label="Home">
          <Home class="w-4 h-4" />
        </router-link>
        <template v-for="(item, index) in breadcrumbs" :key="index">
          <ChevronRight class="w-4 h-4 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <router-link 
            v-if="item.path" 
            :to="item.path"
            class="hover:text-rose-500 transition-colors"
          >
            {{ item.name }}
          </router-link>
          <span v-else class="text-slate-700 dark:text-slate-300">{{ item.name }}</span>
        </template>
      </nav>
      <h2 class="text-2xl font-bold font-heading tracking-tight text-slate-900 dark:text-white">{{ title }}</h2>
      <p v-if="subtitle" class="text-slate-500 dark:text-slate-400 text-sm mt-1">{{ subtitle }}</p>
    </div>
    
    <div class="flex items-center gap-3">
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Home, ChevronRight } from 'lucide-vue-next'

interface Breadcrumb {
  name: string;
  path?: string;
}

defineProps<{
  title: string;
  subtitle?: string;
  breadcrumbs: Breadcrumb[];
}>()
</script>
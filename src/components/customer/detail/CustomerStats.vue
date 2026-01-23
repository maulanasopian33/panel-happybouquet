<script setup lang="ts">
import { CreditCard, ShoppingBag, Clock, TrendingUp } from 'lucide-vue-next';
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <!-- Stat 1 -->
    <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
       <div class="absolute right-0 top-0 w-24 h-24 bg-rose-50 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-150 duration-500"></div>
       
       <div class="relative z-10">
           <div class="flex items-center justify-between mb-4">
              <div class="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600">
                <CreditCard class="w-5 h-5" />
              </div>
              <span class="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center">
                 <TrendingUp class="w-3 h-3 mr-1" /> +12%
              </span>
           </div>
           <div>
              <h3 class="text-sm font-medium text-gray-500">Total Spent</h3>
              <p class="text-2xl font-bold text-gray-900 mt-1">Rp 2.5jt</p>
           </div>
       </div>
    </div>

    <!-- Stat 2 -->
    <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
       <div class="absolute right-0 top-0 w-24 h-24 bg-blue-50 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-150 duration-500"></div>
       
       <div class="relative z-10">
           <div class="flex items-center justify-between mb-4">
              <div class="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                <ShoppingBag class="w-5 h-5" />
              </div>
           </div>
           <div>
              <h3 class="text-sm font-medium text-gray-500">Total Orders</h3>
              <p class="text-2xl font-bold text-gray-900 mt-1">4 Orders</p>
           </div>
       </div>
    </div>

    <!-- Stat 3 -->
     <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
       <div class="absolute right-0 top-0 w-24 h-24 bg-purple-50 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-150 duration-500"></div>
       
       <div class="relative z-10">
           <div class="flex items-center justify-between mb-4">
              <div class="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                <Clock class="w-5 h-5" />
              </div>
           </div>
           <div>
              <h3 class="text-sm font-medium text-gray-500">Avg. Value</h3>
              <p class="text-2xl font-bold text-gray-900 mt-1">Rp 630rb</p>
           </div>
       </div>
    </div>
  </div>
</template>

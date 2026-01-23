<script setup lang="ts">
import { Calendar, Plus } from 'lucide-vue-next';
</script>

<template>
  <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center min-h-[300px] flex flex-col items-center justify-center">
    <div class="inline-flex items-center justify-center w-16 h-16 bg-gray-50 rounded-2xl mb-4 shadow-inner">
      <Calendar class="w-8 h-8 text-gray-300" />
    </div>
    <h3 class="text-gray-900 font-bold text-lg">No notes added</h3>
    <p class="text-gray-500 text-sm mt-2 max-w-xs mx-auto">There are no notes attached to this customer's profile yet. Add important details here.</p>
    
    <button class="mt-6 inline-flex items-center px-4 py-2 bg-white border border-gray-200 shadow-sm rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-rose-600 transition-all">
       <Plus class="w-4 h-4 mr-2" />
       Add Note
    </button>
  </div>
</template>

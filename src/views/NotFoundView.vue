<script setup lang="ts">
import { useRouter } from 'vue-router';
import { Search } from 'lucide-vue-next';

const router = useRouter();
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex items-center justify-center p-6">
    <div class="max-w-md w-full text-center">
      <div class="w-24 h-24 mx-auto mb-8 rounded-3xl bg-rose-50 border border-rose-100 flex items-center justify-center shadow-sm">
        <Search class="w-12 h-12 text-rose-300" />
      </div>
      <h1 class="text-6xl font-black text-slate-900 tracking-tight">404</h1>
      <h2 class="text-xl font-bold text-slate-700 mt-3">Halaman Tidak Ditemukan</h2>
      <p class="text-sm text-slate-500 mt-2 leading-relaxed">
        Halaman yang Anda cari tidak ada atau telah dipindahkan.
      </p>
      <div class="mt-8 flex gap-3 justify-center">
        <button
          @click="router.push('/')"
          class="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-lg shadow-rose-200 transition-all active:scale-95"
        >
          Kembali ke Dashboard
        </button>
        <button
          @click="router.back()"
          class="px-6 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-all"
        >
          Back
        </button>
      </div>
    </div>
  </div>
</template>
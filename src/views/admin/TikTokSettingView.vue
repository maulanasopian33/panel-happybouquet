<template>
  <div class="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
    <div class="mb-8">
      <h1 class="text-2xl font-bold text-slate-900">Pengaturan TikTok</h1>
      <p class="mt-2 text-sm text-slate-500">
        Kelola integrasi akun TikTok resmi untuk platform. Akun yang dihubungkan di sini akan menjadi tujuan utama setiap kali admin atau customer memposting konten.
      </p>
    </div>

    <AdminTikTokStatus />

    <div class="mt-8 bg-blue-50 border border-blue-100 rounded-xl p-5">
      <h4 class="flex items-center gap-2 text-sm font-semibold text-blue-900 mb-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        Informasi Integrasi
      </h4>
      <ul class="list-disc list-inside text-sm text-blue-800 space-y-1.5 ml-1">
        <li>Hanya akun dengan jenis <strong>Bisnis</strong> atau <strong>Kreator</strong> yang didukung oleh TikTok API.</li>
        <li>Pastikan pengaturan privasi akun TikTok tidak di-set ke mode privat.</li>
        <li>Token akses akan otomatis diperbarui oleh sistem, namun jika sesi kedaluwarsa secara permanen (misal: password diubah), Anda perlu menghubungkan ulang akun di halaman ini.</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import AdminTikTokStatus from '../../components/tiktok/AdminTikTokStatus.vue';
</script>

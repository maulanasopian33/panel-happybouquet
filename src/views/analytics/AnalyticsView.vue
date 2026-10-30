<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { io, Socket } from 'socket.io-client';
import PageHeader from '@/components/PageHeader.vue';
import { Line, Doughnut } from 'vue-chartjs';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement, Filler } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement, Filler);

const activeVisitors = ref(0);
const topProducts = ref<{url: string, views: number}[]>([]);
const trafficHistory = ref<{time: string, count: number}[]>([]);
const deviceStats = ref<{type: string, count: number}[]>([]);
const lastUpdated = ref<string>('-');
let socket: Socket | null = null;
const isConnected = ref(false);

const lineChartData = computed(() => ({
  labels: trafficHistory.value.map(t => t.time),
  datasets: [{
    label: 'Pengunjung Aktif',
    backgroundColor: 'rgba(244, 63, 94, 0.2)',
    borderColor: '#f43f5e',
    data: trafficHistory.value.map(t => t.count),
    fill: true,
    tension: 0.4
  }]
}));

const lineChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true } }
};

const doughnutChartData = computed(() => ({
  labels: deviceStats.value.map(d => d.type),
  datasets: [{
    backgroundColor: ['#f43f5e', '#3b82f6', '#10b981'],
    data: deviceStats.value.map(d => d.count),
  }]
}));

const doughnutChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
};

onMounted(() => {
  const API_URL = import.meta.env.VITE_API_URL || '/api';

  // Backend kini wajib JWT di handshake; ambil dari cookie hb_token jika ada,
  // fallback ke localStorage untuk kompatibilitas pengembangan lokal.
  // shortcut: hanya cookie httpOnly (tidak bisa dibaca JS); backend dual-mode
  // tetap menerima via cookie — token kosong hanya akan ditolak join_admin_analytics.
  const rawCookie = document.cookie.split('; ').find(r => r.startsWith('hb_token='));
  const cookieToken = rawCookie ? rawCookie.split('=')[1] : '';
  const token = cookieToken || localStorage.getItem('token') || '';

  socket = io(API_URL.replace(/\/api$/, ''), {
    reconnectionDelayMax: 10000,
    transports: ['websocket', 'polling'],
    withCredentials: true,
    auth: { token: token ? `Bearer ${token}` : '' }
  });

  socket.on('connect', () => {
    isConnected.value = true;
    socket?.emit('join_admin_analytics');
  });

  socket.on('disconnect', () => {
    isConnected.value = false;
  });

  socket.on('analytics_update', (data: any) => {
    activeVisitors.value = data.activeVisitors;
    topProducts.value = data.topProducts;
    trafficHistory.value = data.trafficHistory || [];
    deviceStats.value = data.deviceStats || [];
    lastUpdated.value = new Date(data.timestamp).toLocaleTimeString('id-ID');
  });
});

onUnmounted(() => {
  if (socket) {
    socket.disconnect();
  }
});
</script>

<template>
  <div>
    <PageHeader 
      title="Realtime Analytics" 
      subtitle="Pantau trafik pengunjung secara langsung (Live)" 
      :breadcrumbs="[]"
    />

    <div class="mt-6 flex items-center gap-4">
      <div class="px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2"
           :class="isConnected ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'">
        <span class="w-2 h-2 rounded-full" :class="isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'"></span>
        {{ isConnected ? 'Live Connection Active' : 'Disconnected - Reconnecting...' }}
      </div>
      <p class="text-sm text-slate-500">Terakhir diperbarui: {{ lastUpdated }}</p>
    </div>

    <div class="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Live Counter -->
      <div class="bg-white/70 backdrop-blur-xl border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center min-h-[200px]">
        <h3 class="text-slate-500 font-medium mb-2">Pengunjung Aktif Saat Ini</h3>
        <div class="flex items-center gap-3">
          <span v-if="activeVisitors > 0" class="relative flex h-5 w-5">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-5 w-5 bg-emerald-500"></span>
          </span>
          <span class="text-6xl font-black text-slate-800 tabular-nums tracking-tight">
            {{ activeVisitors }}
          </span>
        </div>
        <p class="text-sm text-slate-400 mt-4 text-center">Diperbarui setiap 5 detik</p>
      </div>

      <!-- Top Products -->
      <div class="lg:col-span-2 bg-white/70 backdrop-blur-xl border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h3 class="text-slate-800 font-bold text-lg mb-4">Halaman Terpopuler (Realtime)</h3>
        
        <div v-if="topProducts.length === 0" class="text-center py-8 text-slate-500">
          Belum ada data pengunjung saat ini.
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200">
                <th class="pb-3 text-sm font-semibold text-slate-500">URL Path</th>
                <th class="pb-3 text-sm font-semibold text-slate-500 text-right">Live Views</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="(prod, index) in topProducts" :key="index" class="hover:bg-slate-50/50 transition-colors">
                <td class="py-3 text-sm font-medium text-slate-700 truncate max-w-[300px]" :title="prod.url">
                  {{ prod.url }}
                </td>
                <td class="py-3 text-sm font-bold text-slate-800 text-right tabular-nums">
                  {{ prod.views }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Charts Section -->
    <div class="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <!-- Traffic History Chart -->
      <div class="lg:col-span-2 bg-white/70 backdrop-blur-xl border border-slate-200 rounded-2xl p-6 shadow-sm min-h-[300px] flex flex-col">
        <h3 class="text-slate-800 font-bold text-lg mb-4">Tren Trafik 1 Menit Terakhir</h3>
        <div class="flex-1 relative">
          <Line v-if="trafficHistory.length > 0" :data="lineChartData" :options="lineChartOptions" />
          <div v-else class="absolute inset-0 flex items-center justify-center text-slate-400">Menunggu data...</div>
        </div>
      </div>

      <!-- Device Stats Chart -->
      <div class="bg-white/70 backdrop-blur-xl border border-slate-200 rounded-2xl p-6 shadow-sm min-h-[300px] flex flex-col">
        <h3 class="text-slate-800 font-bold text-lg mb-4">Distribusi Perangkat</h3>
        <div class="flex-1 relative">
          <Doughnut v-if="deviceStats.length > 0" :data="doughnutChartData" :options="doughnutChartOptions" />
          <div v-else class="absolute inset-0 flex items-center justify-center text-slate-400">Menunggu data...</div>
        </div>
      </div>

    </div>
  </div>
</template>

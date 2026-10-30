<template>
  <div class="space-y-6 animate-fade-in">
    <PageHeader 
      title="Peta & Estimasi Jarak" 
      subtitle="Peta gratis menggunakan Leaflet + OpenStreetMap. Hitung estimasi jarak & ongkir."
      :breadcrumbs="breadcrumbs"
    />

    <!-- Kontrol -->
    <div class="card">
      <div class="card-body">
        <div class="flex gap-3 flex-wrap">
          <input v-model="destination" class="input flex-1 min-w-[280px]" placeholder="Masukkan alamat tujuan pelanggan..." @keyup.enter="calculateDistance" />
          <select v-model.number="shippingCostPerKm" class="select w-auto min-w-[160px]">
            <option :value="3000">Rp 3.000/km</option>
            <option :value="5000">Rp 5.000/km</option>
            <option :value="7000">Rp 7.000/km</option>
            <option :value="10000">Rp 10.000/km</option>
          </select>
          <button @click="calculateDistance" :disabled="!destination || calculating" class="btn btn-primary whitespace-nowrap">
            {{ calculating ? 'Menghitung...' : 'Hitung Jarak' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Hasil -->
    <div v-if="distanceResult" class="card">
      <div class="card-body">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-1">Jarak</p>
            <p class="text-xl font-bold text-slate-900 dark:text-white">{{ distanceResult.distance }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-1">Durasi Tempuh</p>
            <p class="text-xl font-bold text-slate-900 dark:text-white">{{ distanceResult.duration }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-1">Estimasi Ongkir</p>
            <p class="text-xl font-bold text-emerald-600 dark:text-emerald-400">Rp {{ formatNumber(distanceResult.cost) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Peta -->
    <div class="card overflow-hidden">
      <div class="card-body p-0">
        <div ref="mapContainer" style="height: 450px; width: 100%;"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import PageHeader from '@/components/PageHeader.vue'

const mapContainer = ref<HTMLElement>()
const destination = ref('')
const calculating = ref(false)
const shippingCostPerKm = ref(5000)
const distanceResult = ref<{ distance: string; duration: string; cost: number } | null>(null)

const STORE_LAT = -6.5588
const STORE_LNG = 106.6455
const STORE_NAME = 'Happy Bouquet'

let map: any = null
let marker: any = null
let routeLine: any = null
let destMarker: any = null

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Google Business', path: '/google-business' },
  { name: 'Peta & Jarak', path: '/google-business/map' },
])

const formatNumber = (n: number) => new Intl.NumberFormat('id-ID').format(n)

const initMap = () => {
  // Dynamic import Leaflet
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
  document.head.appendChild(link)

  const script = document.createElement('script')
  script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
  script.onload = () => {
    const L = (window as any).L
    if (!L || !mapContainer.value) return

    map = L.map(mapContainer.value).setView([STORE_LAT, STORE_LNG], 14)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    marker = L.marker([STORE_LAT, STORE_LNG])
      .addTo(map)
      .bindPopup(`<b>${STORE_NAME}</b><br>Lokasi toko`)
      .openPopup()
  }
  document.head.appendChild(script)
}

const calculateDistance = async () => {
  if (!destination.value) return
  calculating.value = true
  distanceResult.value = null

  try {
    // 1. Geocode destination via Nominatim
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destination.value)}&limit=1`,
      { headers: { 'Accept-Language': 'id' } }
    )
    const geoData = await geoRes.json()

    if (!geoData.length) {
      alert('Alamat tujuan tidak ditemukan.')
      return
    }

    const destLat = parseFloat(geoData[0].lat)
    const destLon = parseFloat(geoData[0].lon)

    // 2. Hitung rute via OSRM
    const osrmRes = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${STORE_LNG},${STORE_LAT};${destLon},${destLat}?overview=full&geometries=geojson&steps=true`
    )
    const osrmData = await osrmRes.json()

    if (!osrmData.routes || !osrmData.routes.length) {
      alert('Tidak bisa menghitung rute ke lokasi tersebut.')
      return
    }

    const route = osrmData.routes[0]
    const distanceKm = route.distance / 1000
    const durationMin = Math.round(route.duration / 60)
    const cost = Math.max(10000, Math.round(distanceKm * shippingCostPerKm.value))

    distanceResult.value = {
      distance: `${distanceKm.toFixed(1)} km`,
      duration: durationMin >= 60 ? `${Math.floor(durationMin / 60)}j ${durationMin % 60}m` : `${durationMin} menit`,
      cost,
    }

    // 3. Update peta
    const L = (window as any).L
    if (L && map) {
      if (destMarker) map.removeLayer(destMarker)
      if (routeLine) map.removeLayer(routeLine)

      destMarker = L.marker([destLat, destLon])
        .addTo(map)
        .bindPopup(`<b>Tujuan</b><br>${geoData[0].display_name}`)

      routeLine = L.geoJSON(route.geometry, {
        style: { color: '#3b82f6', weight: 4, opacity: 0.8 },
      }).addTo(map)

      map.fitBounds(routeLine.getBounds(), { padding: [50, 50] })
    }
  } catch (e) {
    console.error(e)
    alert('Terjadi kesalahan saat menghitung jarak.')
  } finally {
    calculating.value = false
  }
}

onMounted(initMap)

onBeforeUnmount(() => {
  if (map) {
    map.remove()
    map = null
  }
})
</script>
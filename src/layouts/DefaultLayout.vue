<template>
  <div class="flex h-screen min-h-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-surface-900 dark:text-slate-200 font-sans selection:bg-primary-500/20">
    <!-- Mobile Sidebar Backdrop -->
    <transition name="fade">
      <button
        v-if="isSidebarOpen"
        type="button"
        class="fixed inset-0 z-20 bg-black/55 backdrop-blur-sm transition-opacity lg:hidden"
        aria-label="Tutup menu navigasi"
        @click="closeSidebar"
      ></button>
    </transition>

    <!-- Sidebar -->
    <aside 
      class="fixed inset-y-0 left-0 z-30 flex w-72 transform flex-col overflow-hidden border-r border-slate-200 bg-white text-slate-700 shadow-xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:border-white/[0.08] dark:bg-surface-900 dark:text-slate-200 lg:relative lg:inset-0 lg:translate-x-0 lg:shadow-none"
      :class="isSidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Logo -->
      <div class="relative z-10 flex h-[72px] items-center justify-between border-b border-slate-200 px-5 dark:border-white/[0.08] lg:px-6">
        <div class="flex min-w-0 items-center gap-3">
             <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/50 bg-[#181818] shadow-soft">
                <LotusMark class="h-7 w-8 text-[#f6e291]" />
             </div>
             <span class="truncate text-lg font-heading font-bold tracking-tight text-[#181818] dark:text-[#faf8f4]">Happy Bouquet</span>
        </div>
        <button
          type="button"
          class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-offset-2 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white lg:hidden"
          aria-label="Tutup menu navigasi"
          @click="closeSidebar"
        >
          <X class="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <!-- Nav Links -->
      <nav class="relative z-10 flex-1 space-y-2 overflow-y-auto px-3 py-5 scrollbar-hide lg:px-4 lg:py-6" aria-label="Navigasi utama">
        <template v-for="item in filteredNavItems" :key="item.name">
          <!-- Normal Link -->
          <router-link 
            v-if="!item.children"
            :to="item.path || '#'"
            class="group relative flex min-h-12 items-center overflow-hidden rounded-xl border px-3.5 py-3 text-sm font-semibold transition-colors duration-200 sm:px-4"
            :class="$route.path.startsWith(item.path!) && (item.path !== '/' || $route.path === '/')
              ? 'border-[#d4af37]/70 bg-[#181818] text-[#faf8f4] shadow-soft dark:border-[#d4af37]/60 dark:bg-[#2b2a26]'
              : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white'"
            @click="closeSidebar"
          >
            <!-- Active Indicator -->
            <div v-if="$route.path.startsWith(item.path!) && (item.path !== '/' || $route.path === '/')" class="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#f6e291]"></div>
            
            <component 
              :is="item.icon" 
              class="mr-3.5 h-5 w-5 shrink-0 transition-colors duration-200"
              :class="$route.path === item.path ? 'text-[#f6e291]' : 'text-slate-500 group-hover:text-[#85600e] dark:group-hover:text-[#f6e291]'"
              aria-hidden="true"
            />
            <span class="tracking-wide">{{ item.name }}</span>
          </router-link>

          <!-- Accordion Menu -->
          <div v-else class="space-y-1">
            <button 
              @click="toggleMenu(item.name)"
              type="button"
              class="group flex min-h-12 w-full items-center justify-between rounded-xl border border-transparent px-3.5 py-3 text-sm font-semibold text-slate-600 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-offset-2 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white sm:px-4"
              :class="{'border-slate-200 bg-slate-100 text-slate-900 dark:border-white/[0.08] dark:bg-surface-800 dark:text-white': openMenus.includes(item.name) || isChildActive(item)}"
              :aria-expanded="openMenus.includes(item.name)"
            >
              <div class="flex items-center">
                <component 
                  :is="item.icon" 
                  class="mr-3.5 h-5 w-5 shrink-0 text-slate-500 transition-colors duration-200 group-hover:text-[#85600e] dark:group-hover:text-[#f6e291]"
                  :class="{'text-[#85600e] dark:text-[#f6e291]': openMenus.includes(item.name) || isChildActive(item)}"
                  aria-hidden="true"
                />
                <span class="tracking-wide">{{ item.name }}</span>
              </div>
              <ChevronDown 
                class="h-4 w-4 transition-transform duration-200"
                :class="openMenus.includes(item.name) ? 'rotate-180' : ''"
                aria-hidden="true"
              />
            </button>
            
            <!-- Children -->
            <transition name="fade">
              <div v-show="openMenus.includes(item.name)" class="pl-12 pr-4 py-1 space-y-1">
                <router-link 
                  v-for="child in item.children" 
                  :key="child.path"
                  :to="child.path!"
                  class="relative flex min-h-11 items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                  :class="isChildActivePath(child.path)
                    ? 'bg-[#fbf5e2] text-[#181818] shadow-sm dark:bg-surface-800 dark:text-[#f6e291]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white'"
                  @click="closeSidebar"
                >
                  <div v-if="isChildActivePath(child.path)" class="absolute inset-y-2 left-0 w-1 rounded-r-full bg-[#d4af37]"></div>
                  {{ child.name }}
                </router-link>
              </div>
            </transition>
          </div>
        </template>
      </nav>

      <!-- User Profile (Bottom) -->
      <div class="relative z-10 border-t border-slate-200 p-3 dark:border-white/[0.08] lg:p-4">
        <button
          type="button"
          class="flex min-h-14 w-full items-center gap-3 rounded-xl border border-[#36342f] bg-[#181818] p-2.5 text-left transition-colors hover:bg-[#2b2a26] focus-visible:outline-offset-2"
          :aria-label="`Keluar dari akun ${user?.name || 'Admin'}`"
          @click="logout"
        >
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d4af37]/50 bg-[#22211e] text-sm font-bold text-[#f6e291]">
            {{ user?.name?.trim()?.charAt(0)?.toUpperCase() || 'H' }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-bold text-[#faf8f4] font-heading">{{ user?.name || 'Admin' }}</span>
            <span class="block text-xs capitalize text-[#d6d3d1]">{{ user?.role || 'Admin' }}</span>
          </span>
          <LogOut class="h-4 w-4 shrink-0 text-[#f6e291]" aria-hidden="true" />
        </button>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden relative">
      <div class="pointer-events-none absolute inset-0 -z-10 bg-[#faf8f4] dark:bg-surface-900"></div>
      
      <!-- Header -->
      <header class="glass sticky top-0 z-10 flex h-16 items-center justify-between border-x-0 border-t-0 bg-[#181818] px-3 text-[#faf8f4] transition-colors duration-200 dark:bg-surface-900 sm:h-[72px] sm:px-5 lg:px-8">
        <div class="flex min-w-0 items-center">
            <button
              type="button"
              @click="toggleSidebar"
              class="mr-2 inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#f6e291] transition-colors hover:bg-white/[0.08] focus-visible:outline-offset-2 lg:hidden"
              :aria-expanded="isSidebarOpen"
              aria-label="Buka menu navigasi"
            >
              <Menu class="h-6 w-6" aria-hidden="true" />
            </button>
            
            <!-- Breadcrumbs or Title -->
            <div class="flex min-w-0 flex-col">
                <p class="hidden text-xs font-bold uppercase tracking-widest text-slate-500 sm:block sm:mb-0.5">HappyBouquet Admin</p>
                <h1 class="truncate text-lg font-bold leading-tight tracking-tight text-[#faf8f4] font-heading sm:text-xl lg:text-[#181818] dark:lg:text-[#faf8f4]">
                    {{ currentRouteName }}
                </h1>
            </div>
        </div>

        <!-- Header Actions -->
        <div class="flex items-center gap-1 sm:gap-2">
             <button 
               @click="toggleDark"
               type="button"
               class="group relative inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#f6e291] transition-colors duration-200 hover:bg-white/[0.08] focus-visible:outline-offset-2 lg:text-slate-600 lg:hover:bg-slate-100 dark:lg:text-slate-300 dark:lg:hover:bg-white/[0.06]"
               :aria-label="isDark ? 'Aktifkan tampilan terang' : 'Aktifkan tampilan gelap'"
             >
               <transition name="mode-switch" mode="out-in">
                 <Moon v-if="!isDark" key="moon" class="h-5 w-5 transition-transform duration-300 group-hover:rotate-12" aria-hidden="true" />
                 <Sun v-else key="sun" class="h-5 w-5 transition-transform duration-300 group-hover:rotate-90" aria-hidden="true" />
               </transition>
             </button>
             <button
               @click="resetUnread"
               type="button"
               class="relative inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl text-[#f6e291] transition-colors duration-200 hover:bg-white/[0.08] focus-visible:outline-offset-2 lg:text-slate-600 lg:hover:bg-slate-100 dark:lg:text-slate-300 dark:lg:hover:bg-white/[0.06]"
               aria-label="Notifikasi"
             >
                <Bell class="h-5 w-5" aria-hidden="true" />
                <transition name="fade">
                  <span v-if="unreadCount > 0" class="absolute right-0 top-0 min-w-[20px] rounded-full border border-white bg-[#9e2a2b] px-1 text-center text-xs font-bold leading-5 text-white shadow-sm">
                    {{ unreadCount > 99 ? '99+' : unreadCount }}
                  </span>
                </transition>
             </button>
             <div class="mx-1 hidden h-8 w-px bg-slate-200 dark:bg-white/10 sm:block"></div>
        </div>
      </header>

      <!-- Page Content -->
      <main class="relative flex-1 overflow-x-hidden overflow-y-auto scroll-smooth p-4 sm:p-6 lg:p-8">
        <div class="mx-auto w-full max-w-[1280px]">
          <router-view v-slot="{ Component }">
              <transition name="fade" mode="out-in">
                  <component :is="Component" />
              </transition>
          </router-view>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '@/composables/auth/useAuth'
import { useDarkMode } from '@/composables/useDarkMode'
import { useNotificationSSE } from '@/composables/useNotificationSSE'
import { 
    LayoutDashboard, 
    Menu, 
    Bell, 
    LogOut,
    Package,
    ShoppingBag,
    Users,
    Tag,
    Landmark,
    ChevronDown,
    FolderTree,
    Settings,
    Image as ImageIcon,
    Radio,
    Activity,
    Moon,
    Sun,
    X,
    MapPin,
    Star,
    Megaphone,
    Camera,
    BarChart3,
    Map,
    PackageSearch,
    Database
  } from 'lucide-vue-next'
import LotusMark from '@/components/brand/LotusMark.vue'

const isSidebarOpen = ref(false)
const router = useRouter()
const route = useRoute()
const { user, logout: authLogout } = useAuth()
const { isDark, toggle: toggleDark } = useDarkMode()
const { connect: connectSSE, disconnect: disconnectSSE, unreadCount, resetUnread } = useNotificationSSE()

interface NavItem {
    name: string;
    path?: string;
    icon?: any;
    adminOnly?: boolean;
    children?: NavItem[];
}

const navItems: NavItem[] = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { 
    name: 'Katalog', 
    icon: FolderTree, 
    children: [
        { name: 'Produk', path: '/products' },
        { name: 'Kategori', path: '/categories' },
        { name: 'Inventory', path: '/inventory', adminOnly: true },
        { name: 'Media Library', path: '/media', adminOnly: true },
        { name: 'Media Kreator', path: '/media-creator', adminOnly: true },
        { name: 'Template Watermark', path: '/media-creator/templates', adminOnly: true },
    ]
  },
  { 
    name: 'Penjualan', 
    icon: ShoppingBag, 
    children: [
        { name: 'Pesanan', path: '/orders' },
        { name: 'Pelanggan', path: '/customers' },
        { name: 'Invoice', path: '/invoice', adminOnly: true },
        { name: 'Reseller', path: '/admin/resellers', adminOnly: true },
        { name: 'Promo & Diskon', path: '/promos', adminOnly: true },
    ]
  },
  { 
    name: 'Keuangan', 
    icon: Landmark, 
    adminOnly: true,
    children: [
        { name: 'Ringkasan', path: '/financial' },
        { name: 'Buku Besar', path: '/financial/ledger' },
        { name: 'Persiapan SPT', path: '/financial/tax-preparation' },
    ]
  },
  { 
    name: 'Analitik Web', 
    icon: BarChart3, 
    adminOnly: true,
    children: [
        { name: 'Realtime & Bot Intel', path: '/admin/analytics' },
        { name: 'Trafik & Akuisisi', path: '/admin/analytics/traffic' },
        { name: 'Konversi & Funnel', path: '/admin/analytics/conversion' },
        { name: 'Kecepatan & Web Vitals', path: '/admin/analytics/performance' },
    ]
  },
  { 
    name: 'Integrasi', 
    icon: Activity, 
    adminOnly: true,
    children: [
        { name: 'Posting TikTok', path: '/post-tiktok' },
        { name: 'Pengaturan TikTok', path: '/admin/tiktok-settings' },
        { name: 'Integrasi AI', path: '/ai' },
    ]
  },
  { 
    name: 'Google Business', 
    icon: MapPin, 
    adminOnly: true,
    children: [
        { name: 'Status & Koneksi', path: '/google-business' },
        { name: 'Produk GBP', path: '/google-business/products' },
        { name: 'Lokasi & Jam', path: '/google-business/locations' },
        { name: 'Ulasan Pelanggan', path: '/google-business/reviews' },
        { name: 'Postingan Promo', path: '/google-business/posts' },
        { name: 'Foto Toko', path: '/google-business/photos' },
        { name: 'Insight Performa', path: '/google-business/performance' },
        { name: 'Peta & Jarak', path: '/google-business/map' },
    ]
  },
  { 
    name: 'Pengaturan', 
    icon: Settings, 
    adminOnly: true,
    children: [
        { name: 'Pengaturan Toko', path: '/settings' },
        { name: 'Banner Depan', path: '/banners' },
        { name: 'Platform Order', path: '/channels' },
        { name: 'Staff Admin', path: '/users' },
        { name: 'Notifikasi', path: '/notifications' },
        { name: 'Log Aplikasi', path: '/logs', adminOnly: true },
        { name: 'Cache Management', path: '/cache', adminOnly: true },
    ]
  },
]

const openMenus = ref<string[]>(['Katalog', 'Penjualan'])

const toggleMenu = (name: string) => {
    if (openMenus.value.includes(name)) {
        openMenus.value = openMenus.value.filter(n => n !== name)
    } else {
        openMenus.value.push(name)
    }
}

const isChildActive = (item: NavItem) => {
    if (!item.children) return false
    return item.children.some(child => isChildActivePath(child.path))
}

// Path anak terpanjang yang cocok, agar /media-creator/templates tidak dianggap /media-creator.
const activeChildPath = computed(() => {
    let best = ''
    for (const item of navItems) {
        for (const child of item.children || []) {
            if (!child.path) continue
            const match = route.path === child.path || route.path.startsWith(`${child.path}/`)
            if (match && child.path.length > best.length) best = child.path
        }
    }
    return best
})

const isChildActivePath = (path?: string) => !!path && path === activeChildPath.value

const isAdminOrStaff = computed(() => {
    if (!user.value) return false
    const r = user.value.role.toLowerCase()
    return r === 'admin' || r === 'super_admin' || r === 'super admin' || r === 'staff'
})

const filteredNavItems = computed(() => {
    return navItems.map(item => {
        if (item.adminOnly && !isAdminOrStaff.value) return null
        
        if (item.children) {
            const filteredChildren = item.children.filter(child => {
                if (child.adminOnly && !isAdminOrStaff.value) return false
                return true
            })
            if (filteredChildren.length === 0) return null
            return { ...item, children: filteredChildren }
        }
        
        return item
    }).filter(Boolean) as NavItem[]
})

const currentRouteName = computed(() => {
    const item = navItems.find(i => i.path === route.path)
    if (item) return item.name

    for (const nav of navItems) {
        const child = nav.children?.find(c => c.path === activeChildPath.value)
        if (child) return child.name
    }
    return 'Dashboard'
})

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value
}

const closeSidebar = () => {
  isSidebarOpen.value = false
}

const logout = async () => {
    await authLogout()
    router.push('/login')
}

onMounted(() => {
    connectSSE()
})
</script>

<style scoped>
.mode-switch-enter-active,
.mode-switch-leave-active {
  transition: all 0.25s ease;
}
.mode-switch-enter-from {
  opacity: 0;
  transform: rotate(-90deg) scale(0.6);
}
.mode-switch-leave-to {
  opacity: 0;
  transform: rotate(90deg) scale(0.6);
}
</style>

<template>
  <div class="flex h-screen bg-slate-50 dark:bg-surface-900 text-slate-900 dark:text-slate-200 font-sans selection:bg-rose-500/30">
    <!-- Mobile Sidebar Backdrop -->
    <transition name="fade">
      <div 
        v-if="isSidebarOpen" 
        class="fixed inset-0 bg-black/40 dark:bg-black/70 z-20 lg:hidden backdrop-blur-sm transition-opacity" 
        @click="toggleSidebar"
      ></div>
    </transition>

    <!-- Sidebar -->
    <aside 
      class="fixed inset-y-0 left-0 z-30 w-72 bg-slate-900 text-white transform transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] lg:translate-x-0 lg:relative lg:inset-0 shadow-2xl lg:shadow-none flex flex-col border-r border-slate-800/50 overflow-hidden"
      :class="isSidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Background glow effects -->
      <div class="absolute -top-24 -left-24 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <!-- Logo -->
      <div class="flex items-center justify-center h-20 bg-transparent px-6 border-b border-slate-800/50 relative z-10">
        <div class="flex items-center space-x-3 w-full">
             <div class="h-10 w-10 bg-linear-to-br from-rose-500 to-pink-600 rounded-xl flex items-center justify-center shadow-glow-rose">
                <Flower class="h-6 w-6 text-white" />
             </div>
             <span class="text-xl font-heading font-bold tracking-tight bg-clip-text text-transparent bg-linear-to-r from-white to-slate-300">Happy Bouquet</span>
        </div>
      </div>

      <!-- Nav Links -->
      <nav class="flex-1 px-4 py-8 space-y-1.5 overflow-y-auto relative z-10 scrollbar-hide">
        <template v-for="item in filteredNavItems" :key="item.name">
          <!-- Normal Link -->
          <router-link 
            v-if="!item.children"
            :to="item.path || '#'"
            class="flex items-center px-4 py-3.5 text-sm font-medium rounded-xl transition-all duration-300 group relative overflow-hidden"
            :class="$route.path.startsWith(item.path!) && (item.path !== '/' || $route.path === '/')
              ? 'bg-linear-to-r from-rose-500 to-rose-600 text-white shadow-glow-rose border border-rose-400/20' 
              : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'"
          >
            <!-- Active Indicator -->
            <div v-if="$route.path.startsWith(item.path!) && (item.path !== '/' || $route.path === '/')" class="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r-full shadow-[0_0_8px_rgba(255,255,255,0.8)]"></div>
            
            <component 
              :is="item.icon" 
              class="mr-3.5 h-5 w-5 transition-transform duration-300 transform group-hover:scale-110"
              :class="$route.path === item.path ? 'text-white' : 'text-slate-500 group-hover:text-rose-400'"
            />
            <span class="tracking-wide">{{ item.name }}</span>
          </router-link>

          <!-- Accordion Menu -->
          <div v-else class="space-y-1">
            <button 
              @click="toggleMenu(item.name)"
              class="w-full flex items-center justify-between px-4 py-3.5 text-sm font-medium rounded-xl transition-all duration-300 group hover:bg-slate-800/60 text-slate-400 hover:text-slate-100 border border-transparent focus:outline-none"
              :class="{'bg-slate-800/40 text-white': openMenus.includes(item.name) || isChildActive(item)}"
            >
              <div class="flex items-center">
                <component 
                  :is="item.icon" 
                  class="mr-3.5 h-5 w-5 transition-transform duration-300 transform group-hover:scale-110 text-slate-500 group-hover:text-rose-400"
                  :class="{'text-rose-400': openMenus.includes(item.name) || isChildActive(item)}"
                />
                <span class="tracking-wide">{{ item.name }}</span>
              </div>
              <ChevronDown 
                class="h-4 w-4 transition-transform duration-300"
                :class="openMenus.includes(item.name) ? 'rotate-180' : ''"
              />
            </button>
            
            <!-- Children -->
            <transition name="fade">
              <div v-show="openMenus.includes(item.name)" class="pl-12 pr-4 py-1 space-y-1">
                <router-link 
                  v-for="child in item.children" 
                  :key="child.path"
                  :to="child.path!"
                  class="block px-3 py-2.5 text-sm font-medium rounded-lg transition-colors relative"
                  :class="isChildActivePath(child.path)
                    ? 'text-white bg-slate-800/80 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/40'"
                >
                  <div v-if="isChildActivePath(child.path)" class="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-rose-500"></div>
                  {{ child.name }}
                </router-link>
              </div>
            </transition>
          </div>
        </template>
      </nav>

      <!-- User Profile (Bottom) -->
      <div class="p-5 border-t border-slate-800/50 bg-slate-900/50 relative z-10 backdrop-blur-md">
          <div class="flex items-center space-x-3 hover:bg-slate-800/50 p-2 rounded-xl transition-colors cursor-pointer" @click="logout">
              <img class="h-10 w-10 rounded-full border-2 border-slate-700 shadow-sm" :src="`https://ui-avatars.com/api/?name=${user?.name || 'User'}&background=f43f5e&color=fff&bold=true`" alt="User avatar">
              <div class="min-w-0 flex-1">
                  <p class="text-sm font-bold text-white truncate font-heading">{{ user?.name || 'User' }}</p>
                  <p class="text-xs text-slate-400 capitalize">{{ user?.role || 'Member' }}</p>
              </div>
              <LogOut class="w-4 h-4 text-slate-500 hover:text-rose-400 transition-colors" />
          </div>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden relative">
      <!-- Background subtle gradient -->
      <div class="absolute inset-0 bg-linear-to-br from-slate-50 via-slate-50 to-rose-50/20 dark:from-surface-900 dark:via-surface-900 dark:to-rose-950/10 pointer-events-none -z-10"></div>
      
      <!-- Header -->
      <header class="glass z-10 sticky top-0 px-8 h-20 flex items-center justify-between transition-all duration-300">
        <div class="flex items-center">
            <button @click="toggleSidebar" class="lg:hidden text-slate-500 dark:text-slate-400 hover:text-rose-500 focus:outline-none p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all mr-3">
            <Menu class="h-6 w-6" />
            </button>
            
            <!-- Breadcrumbs or Title -->
            <div class="hidden sm:flex flex-col">
                <p class="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-0.5">Application</p>
                <h1 class="text-2xl font-bold text-slate-900 dark:white font-heading tracking-tight leading-none">
                    {{ currentRouteName }}
                </h1>
            </div>
        </div>

        <!-- Header Actions -->
        <div class="flex items-center space-x-2 sm:space-x-4">
             <button 
               @click="toggleDark"
               class="group p-2.5 rounded-full text-slate-500 hover:bg-slate-100 hover:text-amber-500 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-amber-400 relative transition-all duration-200 focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
               aria-label="Toggle dark mode"
             >
               <transition name="mode-switch" mode="out-in">
                 <Moon v-if="!isDark" key="moon" class="h-5 w-5 transition-transform duration-300 group-hover:rotate-12" />
                 <Sun v-else key="sun" class="h-5 w-5 transition-transform duration-300 group-hover:rotate-90" />
               </transition>
             </button>
             <button @click="resetUnread" class="p-2.5 rounded-full text-slate-500 hover:bg-slate-100 hover:text-rose-500 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-rose-400 relative transition-all duration-200 focus:ring-2 focus:ring-rose-500/20 focus:outline-none" aria-label="Notifikasi">
                <Bell class="h-5 w-5" />
                <transition name="fade">
                  <span v-if="unreadCount > 0" class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold leading-[18px] rounded-full text-center shadow-[0_0_8px_rgba(244,63,94,0.8)]">
                    {{ unreadCount > 99 ? '99+' : unreadCount }}
                  </span>
                </transition>
             </button>
             <div class="h-8 w-px bg-slate-200 dark:bg-white/10 mx-1 hidden sm:block"></div>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-8 lg:p-10 relative scroll-smooth">
          <router-view v-slot="{ Component }">
              <transition name="fade" mode="out-in">
                  <component :is="Component" />
              </transition>
          </router-view>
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
    Flower,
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
    MapPin,
    Star,
    Megaphone,
    Camera,
    BarChart3,
    Map,
    PackageSearch,
    Database
  } from 'lucide-vue-next'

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

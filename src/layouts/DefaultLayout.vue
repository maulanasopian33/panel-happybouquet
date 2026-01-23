<template>
  <div class="flex h-screen bg-gray-50 text-gray-900">
    <!-- Mobile Sidebar Backdrop -->
    <div 
      v-if="isSidebarOpen" 
      class="fixed inset-0 bg-black/50 z-20 lg:hidden backdrop-blur-sm transition-opacity" 
      @click="toggleSidebar"
    ></div>

    <!-- Sidebar -->
    <aside 
      class="fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 shadow-xl flex flex-col"
      :class="isSidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <!-- Logo -->
      <div class="flex items-center justify-center h-16 bg-slate-950 px-6 border-b border-slate-800">
        <div class="flex items-center space-x-3">
             <div class="h-8 w-8 bg-gradient-to-br from-rose-500 to-pink-600 rounded-lg flex items-center justify-center shadow-lg">
                <Flower class="h-5 w-5 text-white" />
             </div>
             <span class="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">Happy Bouquet</span>
        </div>
      </div>

      <!-- Nav Links -->
      <nav class="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        <router-link 
          v-for="item in navItems" 
          :key="item.path" 
          :to="item.path"
          class="flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 group"
          :class="$route.path === item.path 
            ? 'bg-rose-600 text-white shadow-md shadow-rose-900/20' 
            : 'text-gray-400 hover:bg-slate-800 hover:text-white'"
        >
          <component 
            :is="item.icon" 
            class="mr-3 h-5 w-5 transition-colors"
            :class="$route.path === item.path ? 'text-white' : 'text-gray-500 group-hover:text-white'"
          />
          {{ item.name }}
        </router-link>
      </nav>

      <!-- User Profile (Bottom) -->
      <div class="p-4 border-t border-slate-800 bg-slate-950">
          <div class="flex items-center space-x-3">
              <img class="h-10 w-10 rounded-full border-2 border-rose-500" src="https://ui-avatars.com/api/?name=Admin+User&background=f43f5e&color=fff" alt="User avatar">
              <div>
                  <p class="text-sm font-medium text-white">Admin User</p>
                  <p class="text-xs text-slate-400">View Profile</p>
              </div>
          </div>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <!-- Header -->
      <header class="bg-white/80 backdrop-blur-md shadow-sm z-10 sticky top-0 px-6 h-16 flex items-center justify-between border-b border-gray-100/50">
        <button @click="toggleSidebar" class="lg:hidden text-gray-500 hover:text-gray-700 focus:outline-none p-2 rounded-md hover:bg-gray-100">
          <Menu class="h-6 w-6" />
        </button>

        <!-- Breadcrumbs or Title -->
        <h1 class="text-xl font-semibold text-gray-800 hidden sm:block">
            {{ currentRouteName }}
        </h1>

        <!-- Header Actions -->
        <div class="flex items-center space-x-4">
             <button class="p-2 rounded-full text-gray-500 hover:bg-gray-100 relative transition-colors">
                <Bell class="h-5 w-5" />
                <span class="absolute top-2 right-2 h-2 w-2 bg-rose-500 rounded-full border border-white"></span>
             </button>
             <div class="h-8 w-px bg-gray-200 mx-2"></div>
             <button @click="logout" class="flex items-center space-x-2 text-gray-600 hover:text-rose-600 transition-colors">
                <LogOut class="h-5 w-5" />
                <span class="hidden sm:inline text-sm font-medium">Logout</span>
             </button>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-6 relative">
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
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { 
    LayoutDashboard, 
    Menu, 
    Bell, 
    LogOut,
    Flower,
    Package,
    ShoppingBag,
    Users,
    Tag
} from 'lucide-vue-next'

const isSidebarOpen = ref(false)
const router = useRouter()
const route = useRoute()

const navItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Products', path: '/products', icon: Package },
  { name: 'Orders', path: '/orders', icon: ShoppingBag },
  { name: 'Customers', path: '/customers', icon: Users },
  { name: 'Promos', path: '/promos', icon: Tag },
]

const currentRouteName = computed(() => {
    const matched = navItems.find(item => item.path === route.path)
    return matched ? matched.name : 'Dashboard'
})

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value
}

const logout = () => {
    // Add logout logic here
    router.push('/login')
}
</script>

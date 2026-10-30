<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import type { User, UserInput } from '@/types/user'
import { userService } from '@/services/userService'
import UserModal from '@/components/user/UserModal.vue'
import { Plus, Edit3, Trash2, Search, Users, UserPlus, Filter } from 'lucide-vue-next'

const users = ref<User[]>([])
const loading = ref(false)
const saving = ref(false)
const deletingId = ref<string | null>(null)
const error = ref('')
const searchQuery = ref('')
const isModalOpen = ref(false)
const editingUser = ref<User | undefined>(undefined)

let searchTimeout: ReturnType<typeof setTimeout> | null = null

const fetchUsers = async () => {
  loading.value = true
  error.value = ''
  try {
    users.value = await userService.getUsers(searchQuery.value)
  } catch (err) {
    error.value = 'Failed to load users'
    if (import.meta.env.DEV) {
         console.warn('Using mock data due to API failure')
         users.value = [
             {
                 id: '1',
                 name: 'Admin User',
                 email: 'admin@happybouquet.com',
                 role: 'admin',
                 phone: '081234567890',
                 address: 'Head Office',
                 createdAt: new Date().toISOString()
             }
         ]
    }
  } finally {
    loading.value = false
  }
}

watch(searchQuery, () => {
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => fetchUsers(), 300)
})

onMounted(() => {
  fetchUsers()
})

const openAddModal = () => {
  editingUser.value = undefined
  isModalOpen.value = true
}

const openEditModal = (user: User) => {
  editingUser.value = user
  isModalOpen.value = true
}

const handleSave = async (data: UserInput) => {
  saving.value = true
  try {
    if (editingUser.value) {
      await userService.updateUser(editingUser.value.id, data)
    } else {
      await userService.createUser(data)
    }
    await fetchUsers()
    isModalOpen.value = false
  } catch (err) {
      alert('Failed to save user')
  } finally {
      saving.value = false
  }
}

const handleDelete = async (id: string) => {
  if (confirm('Are you sure you want to delete this user?')) {
    deletingId.value = id
    try {
      await userService.deleteUser(id)
      await fetchUsers()
    } catch (err) {
       alert('Failed to delete user')
    } finally {
       deletingId.value = null
    }
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">User Management</h1>
        <p class="mt-1 text-sm text-gray-500">Manage admin access and permissions.</p>
      </div>
      <button 
        @click="openAddModal" 
        :disabled="loading"
        class="inline-flex items-center justify-center px-4 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 transition-all hover:shadow-lg hover:shadow-rose-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Plus class="w-5 h-5 mr-2" />
        Add New User
      </button>
    </div>

    <!-- Filters & Toolbar -->
    <div class="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
      <div class="relative w-full sm:max-w-xs">
        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search class="h-5 w-5 text-gray-400" />
        </div>
        <input 
          type="text" 
          v-model="searchQuery"
          class="block w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-900 placeholder-gray-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm"
          placeholder="Search users..." 
        />
      </div>
      
      <div class="flex items-center gap-2 w-full sm:w-auto">
         <button class="flex items-center justify-center px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200 w-full sm:w-auto">
            <Filter class="w-4 h-4 mr-2 text-gray-500" />
            Filter
         </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 border border-red-100">
      <div class="flex">
        <div class="flex-shrink-0">
           <span class="text-red-400">⚠️</span>
        </div>
        <div class="ml-3">
          <h3 class="text-sm font-medium text-red-800">Error loading users</h3>
          <div class="mt-2 text-sm text-red-700">
            <p>{{ error }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <!-- Loading State -->
      <div v-if="loading && users.length === 0" class="p-12 flex flex-col items-center justify-center text-gray-500">
          <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-600 mb-4"></div>
          <p>Loading user data...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="users.length === 0" class="p-12 flex flex-col items-center justify-center text-center">
        <div class="h-24 w-24 bg-rose-50 rounded-full flex items-center justify-center mb-4">
           <Users class="h-10 w-10 text-rose-300" />
        </div>
        <h3 class="text-lg font-medium text-gray-900">No users found</h3>
        <p class="mt-1 text-gray-500 max-w-sm mx-auto">
          {{ searchQuery ? `No results found for "${searchQuery}".` : 'Get started by creating your first admin user.' }}
        </p>
        <button 
          v-if="!searchQuery"
          @click="openAddModal" 
          class="mt-6 inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 focus:outline-none"
        >
          <UserPlus class="w-4 h-4 mr-2" />
          Add User
        </button>
      </div>

      <!-- Table -->
      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50/50">
            <tr>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Joined Date</th>
              <th scope="col" class="relative px-6 py-3">
                <span class="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="user in users" :key="user.id" class="group hover:bg-gray-50/80 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10">
                    <div class="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                      {{ user.name.charAt(0).toUpperCase() }}
                    </div>
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-medium text-gray-900">{{ user.name }}</div>
                    <div class="text-xs text-gray-500">{{ user.email }}</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2.5 py-0.5 inline-flex text-xs font-medium rounded-full border bg-indigo-50 text-indigo-700 border-indigo-100">
                  {{ user.role.toUpperCase() }}
                </span>
              </td>
              <td class="px-6 py-4">
                <div class="flex flex-col space-y-1">
                   <div class="text-sm text-gray-600">{{ user.phone }}</div>
                   <div class="text-xs text-gray-400 truncate max-w-[150px]" :title="user.address">
                      {{ user.address }}
                   </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <div class="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button @click="openEditModal(user)" class="text-gray-400 hover:text-indigo-600 p-1 rounded-md hover:bg-indigo-50 transition-colors" title="Edit">
                    <Edit3 class="w-4 h-4" />
                  </button>
                  <button @click="handleDelete(user.id)" :disabled="deletingId === user.id" class="text-gray-400 hover:text-red-600 p-1 rounded-md hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center" title="Delete">
                    <div v-if="deletingId === user.id" class="animate-spin w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full"></div>
                    <Trash2 v-else class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    
    <!-- Modal -->
    <UserModal
      :is-open="isModalOpen"
      :user="editingUser"
      :loading="saving"
      @close="isModalOpen = false"
      @save="handleSave"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import type { User, UserInput } from '@/types/user'
import { X, User as UserIcon, Mail, Phone, MapPin, Save, Loader2, Lock, Shield } from 'lucide-vue-next'

const props = defineProps<{
  isOpen: boolean
  user?: User
  loading: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', data: UserInput): void
}>()

const formData = ref<UserInput>({
  name: '',
  email: '',
  password: '',
  role: 'admin',
  phone: '',
  address: '',
})

const isEdit = computed(() => !!props.user)

watch(
  () => props.user,
  (newVal) => {
    if (newVal) {
      formData.value = {
        name: newVal.name,
        email: newVal.email,
        role: newVal.role,
        phone: newVal.phone,
        address: newVal.address,
        password: '', // Password empty on edit
      }
    } else {
      formData.value = {
        name: '',
        email: '',
        password: '',
        role: 'admin',
        phone: '',
        address: '',
      }
    }
  },
  { immediate: true }
)

const handleSubmit = () => {
  emit('save', formData.value)
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="isOpen" class="fixed inset-0 z-[100] overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" aria-hidden="true" @click="$emit('close')"></div>

        <div class="flex min-h-screen items-center justify-center p-4 text-center sm:p-0">
          <Transition
            enter-active-class="transform transition duration-300 ease-out"
            enter-from-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            enter-to-class="opacity-100 translate-y-0 sm:scale-100"
            leave-active-class="transform transition duration-200 ease-in"
            leave-from-class="opacity-100 translate-y-0 sm:scale-100"
            leave-to-class="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
          >
            <div class="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-xl border border-gray-100">
              
              <!-- Header -->
              <div class="bg-gray-50/50 px-6 py-5 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 class="text-xl font-bold text-gray-900" id="modal-title">
                    {{ isEdit ? 'Edit User' : 'Add New User' }}
                  </h3>
                  <p class="mt-1 text-sm text-gray-500">
                    {{ isEdit ? 'Update user details and permissions.' : 'Create a new admin user.' }}
                  </p>
                </div>
                <button 
                  @click="$emit('close')" 
                  class="rounded-full p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
                >
                  <X class="w-5 h-5" />
                </button>
              </div>

              <!-- Form -->
              <div class="px-6 py-6 space-y-5">
                <form @submit.prevent="handleSubmit">
                  <div class="space-y-4">
                    <!-- Name -->
                    <div>
                      <label for="name" class="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                      <div class="relative rounded-md shadow-sm">
                        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <UserIcon class="h-4 w-4 text-gray-400" />
                        </div>
                        <input 
                          type="text" 
                          id="name" 
                          v-model="formData.name" 
                          required
                          class="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm"
                          placeholder="Admin Name" 
                        />
                      </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <!-- Email -->
                      <div>
                        <label for="email" class="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
                        <div class="relative rounded-md shadow-sm">
                          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Mail class="h-4 w-4 text-gray-400" />
                          </div>
                          <input 
                            type="email" 
                            id="email" 
                            v-model="formData.email" 
                            required
                            class="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm"
                            placeholder="admin@example.com" 
                          />
                        </div>
                      </div>

                      <!-- Role -->
                      <div>
                        <label for="role" class="block text-sm font-semibold text-gray-700 mb-1">Role</label>
                        <div class="relative rounded-md shadow-sm">
                          <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Shield class="h-4 w-4 text-gray-400" />
                          </div>
                          <select 
                            id="role" 
                            v-model="formData.role"
                            class="block w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm appearance-none"
                          >
                            <option value="admin">Admin</option>
                            <option value="staff">Staff</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <!-- Password -->
                    <div>
                       <label for="password" class="block text-sm font-semibold text-gray-700 mb-1">
                           {{ isEdit ? 'New Password (Optional)' : 'Password' }}
                       </label>
                       <div class="relative rounded-md shadow-sm">
                         <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                           <Lock class="h-4 w-4 text-gray-400" />
                         </div>
                         <input 
                           type="password" 
                           id="password" 
                           v-model="formData.password" 
                           :required="!isEdit"
                           class="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm"
                           placeholder="••••••••" 
                         />
                       </div>
                    </div>

                    <!-- Phone -->
                    <div>
                      <label for="phone" class="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
                      <div class="relative rounded-md shadow-sm">
                        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Phone class="h-4 w-4 text-gray-400" />
                        </div>
                        <input 
                          type="text" 
                          id="phone" 
                          v-model="formData.phone" 
                          class="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm"
                          placeholder="Phone Number" 
                        />
                      </div>
                    </div>

                    <!-- Address -->
                    <div>
                      <label for="address" class="block text-sm font-semibold text-gray-700 mb-1">Address</label>
                      <div class="relative rounded-md shadow-sm">
                         <div class="absolute top-3 left-3 pointer-events-none">
                            <MapPin class="h-4 w-4 text-gray-400" />
                         </div>
                        <textarea 
                          id="address" 
                          v-model="formData.address" 
                          rows="3"
                          class="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm resize-none"
                          placeholder="Address"
                        ></textarea>
                      </div>
                    </div>
                  </div>

                  <!-- Footer -->
                  <div class="mt-6 flex items-center justify-end gap-3">
                    <button 
                      type="button" 
                      @click="$emit('close')" 
                      :disabled="loading"
                      class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200 transition-all disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    
                    <button 
                      type="submit" 
                      :disabled="loading"
                      class="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-rose-600 border border-transparent rounded-lg shadow-sm hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      <Loader2 v-if="loading" class="w-4 h-4 mr-2 animate-spin" />
                      <Save v-else class="w-4 h-4 mr-2" />
                      {{ loading ? 'Saving...' : 'Save User' }}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

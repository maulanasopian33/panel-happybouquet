<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100 py-12 px-4 sm:px-6 lg:px-8 bg-[url('https://images.unsplash.com/photo-1487035242901-d419a42dcf08?q=80&w=2071&auto=format&fit=crop')] bg-cover bg-center relative">
    <!-- Overlay -->
    <div class="absolute inset-0 bg-black/40 backdrop-blur-sm z-0"></div>

    <div class="max-w-md w-full space-y-8 bg-white/90 backdrop-blur-md p-10 rounded-2xl shadow-2xl z-10 animate-slide-up">
      <div class="text-center">
        <div class="mx-auto h-16 w-16 bg-gradient-to-tr from-rose-500 to-pink-600 rounded-full flex items-center justify-center shadow-lg mb-4">
             <Flower class="h-8 w-8 text-white" />
        </div>
        <h2 class="text-3xl font-bold text-gray-900 tracking-tight">
          Create Account
        </h2>
        <p class="mt-2 text-sm text-gray-600">
          Join Happy Bouquet Management
        </p>
      </div>
      
      <form class="mt-8 space-y-6" @submit.prevent="handleRegister">
        <div class="space-y-4">
          <!-- Name -->
          <div>
            <label for="name" class="sr-only">Full Name</label>
            <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User class="h-5 w-5 text-gray-400" />
                </div>
                <input
                    id="name"
                    name="name"
                    type="text"
                    v-model="form.name"
                    required
                    class="appearance-none relative block w-full px-3 py-3 pl-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-rose-500 focus:border-rose-500 focus:z-10 sm:text-sm transition-colors duration-200 ease-in-out"
                    placeholder="Full Name"
                />
            </div>
          </div>

          <!-- Email -->
          <div>
            <label for="email-address" class="sr-only">Email address</label>
            <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail class="h-5 w-5 text-gray-400" />
                </div>
                <input
                    id="email-address"
                    name="email"
                    type="email"
                    v-model="form.email"
                    autocomplete="email"
                    required
                    class="appearance-none relative block w-full px-3 py-3 pl-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-rose-500 focus:border-rose-500 focus:z-10 sm:text-sm transition-colors duration-200 ease-in-out"
                    placeholder="Email address"
                />
            </div>
          </div>

          <!-- Password -->
          <div>
            <label for="password" class="sr-only">Password</label>
            <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock class="h-5 w-5 text-gray-400" />
                </div>
                <input
                    id="password"
                    name="password"
                    type="password"
                    v-model="form.password"
                    autocomplete="current-password"
                    required
                    class="appearance-none relative block w-full px-3 py-3 pl-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-rose-500 focus:border-rose-500 focus:z-10 sm:text-sm transition-colors duration-200 ease-in-out"
                    placeholder="Password"
                />
            </div>
          </div>

          <!-- Role (Readonly) -->
          <div>
            <label for="role" class="sr-only">Role</label>
            <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Shield class="h-5 w-5 text-gray-400" />
                </div>
                <input
                    id="role"
                    name="role"
                    type="text"
                    v-model="form.role"
                    readonly
                    class="appearance-none relative block w-full px-3 py-3 pl-10 border border-gray-300 bg-gray-50 text-gray-500 rounded-lg focus:outline-none sm:text-sm cursor-not-allowed"
                />
            </div>
          </div>

           <!-- Phone -->
           <div>
            <label for="phone" class="sr-only">Phone Number</label>
            <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone class="h-5 w-5 text-gray-400" />
                </div>
                <input
                    id="phone"
                    name="phone"
                    type="text"
                    v-model="form.phone"
                    required
                    class="appearance-none relative block w-full px-3 py-3 pl-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-rose-500 focus:border-rose-500 focus:z-10 sm:text-sm transition-colors duration-200 ease-in-out"
                    placeholder="Phone Number"
                />
            </div>
          </div>

           <!-- Address -->
           <div>
            <label for="address" class="sr-only">Address</label>
            <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <MapPin class="h-5 w-5 text-gray-400" />
                </div>
                <input
                    id="address"
                    name="address"
                    type="text"
                    v-model="form.address"
                    required
                    class="appearance-none relative block w-full px-3 py-3 pl-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-rose-500 focus:border-rose-500 focus:z-10 sm:text-sm transition-colors duration-200 ease-in-out"
                    placeholder="Address"
                />
            </div>
          </div>
        </div>

        <div>
          <button
            type="submit"
            :disabled="isLoading"
            class="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 shadow-md transform transition hover:-translate-y-0.5"
          >
            <span class="absolute left-0 inset-y-0 flex items-center pl-3">
              <UserPlus v-if="!isLoading" class="h-5 w-5 text-rose-200 group-hover:text-rose-100 transition-colors" />
              <Loader2 v-else class="h-5 w-5 text-rose-200 animate-spin" />
            </span>
            <span v-if="!isLoading">Register Account</span>
            <span v-else>Creating account...</span>
          </button>
        </div>

        <div class="text-sm text-center">
            <router-link to="/login" class="font-medium text-rose-600 hover:text-rose-500 transition-colors">
              Already have an account? Sign in
            </router-link>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { Flower, Mail, Lock, UserPlus, Loader2, User, Shield, Phone, MapPin } from 'lucide-vue-next'
import { authService } from '../services/authService'

const router = useRouter()
const isLoading = ref(false)

const form = reactive({
    name: 'Admin User',
    email: 'admin@happybouquet.com',
    password: 'password',
    role: 'admin',
    phone: '081234567890',
    address: 'Head Office',
})

const handleRegister = async () => {
    isLoading.value = true
    try {
        await authService.register(form)
        // Show success message (simple alert for now or use a toast if available)
        alert('Registration successful!')
        router.push('/login')
    } catch (error) {
        console.error(error)
        alert('Registration failed. Please try again.')
    } finally {
        isLoading.value = false
    }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-100 py-12 px-4 sm:px-6 lg:px-8 bg-[url('https://images.unsplash.com/photo-1487035242901-d419a42dcf08?q=80&w=2071&auto=format&fit=crop')] bg-cover bg-center relative">
    <!-- Overlay -->
    <div class="absolute inset-0 bg-black/40 backdrop-blur-sm z-0"></div>

    <div class="max-w-md w-full space-y-8 bg-white/90 backdrop-blur-md p-10 rounded-2xl shadow-2xl z-10 animate-slide-up">
      <div class="text-center">
        <!-- Logo Placeholder -->
        <div class="mx-auto h-16 w-16 bg-gradient-to-tr from-rose-500 to-pink-600 rounded-full flex items-center justify-center shadow-lg mb-4">
             <Flower class="h-8 w-8 text-white" />
        </div>
        <h2 class="text-3xl font-bold text-gray-900 tracking-tight">
          Admin Login
        </h2>
        <p class="mt-2 text-sm text-gray-600">
          Sign in to manage Happy Bouquet
        </p>
      </div>
      
      <form class="mt-8 space-y-6" @submit.prevent="handleLogin">
        <div class="space-y-4">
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
                    v-model="email"
                    autocomplete="email"
                    required
                    class="appearance-none relative block w-full px-3 py-3 pl-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-rose-500 focus:border-rose-500 focus:z-10 sm:text-sm transition-colors duration-200 ease-in-out"
                    placeholder="Email address"
                />
            </div>
          </div>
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
                    v-model="password"
                    autocomplete="current-password"
                    required
                    class="appearance-none relative block w-full px-3 py-3 pl-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-rose-500 focus:border-rose-500 focus:z-10 sm:text-sm transition-colors duration-200 ease-in-out"
                    placeholder="Password"
                />
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              class="h-4 w-4 text-rose-600 focus:ring-rose-500 border-gray-300 rounded"
            />
            <label for="remember-me" class="ml-2 block text-sm text-gray-800">
              Remember me
            </label>
          </div>

          <div class="text-sm">
            <a href="#" class="font-medium text-rose-600 hover:text-rose-500 transition-colors">
              Forgot your password?
            </a>
          </div>
        </div>

        <div>
          <button
            type="submit"
            :disabled="isLoading"
            class="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 shadow-md transform transition hover:-translate-y-0.5"
          >
            <span class="absolute left-0 inset-y-0 flex items-center pl-3">
              <LogIn v-if="!isLoading" class="h-5 w-5 text-rose-200 group-hover:text-rose-100 transition-colors" />
              <Loader2 v-else class="h-5 w-5 text-rose-200 animate-spin" />
            </span>
            <span v-if="!isLoading">Sign in</span>
            <span v-else>Signing in...</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Flower, Mail, Lock, LogIn, Loader2 } from 'lucide-vue-next'
import { authService } from '../services/authService'
import { useToast } from '@/composables/useToast'

const email = ref('')
const password = ref('')
const isLoading = ref(false)
const router = useRouter()
const toast = useToast()

const handleLogin = async () => {
    isLoading.value = true
    try {
        const data = await authService.login({
            email: email.value,
            password: password.value
        })
        localStorage.setItem('token', data.token)
        localStorage.setItem('user', JSON.stringify(data.user))
        
        toast.success(`Welcome back, ${data.user.name}!`);
        router.push('/')
    } catch (err: any) {
        toast.error(err.message || 'Login failed. Please check your credentials.')
    } finally {
        isLoading.value = false
    }
}
</script>

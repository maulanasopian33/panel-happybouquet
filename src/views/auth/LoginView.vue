<template>
  <main class="flex min-h-screen items-center justify-center bg-[#faf8f4] px-4 py-8 dark:bg-surface-900 sm:px-6">
    <section class="w-full max-w-md animate-slide-up overflow-hidden rounded-[24px] border border-[#e5dfd3] bg-white shadow-soft dark:border-[#36342f] dark:bg-surface-800">
      <div class="h-1.5 bg-linear-to-r from-[#181818] via-[#d4af37] to-[#181818]"></div>
      <div class="space-y-7 p-5 sm:p-8">
        <div class="text-center">
        <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d4af37]/50 bg-[#181818] shadow-soft">
           <LotusMark class="h-8 w-9 text-[#f6e291]" />
        </div>
        <p class="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#85600e] dark:text-[#f6e291]">HappyBouquet</p>
        <h1 class="text-2xl font-bold tracking-tight text-[#181818] dark:text-[#faf8f4] sm:text-[28px]">
          Masuk ke Panel Admin
        </h1>
        <p class="mt-2 text-base text-[#57534b] dark:text-[#d6d3d1]">
          Kelola toko HappyBouquet dengan aman.
        </p>
        </div>
      
        <form class="space-y-5" @submit.prevent="handleLogin">
        <div class="space-y-4">
          <div class="space-y-1.5">
            <label for="email-address" class="label">Alamat email</label>
            <div class="relative">
              <Mail class="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                id="email-address"
                v-model="email"
                name="email"
                type="email"
                autocomplete="email"
                required
                class="input input-with-icon"
                placeholder="nama@email.com"
              />
            </div>
            </div>
          <div class="space-y-1.5">
            <label for="password" class="label">Kata sandi</label>
            <div class="relative">
              <Lock class="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" aria-hidden="true" />
              <input
                id="password"
                v-model="password"
                name="password"
                type="password"
                autocomplete="current-password"
                required
                class="input input-with-icon"
                placeholder="Masukkan kata sandi"
              />
            </div>
            </div>
          </div>

        <p class="text-sm text-slate-600 dark:text-slate-300">
          Lupa kata sandi? Hubungi administrator toko.
        </p>

        <button
          type="submit"
          :disabled="isLoading"
          class="group relative inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#36342f] bg-[#181818] px-4 py-3 text-base font-bold text-[#faf8f4] transition-colors hover:bg-[#2b2a26] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogIn v-if="!isLoading" class="h-5 w-5 text-[#f6e291]" aria-hidden="true" />
          <Loader2 v-else class="h-5 w-5 animate-spin text-[#f6e291]" aria-hidden="true" />
          <span v-if="!isLoading">Masuk</span>
          <span v-else>Memeriksa akun…</span>
        </button>
        </form>

        <p class="border-t border-slate-200 pt-4 text-center text-xs text-slate-600 dark:border-white/[0.08] dark:text-slate-300">
        Akses hanya untuk staf HappyBouquet yang berwenang.
        </p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Mail, Lock, LogIn, Loader2 } from 'lucide-vue-next'
import LotusMark from '@/components/brand/LotusMark.vue'
import { useAuth } from '@/composables/auth/useAuth'
import { useToast } from '@/composables/useToast'

const email = ref('')
const password = ref('')
const isLoading = ref(false)
const router = useRouter()
const toast = useToast()
const { login } = useAuth()

const handleLogin = async () => {
    isLoading.value = true
    try {
        const data = await login({
            email: email.value,
            password: password.value
        })
        
        toast.success(`Selamat datang, ${data.user.name}!`);
        router.push('/')
    } catch (err: any) {
        toast.error(err.message || 'Gagal masuk. Periksa kembali email dan kata sandi.')
    } finally {
        isLoading.value = false
    }
}
</script>

<template>
  <div class="fixed top-4 right-4 z-50 space-y-3 pointer-events-none w-full max-w-xs">
    <TransitionGroup name="toast">
      <div 
        v-for="toast in toasts" 
        :key="toast.id"
        class="pointer-events-auto p-4 rounded-xl shadow-2xl border flex items-start space-x-3 backdrop-blur-md transition-all duration-300"
        :class="typeClasses[toast.type]"
      >
        <component :is="typeIcons[toast.type]" class="w-5 h-5 shrink-0" />
        <div class="flex-1">
          <p class="text-sm font-medium">{{ toast.message }}</p>
        </div>
        <button @click="removeToast(toast.id)" class="text-current opacity-50 hover:opacity-100 transition-opacity">
          <X class="w-4 h-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import { useToast } from '@/composables/useToast'
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-vue-next'

const { toasts, removeToast } = useToast()

const typeClasses = {
  success: 'bg-emerald-50/90 text-emerald-800 border-emerald-200',
  error: 'bg-rose-50/90 text-rose-800 border-rose-200',
  warning: 'bg-amber-50/90 text-amber-800 border-amber-200',
  info: 'bg-blue-50/90 text-blue-800 border-blue-200'
}

const typeIcons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info
}
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(30px) scale(0.9);
}

.toast-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.9);
}

.toast-move {
  transition: transform 0.3s ease;
}
</style>

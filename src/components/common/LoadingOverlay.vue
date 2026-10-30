<script setup lang="ts">
import { useLoadingOverlay } from '@/composables/useLoadingOverlay';

const { visible, message } = useLoadingOverlay();
</script>

<template>
  <Teleport to="body">
    <Transition name="loading-overlay">
      <div
        v-if="visible"
        class="fixed inset-0 z-[9999] flex items-center justify-center"
      >
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-slate-50/70 backdrop-blur-sm dark:bg-surface-900/80" />

        <!-- Loading Card -->
        <div class="relative flex flex-col items-center gap-4 glass rounded-2xl p-8 shadow-2xl">
          <!-- Animated Dots -->
          <div class="flex items-center gap-1.5">
            <span class="loading-dot loading-dot-1" />
            <span class="loading-dot loading-dot-2" />
            <span class="loading-dot loading-dot-3" />
          </div>

          <!-- Message -->
          <p
            v-if="message"
            class="text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            {{ message }}
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.loading-overlay-enter-active,
.loading-overlay-leave-active {
  transition: opacity 0.2s ease;
}
.loading-overlay-enter-from,
.loading-overlay-leave-to {
  opacity: 0;
}

.loading-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: #e11d48;
  animation: loading-bounce 1.4s infinite ease-in-out both;
}

.loading-dot-1 {
  animation-delay: -0.32s;
}

.loading-dot-2 {
  animation-delay: -0.16s;
}

@keyframes loading-bounce {
  0%, 80%, 100% {
    transform: scale(0.6);
    opacity: 0.4;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}
</style>

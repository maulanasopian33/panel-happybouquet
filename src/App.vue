<script setup lang="ts">
import { RouterView } from 'vue-router'
import ToastContainer from './components/common/ToastContainer.vue'
import LoadingOverlay from './components/common/LoadingOverlay.vue'
</script>

<template>
  <RouterView />
  <ToastContainer />
  <LoadingOverlay />
</template>

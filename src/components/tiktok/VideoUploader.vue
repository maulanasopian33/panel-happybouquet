<template>
  <div class="space-y-4">
    <!-- Drag & Drop Area -->
    <div 
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
      class="relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-xl transition-colors cursor-pointer"
      :class="[
        isDragging ? 'border-pink-500 bg-pink-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100',
        disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
      ]"
      @click="triggerFileInput"
    >
      <input 
        type="file" 
        ref="fileInput" 
        class="hidden" 
        accept="video/mp4,video/quicktime" 
        @change="handleFileSelect"
        :disabled="disabled"
      />
      
      <div v-if="!selectedFile" class="flex flex-col items-center justify-center pt-5 pb-6">
        <svg class="w-10 h-10 mb-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
        </svg>
        <p class="mb-2 text-sm text-slate-500"><span class="font-semibold text-pink-600">Klik untuk upload</span> atau drag and drop</p>
        <p class="text-xs text-slate-400">MP4 atau MOV (Max. 50MB)</p>
      </div>

      <div v-else class="flex flex-col items-center justify-center w-full h-full p-4">
        <svg class="w-12 h-12 mb-3 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
        </svg>
        <p class="text-sm font-medium text-slate-800 text-center truncate max-w-full px-4">{{ selectedFile.name }}</p>
        <p class="text-xs text-slate-500 mt-1">{{ formatFileSize(selectedFile.size) }}</p>
        
        <button 
          v-if="!disabled"
          @click.stop="removeFile" 
          class="mt-4 px-3 py-1 text-xs font-medium text-rose-600 bg-rose-50 rounded-full hover:bg-rose-100 transition-colors"
        >
          Hapus Video
        </button>
      </div>
    </div>

    <!-- Error Message -->
    <div v-if="error" class="flex items-center gap-2 text-sm text-rose-600 bg-rose-50 p-3 rounded-lg border border-rose-100">
      <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>
      {{ error }}
    </div>

    <!-- Upload Progress -->
    <div v-if="uploading" class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
      <div 
        class="bg-pink-500 h-2.5 rounded-full transition-all duration-300" 
        :style="{ width: `${progress}%` }"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false
  },
  uploading: {
    type: Boolean,
    default: false
  },
  progress: {
    type: Number,
    default: 0
  }
});

const emit = defineEmits(['file-selected', 'error']);

const fileInput = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const selectedFile = ref<File | null>(null);
const error = ref('');

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_TYPES = ['video/mp4', 'video/quicktime'];

const triggerFileInput = () => {
  if (!props.disabled) {
    fileInput.value?.click();
  }
};

const validateFile = (file: File): boolean => {
  error.value = '';
  
  if (!ALLOWED_TYPES.includes(file.type)) {
    error.value = 'Hanya file video berformat MP4 atau MOV yang diperbolehkan.';
    emit('error', error.value);
    return false;
  }
  
  if (file.size > MAX_FILE_SIZE) {
    error.value = `Ukuran file maksimal adalah 50MB. Ukuran file ini: ${formatFileSize(file.size)}`;
    emit('error', error.value);
    return false;
  }
  
  return true;
};

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    const file = target.files.item(0);
    if (file) processFile(file);
  }
};

const handleDrop = (event: DragEvent) => {
  isDragging.value = false;
  if (props.disabled) return;
  
  if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
    const file = event.dataTransfer.files.item(0);
    if (file) processFile(file);
  }
};

const processFile = (file: File) => {
  if (validateFile(file)) {
    selectedFile.value = file;
    emit('file-selected', file);
  } else {
    // Reset if invalid
    if (fileInput.value) fileInput.value.value = '';
  }
};

const removeFile = () => {
  selectedFile.value = null;
  error.value = '';
  if (fileInput.value) fileInput.value.value = '';
  emit('file-selected', null);
};

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
</script>

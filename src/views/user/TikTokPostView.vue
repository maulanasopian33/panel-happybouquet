<template>
  <div class="max-w-3xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
    <div class="mb-8">
      <h1 class="text-2xl font-bold text-slate-900">Posting ke TikTok</h1>
      <p class="mt-2 text-sm text-slate-500">
        Upload video Anda dan langsung tayang ke akun resmi platform TikTok kami.
      </p>
    </div>

    <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <form @submit.prevent="submitPost" class="space-y-6">
        
        <!-- Caption Area -->
        <div>
          <label for="caption" class="block text-sm font-medium text-slate-700 mb-1">
            Caption Video
          </label>
          <div class="relative">
            <textarea
              id="caption"
              v-model="caption"
              rows="4"
              class="w-full rounded-lg border-slate-300 border px-4 py-3 text-sm focus:border-pink-500 focus:ring-pink-500 disabled:bg-slate-50 disabled:text-slate-500"
              placeholder="Tulis sesuatu yang menarik tentang video ini..."
              :maxlength="2000"
              :disabled="isUploading"
            ></textarea>
            <div class="absolute bottom-3 right-3 text-xs text-slate-400">
              {{ caption.length }} / 2000
            </div>
          </div>
        </div>

        <!-- Video Upload Component -->
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1">
            File Video
          </label>
          <VideoUploader 
            @file-selected="onFileSelected"
            @error="onUploadError"
            :disabled="isUploading"
            :uploading="isUploading"
            :progress="uploadProgress"
          />
        </div>

        <!-- Action Buttons -->
        <div class="flex justify-end pt-4 border-t border-slate-100">
          <button
            type="submit"
            class="inline-flex justify-center items-center px-6 py-2.5 border border-transparent text-sm font-medium rounded-lg text-white bg-pink-600 hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            :disabled="!selectedFile || isUploading || hasError"
          >
            <svg v-if="isUploading" class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <svg v-else class="-ml-1 mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
            {{ isUploading ? 'Memproses...' : 'Posting ke TikTok' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import VideoUploader from '../../components/tiktok/VideoUploader.vue';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const caption = ref('');
const selectedFile = ref<File | null>(null);
const isUploading = ref(false);
const uploadProgress = ref(0);
const hasError = ref(false);

const onFileSelected = (file: File | null) => {
  selectedFile.value = file;
  hasError.value = false;
};

const onUploadError = (err: string) => {
  hasError.value = true;
};

const submitPost = async () => {
  if (!selectedFile.value) return;

  const formData = new FormData();
  formData.append('video', selectedFile.value);
  formData.append('caption', caption.value);

  isUploading.value = true;
  uploadProgress.value = 0;

  try {
    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_URL}/tiktok/user/publish`);
      // Cookie httpOnly + proteksi CSRF backend (X-Requested-With)
      xhr.withCredentials = true;
      xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
      
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          uploadProgress.value = Math.round((event.loaded * 100) / event.total);
        }
      });
      
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (data.success) {
              resolve(data);
            } else {
              reject(new Error(data.message || 'Gagal mempublish video'));
            }
          } catch (e) {
            resolve(xhr.responseText);
          }
        } else {
          try {
            const data = JSON.parse(xhr.responseText);
            reject(new Error(data.message || 'Gagal mempublish video'));
          } catch (e) {
            reject(new Error(`Server error: ${xhr.status}`));
          }
        }
      };
      
      xhr.onerror = () => reject(new Error('Network error'));
      
      xhr.send(formData);
    });

    alert('Video berhasil dipublish ke TikTok!');
    caption.value = '';
    selectedFile.value = null;
    window.location.reload(); 
  } catch (error: any) {
    console.error('Upload failed:', error);
    alert(error.message || 'Gagal mempublish video ke TikTok');
  } finally {
    isUploading.value = false;
    uploadProgress.value = 0;
  }
};
</script>

<script setup lang="ts">
import type { Customer } from '@/types/customer';
import { Mail, Phone, MapPin, Calendar } from 'lucide-vue-next';

defineProps<{
  customer: Customer;
  initials: string;
}>();
</script>

<template>
  <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-6">
    <!-- Cover Background -->
    <div class="h-32 bg-gradient-to-r from-rose-500 to-pink-600 relative overflow-hidden">
       <div class="absolute inset-0 bg-white/10 pattern-dots"></div>
    </div>
    
    <div class="px-6 pb-8 text-center -mt-12 relative">
      <!-- Avatar -->
      <div class="inline-flex items-center justify-center w-24 h-24 rounded-full bg-white p-1.5 shadow-lg mx-auto mb-4 relative z-10">
        <div class="w-full h-full rounded-full bg-slate-50 flex items-center justify-center text-3xl font-bold text-slate-700 border border-slate-100">
          {{ initials }}
        </div>
        <div class="absolute bottom-1 right-1 w-5 h-5 rounded-full border-2 border-white"
             :class="customer.status === 'active' ? 'bg-emerald-500' : 'bg-gray-400'">
        </div>
      </div>
      
      <!-- Name & Status -->
      <h2 class="text-xl font-bold text-gray-900 tracking-tight">{{ customer.name }}</h2>
      <p class="text-sm text-gray-500 mb-4 font-medium">{{ customer.status === 'active' ? 'Active Customer' : 'Inactive' }}</p>

      <!-- Action Buttons (Mock) -->
      <div class="flex gap-2 justify-center mb-8">
          <button class="px-4 py-2 bg-rose-50 text-rose-700 text-xs font-semibold rounded-lg hover:bg-rose-100 transition-colors">
              Send Message
          </button>
           <button class="px-4 py-2 bg-gray-50 text-gray-700 text-xs font-semibold rounded-lg hover:bg-gray-100 transition-colors">
              Edit Profile
          </button>
      </div>

      <!-- Details List -->
      <div class="border-t border-gray-50 pt-6 space-y-4 text-left">
        <div class="group flex items-center p-3 rounded-xl hover:bg-gray-50 transition-colors">
          <div class="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center mr-3 shrink-0 group-hover:bg-rose-100 transition-colors">
             <Mail class="w-4 h-4 text-rose-600" />
          </div>
          <div>
              <p class="text-xs text-gray-400 font-medium uppercase tracking-wider">Email Address</p>
              <p class="text-sm text-gray-900 font-medium">{{ customer.email }}</p>
          </div>
        </div>

        <div class="group flex items-center p-3 rounded-xl hover:bg-gray-50 transition-colors">
          <div class="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center mr-3 shrink-0 group-hover:bg-blue-100 transition-colors">
             <Phone class="w-4 h-4 text-blue-600" />
          </div>
          <div>
              <p class="text-xs text-gray-400 font-medium uppercase tracking-wider">Phone Number</p>
              <p class="text-sm text-gray-900 font-medium">{{ customer.phone }}</p>
          </div>
        </div>

        <div class="group flex items-start p-3 rounded-xl hover:bg-gray-50 transition-colors">
           <div class="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center mr-3 shrink-0 mt-0.5 group-hover:bg-purple-100 transition-colors">
             <MapPin class="w-4 h-4 text-purple-600" />
          </div>
          <div>
              <p class="text-xs text-gray-400 font-medium uppercase tracking-wider">Address</p>
              <p class="text-sm text-gray-900 font-medium leading-snug">{{ customer.address }}</p>
          </div>
        </div>

        <div class="group flex items-center p-3 rounded-xl hover:bg-gray-50 transition-colors">
           <div class="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center mr-3 shrink-0 group-hover:bg-amber-100 transition-colors">
             <Calendar class="w-4 h-4 text-amber-600" />
          </div>
          <div>
              <p class="text-xs text-gray-400 font-medium uppercase tracking-wider">Joined Date</p>
              <p class="text-sm text-gray-900 font-medium">{{ new Date(customer.createdAt).toLocaleDateString('en-US', { dateStyle: 'long' }) }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useCustomerDetail } from '@/composables/useCustomerDetail';
import { ArrowLeft } from 'lucide-vue-next';

// Components
import CustomerProfileCard from '@/components/customer/detail/CustomerProfileCard.vue';
import CustomerStats from '@/components/customer/detail/CustomerStats.vue';
import CustomerOrderHistory from '@/components/customer/detail/CustomerOrderHistory.vue';
import CustomerNotes from '@/components/customer/detail/CustomerNotes.vue';

const route = useRoute();
const router = useRouter();
const customerId = route.params.id as string;

const { 
  customer, 
  loading, 
  activeTab, 
  orders,
  ordersLoading,
  customerInitials,
  loadCustomer,
  loadOrders 
} = useCustomerDetail(customerId);

onMounted(async () => {
  const data = await loadCustomer();
  if (!data) {
    router.push('/customers');
  }
  await loadOrders();
});
</script>

<template>
  <div class="space-y-6">
    <!-- Back Button -->
    <div class="flex items-center justify-between">
      <button 
        @click="router.back()" 
        class="inline-flex items-center text-sm font-medium text-gray-500 hover:text-rose-600 transition-colors group"
      >
        <div class="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center mr-2 shadow-sm group-hover:border-rose-200 group-hover:bg-rose-50 transition-colors">
           <ArrowLeft class="w-4 h-4 text-gray-400 group-hover:text-rose-500" />
        </div>
        Back to Customers
      </button>
      
       <!-- Breadcrumbs (Optional) -->
       <div class="hidden sm:flex text-sm text-gray-400">
          <span>Customers</span>
          <span class="mx-2">/</span>
          <span class="text-gray-600">{{ customer?.name || '...' }}</span>
       </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col items-center justify-center py-24">
      <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-600 mb-4"></div>
      <p class="text-gray-500 animate-pulse">Loading profile...</p>
    </div>

    <!-- Main Content -->
    <div v-else-if="customer" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <!-- Left Column: Profile Card -->
      <div class="space-y-6">
        <CustomerProfileCard 
          :customer="customer" 
          :initials="customerInitials" 
        />
      </div>

      <!-- Right Column: Tabs & Content -->
      <div class="lg:col-span-2 space-y-6">
        <!-- Tabs -->
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-1.5 flex gap-1">
          <button
            v-for="tab in ['Overview', 'Orders', 'Notes']"
            :key="tab"
            @click="activeTab = tab.toLowerCase()"
            class="flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all focus:outline-none relative overflow-hidden"
            :class="activeTab === tab.toLowerCase() 
              ? 'bg-rose-50 text-rose-700 shadow-sm ring-1 ring-inset ring-rose-200' 
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'"
          >
            {{ tab }}
          </button>
        </div>

        <!-- Tab Content -->
        <Transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 translate-y-2"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 translate-y-2"
          mode="out-in"
        >
          <div v-if="activeTab === 'overview'" key="overview" class="space-y-6">
             <CustomerStats />
             <div class="bg-gradient-to-br from-rose-500 to-pink-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
                <div class="relative z-10">
                   <h3 class="font-bold text-lg mb-2">Premium Member</h3>
                   <p class="text-rose-100 text-sm max-w-md mb-4">This customer is a top spender. Consider offering a 10% discount on their next huge bouquet order.</p>
                   <button class="bg-white text-rose-600 px-4 py-2 rounded-lg text-xs font-bold shadow-sm hover:bg-rose-50 transition-colors">Apply Discount</button>
                </div>
                <div class="absolute right-0 bottom-0 opacity-10 transform translate-x-10 translate-y-10">
                   <svg width="200" height="200" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>
                </div>
             </div>
          </div>
          
          <div v-else-if="activeTab === 'orders'" key="orders">
            <CustomerOrderHistory :orders="orders" :loading="ordersLoading" />
          </div>

          <div v-else-if="activeTab === 'notes'" key="notes">
            <CustomerNotes />
          </div>
        </Transition>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useCustomer } from '@/composables/useCustomer';
import type { CustomerInput, Customer } from '@/types/customer';
import CustomerModal from '@/components/customer/CustomerModal.vue';
import { Plus, Edit3, Trash2, Search, Users, UserPlus, Filter } from 'lucide-vue-next';

const { customers, loading, error, fetchCustomers, addCustomer, updateCustomer, removeCustomer } = useCustomer();

const searchQuery = ref('');
const isModalOpen = ref(false);
const editingCustomer = ref<Customer | undefined>(undefined);

const filteredCustomers = computed(() => {
  if (!searchQuery.value) return customers.value;
  const query = searchQuery.value.toLowerCase();
  return customers.value.filter((c) => 
    c.name.toLowerCase().includes(query) ||
    c.email.toLowerCase().includes(query) ||
    c.phone.includes(query)
  );
});

onMounted(() => {
  fetchCustomers();
});

const openAddModal = () => {
  editingCustomer.value = undefined;
  isModalOpen.value = true;
};

const openEditModal = (customer: Customer) => {
  editingCustomer.value = customer;
  isModalOpen.value = true;
};

const handleSave = async (data: CustomerInput) => {
  if (editingCustomer.value) {
    await updateCustomer(editingCustomer.value.id, data);
  } else {
    await addCustomer(data);
  }
  isModalOpen.value = false;
};

const handleDelete = async (id: string) => {
  if (confirm('Are you sure you want to delete this customer?')) {
    await removeCustomer(id);
  }
};
</script>

<template>
  <div class="space-y-6 pb-10 animate-fade-in">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-3xl font-heading font-bold text-slate-900 tracking-tight">Customer Management</h1>
        <p class="mt-1 text-sm font-medium text-slate-500">View, search, and manage your directory.</p>
      </div>
      <button 
        @click="openAddModal" 
        class="inline-flex items-center justify-center px-5 py-2.5 border border-rose-400/30 rounded-xl text-sm font-bold text-white bg-linear-to-r from-rose-500 to-rose-600 hover:shadow-glow-rose focus:outline-none transition-all active:scale-95"
      >
        <Plus class="w-5 h-5 mr-2" />
        Add New Customer
      </button>
    </div>

    <!-- Filters & Toolbar -->
    <div class="glass p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between">
      <div class="relative w-full sm:max-w-xs">
        <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          <Search class="h-5 w-5 text-slate-400" />
        </div>
        <input 
          type="text" 
          v-model="searchQuery" 
          class="block w-full pl-11 pr-4 py-2.5 border border-slate-200/60 rounded-xl bg-white/50 text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-4 focus:ring-rose-500/10 focus:border-rose-300 transition-all sm:text-sm font-medium"
          placeholder="Search customers..." 
        />
      </div>
      
      <div class="flex items-center gap-2 w-full sm:w-auto">
         <button class="flex items-center justify-center px-4 py-2.5 border border-slate-200/60 rounded-xl text-sm font-bold text-slate-700 bg-white/50 hover:bg-white focus:outline-none hover:shadow-soft transition-all w-full sm:w-auto">
            <Filter class="w-4 h-4 mr-2 text-slate-500" />
            Filter
         </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-2xl bg-linear-to-r from-red-50 to-rose-50/50 p-5 border border-red-200/60 shadow-soft animate-scale-in">
      <div class="flex">
        <div class="shrink-0 bg-red-100/80 p-2 rounded-xl">
           <span class="text-red-500">⚠️</span>
        </div>
        <div class="ml-4">
          <h3 class="text-sm font-bold text-red-900">Error loading customers</h3>
          <div class="mt-1 text-sm text-red-700 font-medium">
            <p>{{ error }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="glass rounded-3xl overflow-hidden">
      <!-- Loading State -->
      <div v-if="loading && customers.length === 0" class="p-16 flex flex-col items-center justify-center text-slate-500">
          <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-500 mb-4"></div>
          <p class="font-medium animate-pulse">Loading directory...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredCustomers.length === 0" class="p-16 flex flex-col items-center justify-center text-center">
        <div class="h-24 w-24 bg-linear-to-br from-rose-50 to-pink-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
           <Users class="h-10 w-10 text-rose-300" />
        </div>
        <h3 class="text-xl font-heading font-bold text-slate-900">No customers found</h3>
        <p class="mt-2 text-slate-500 max-w-sm mx-auto font-medium">
          {{ searchQuery ? `No results found for "${searchQuery}". Try different keywords.` : 'Get started by creating your first customer profile.' }}
        </p>
        <button 
          v-if="!searchQuery"
          @click="openAddModal" 
          class="mt-8 inline-flex items-center px-6 py-3 border border-rose-400/30 rounded-xl text-sm font-bold text-white bg-linear-to-r from-rose-500 to-rose-600 hover:shadow-glow-rose focus:outline-none transition-all active:scale-95"
        >
          <UserPlus class="w-5 h-5 mr-2" />
          Add Customer
        </button>
      </div>

      <!-- Table -->
      <div v-else class="overflow-x-auto p-2">
        <table class="min-w-full divide-y divide-slate-100/50">
          <thead>
            <tr>
              <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50/30 rounded-tl-2xl">Customer</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50/30">Contact Info</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50/30">Status</th>
              <th scope="col" class="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50/30">Joined</th>
              <th scope="col" class="relative px-6 py-4 bg-slate-50/30 rounded-tr-2xl">
                <span class="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100/50">
            <tr v-for="customer in filteredCustomers" :key="customer.id" class="group hover:bg-white/60 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap rounded-l-2xl">
                <div class="flex items-center">
                  <div class="shrink-0 h-10 w-10">
                    <div class="h-10 w-10 rounded-xl bg-linear-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                      {{ customer.name.charAt(0).toUpperCase() }}
                    </div>
                  </div>
                  <div class="ml-4">
                    <router-link :to="`/customers/${customer.id}`" class="text-sm font-bold text-slate-900 group-hover:text-rose-600 transition-colors">
                      {{ customer.name }}
                    </router-link>
                    <div class="text-xs text-slate-400 font-mono mt-0.5">ID: {{ customer.id.substring(0, 8) }}</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4">
                <div class="flex flex-col space-y-1">
                   <div class="text-sm font-medium text-slate-700 flex items-center">
                      {{ customer.email }}
                   </div>
                   <div class="text-xs text-slate-500 font-medium">
                      {{ customer.phone }}
                   </div>
                   <div class="text-xs text-slate-400 truncate max-w-[150px]" :title="customer.address">
                      {{ customer.address }}
                   </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-3 py-1 inline-flex text-xs font-bold rounded-xl border"
                  :class="customer.status === 'active' 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                    : 'bg-slate-100 text-slate-700 border-slate-200'">
                  <span class="w-1.5 h-1.5 rounded-full mr-1.5 self-center" :class="customer.status === 'active' ? 'bg-emerald-500' : 'bg-slate-500'"></span>
                  {{ customer.status.charAt(0).toUpperCase() + customer.status.slice(1) }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-500">
                {{ new Date(customer.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium rounded-r-2xl">
                <div class="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button @click="openEditModal(customer)" class="text-slate-400 hover:text-indigo-600 p-2 rounded-xl hover:bg-indigo-50 transition-colors" title="Edit">
                    <Edit3 class="w-4 h-4" />
                  </button>
                  <button @click="handleDelete(customer.id)" class="text-slate-400 hover:text-red-600 p-2 rounded-xl hover:bg-red-50 transition-colors" title="Delete">
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <!-- Pagination -->
      <div v-if="filteredCustomers.length > 0" class="px-6 py-4 flex items-center justify-between border-t border-slate-100/50 bg-slate-50/30">
          <div class="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                  <p class="text-sm font-medium text-slate-500">
                      Showing <span class="font-bold text-slate-900">1</span> to <span class="font-bold text-slate-900">{{ filteredCustomers.length }}</span> of <span class="font-bold text-slate-900">{{ filteredCustomers.length }}</span> results
                  </p>
              </div>
              <div>
                  <nav class="relative z-0 inline-flex shadow-soft rounded-xl overflow-hidden" aria-label="Pagination">
                      <a href="#" class="relative inline-flex items-center px-3 py-2 border-r border-slate-200/60 bg-white text-sm font-bold text-slate-500 hover:bg-slate-50 transition-colors">Previous</a>
                      <a href="#" class="relative inline-flex items-center px-4 py-2 border-r border-slate-200/60 bg-rose-50 text-sm font-bold text-rose-600">1</a>
                      <a href="#" class="relative inline-flex items-center px-3 py-2 bg-white text-sm font-bold text-slate-500 hover:bg-slate-50 transition-colors">Next</a>
                  </nav>
              </div>
          </div>
      </div>
    </div>

    <!-- Modal -->
    <CustomerModal
      :is-open="isModalOpen"
      :customer="editingCustomer"
      :loading="loading"
      @close="isModalOpen = false"
      @save="handleSave"
    />
  </div>
</template>

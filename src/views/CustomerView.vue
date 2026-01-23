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
  <div class="space-y-6">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Customer Management</h1>
        <p class="mt-1 text-sm text-gray-500">View, search, and manage your customer directory.</p>
      </div>
      <button 
        @click="openAddModal" 
        class="inline-flex items-center justify-center px-4 py-2.5 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 transition-all hover:shadow-lg hover:shadow-rose-500/20"
      >
        <Plus class="w-5 h-5 mr-2" />
        Add New Customer
      </button>
    </div>

    <!-- Filters & Toolbar -->
    <div class="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
      <div class="relative w-full sm:max-w-xs">
        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search class="h-5 w-5 text-gray-400" />
        </div>
        <input 
          type="text" 
          v-model="searchQuery" 
          class="block w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-900 placeholder-gray-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors sm:text-sm"
          placeholder="Search customers..." 
        />
      </div>
      
      <div class="flex items-center gap-2 w-full sm:w-auto">
         <button class="flex items-center justify-center px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-200 w-full sm:w-auto">
            <Filter class="w-4 h-4 mr-2 text-gray-500" />
            Filter
         </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="rounded-lg bg-red-50 p-4 border border-red-100">
      <div class="flex">
        <div class="flex-shrink-0">
           <!-- Icon placeholder -->
           <span class="text-red-400">⚠️</span>
        </div>
        <div class="ml-3">
          <h3 class="text-sm font-medium text-red-800">Error loading customers</h3>
          <div class="mt-2 text-sm text-red-700">
            <p>{{ error }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <!-- Loading State -->
      <div v-if="loading && customers.length === 0" class="p-12 flex flex-col items-center justify-center text-gray-500">
          <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-600 mb-4"></div>
          <p>Loading customer data...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredCustomers.length === 0" class="p-12 flex flex-col items-center justify-center text-center">
        <div class="h-24 w-24 bg-rose-50 rounded-full flex items-center justify-center mb-4">
           <Users class="h-10 w-10 text-rose-300" />
        </div>
        <h3 class="text-lg font-medium text-gray-900">No customers found</h3>
        <p class="mt-1 text-gray-500 max-w-sm mx-auto">
          {{ searchQuery ? `No results found for "${searchQuery}". Try different keywords.` : 'Get started by creating your first customer profile.' }}
        </p>
        <button 
          v-if="!searchQuery"
          @click="openAddModal" 
          class="mt-6 inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 focus:outline-none"
        >
          <UserPlus class="w-4 h-4 mr-2" />
          Add Customer
        </button>
      </div>

      <!-- Table -->
      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50/50">
            <tr>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact Info</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th scope="col" class="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Joined Date</th>
              <th scope="col" class="relative px-6 py-3">
                <span class="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="customer in filteredCustomers" :key="customer.id" class="group hover:bg-gray-50/80 transition-colors">
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="flex-shrink-0 h-10 w-10">
                    <div class="h-10 w-10 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                      {{ customer.name.charAt(0).toUpperCase() }}
                    </div>
                  </div>
                  <div class="ml-4">
                    <router-link :to="`/customers/${customer.id}`" class="text-sm font-medium text-gray-900 group-hover:text-rose-600 transition-colors hover:underline">
                      {{ customer.name }}
                    </router-link>
                    <div class="text-xs text-gray-500 font-mono">{{ customer.id.substring(0, 8) }}</div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4">
                <div class="flex flex-col space-y-1">
                   <div class="text-sm text-gray-600 flex items-center">
                      {{ customer.email }}
                   </div>
                   <div class="text-xs text-gray-500">
                      {{ customer.phone }}
                   </div>
                   <div class="text-xs text-gray-400 truncate max-w-[150px]" :title="customer.address">
                      {{ customer.address }}
                   </div>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2.5 py-0.5 inline-flex text-xs font-medium rounded-full border"
                  :class="customer.status === 'active' 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                    : 'bg-gray-100 text-gray-700 border-gray-200'">
                  <span class="w-1.5 h-1.5 rounded-full mr-1.5 self-center" :class="customer.status === 'active' ? 'bg-emerald-500' : 'bg-gray-500'"></span>
                  {{ customer.status.charAt(0).toUpperCase() + customer.status.slice(1) }}
                </span>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ new Date(customer.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <div class="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button @click="openEditModal(customer)" class="text-gray-400 hover:text-indigo-600 p-1 rounded-md hover:bg-indigo-50 transition-colors" title="Edit">
                    <Edit3 class="w-4 h-4" />
                  </button>
                  <button @click="handleDelete(customer.id)" class="text-gray-400 hover:text-red-600 p-1 rounded-md hover:bg-red-50 transition-colors" title="Delete">
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <!-- Pagination (Static for now) -->
      <div v-if="filteredCustomers.length > 0" class="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
          <div class="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                  <p class="text-sm text-gray-700">
                      Showing <span class="font-medium">1</span> to <span class="font-medium">{{ filteredCustomers.length }}</span> of <span class="font-medium">{{ filteredCustomers.length }}</span> results
                  </p>
              </div>
              <div>
                  <nav class="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                      <!-- Simplified pagination -->
                      <a href="#" class="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">Previous</a>
                      <a href="#" class="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">1</a>
                      <a href="#" class="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">Next</a>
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

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useCustomer } from '@/composables/useCustomer';
import type { CustomerInput, Customer } from '@/types/customer';
import CustomerModal from '@/components/customer/CustomerModal.vue';
import PageHeader from '@/components/PageHeader.vue';
import SearchInput from '@/components/common/SearchInput.vue';
import EmptyState from '@/components/common/EmptyState.vue';
import { Plus, Edit3, Trash2, Search, Users, UserPlus, Filter, ChevronLeft, ChevronRight } from 'lucide-vue-next';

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
    (c.phone || '').includes(query)
  );
});

const emptyStateDescription = computed(() => {
  if (searchQuery.value) {
    return `No results found for "${searchQuery.value}". Try different keywords.`;
  }
  return 'Get started by creating your first customer profile.';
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

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Customers', path: '/customers' },
]);

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};
</script>

<template>
  <div class="space-y-6 animate-fade-in">
    <!-- Page Header -->
    <PageHeader 
      title="Customer Management" 
      subtitle="View, search, and manage your directory."
      :breadcrumbs="breadcrumbs"
    >
      <template #actions>
        <button @click="openAddModal" class="btn-primary">
          <Plus class="w-5 h-5 mr-2" />
          Add New Customer
        </button>
      </template>
    </PageHeader>

    <!-- Filters & Toolbar -->
    <div class="card">
      <div class="card-body">
        <div class="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div class="relative w-full sm:max-w-xs">
            <SearchInput v-model="searchQuery" placeholder="Search customers..." />
          </div>
          
          <div class="flex items-center gap-2 w-full sm:w-auto">
            <button class="btn btn-secondary">
              <Filter class="w-4 h-4 mr-2" />
              Filter
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="card border-rose-200/60 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-900/20 animate-scale-in">
      <div class="card-body flex">
        <div class="shrink-0 bg-rose-100/80 dark:bg-rose-900/30 p-2 rounded-xl">
           <span class="text-rose-500">⚠️</span>
        </div>
        <div class="ml-4">
          <h3 class="text-sm font-bold text-rose-900 dark:text-rose-200">Error loading customers</h3>
          <div class="mt-1 text-sm text-rose-700 dark:text-rose-300 font-medium">
            <p>{{ error }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="card overflow-hidden">
      <!-- Loading State -->
      <div v-if="loading && customers.length === 0" class="card-body flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mb-4"></div>
        <p class="font-medium animate-pulse">Loading directory...</p>
      </div>

      <!-- Empty State -->
      <EmptyState
        v-else-if="filteredCustomers.length === 0"
        :icon="searchQuery ? 'search' : 'users'"
        title="No customers found"
        :description="emptyStateDescription"
      >
        <button 
          v-if="!searchQuery"
          @click="openAddModal" 
          class="btn-primary"
        >
          <UserPlus class="w-5 h-5 mr-2" />
          Add Customer
        </button>
      </EmptyState>

      <!-- Table -->
      <div v-else class="table-container">
        <table class="table">
          <thead>
            <tr>
              <th scope="col">Customer</th>
              <th scope="col">Contact Info</th>
              <th scope="col">Status</th>
              <th scope="col">Joined</th>
              <th scope="col" class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100/50 dark:divide-white/[0.04]">
            <tr v-for="customer in filteredCustomers" :key="customer.id" class="group hover:bg-white/60 dark:hover:bg-white/[0.02] transition-colors">
              <td class="px-4 py-3">
                <div class="flex items-center">
                  <div class="shrink-0 h-10 w-10">
                    <div class="h-10 w-10 rounded-xl bg-linear-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white font-black text-sm shadow-md">
                      {{ customer.name.charAt(0).toUpperCase() }}
                    </div>
                  </div>
                  <div class="ml-4 min-w-0">
                    <router-link :to="`/customers/${customer.id}`" class="text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors truncate block">
                      {{ customer.name }}
                    </router-link>
                    <div class="text-xs text-slate-400 dark:text-slate-500 font-mono mt-0.5">ID: {{ String(customer.id).substring(0, 8) }}</div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3">
                <div class="flex flex-col space-y-1">
                   <div class="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center">
                      {{ customer.email }}
                   </div>
                   <div class="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {{ customer.phone }}
                   </div>
                   <div class="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[150px]" :title="customer.address">
                      {{ customer.address }}
                   </div>
                </div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap">
                <span class="badge" :class="customer.status === 'active' ? 'badge-success' : 'badge-neutral'">
                  <span class="w-1.5 h-1.5 rounded-full mr-1.5 self-center" :class="customer.status === 'active' ? 'bg-emerald-500' : 'bg-slate-500'"></span>
                  {{ customer.status ? customer.status.charAt(0).toUpperCase() + customer.status.slice(1) : '—' }}
                </span>
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-sm font-medium text-slate-500 dark:text-slate-400">
                {{ formatDate(customer.createdAt) }}
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-right">
                <div class="flex items-center justify-end space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button @click="openEditModal(customer)" class="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 dark:text-slate-400 dark:hover:text-primary-400 rounded-xl transition-colors" title="Edit" aria-label="Edit">
                    <Edit3 class="w-4 h-4" />
                  </button>
                  <button @click="handleDelete(customer.id)" class="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 dark:text-slate-400 dark:hover:text-rose-400 rounded-xl transition-colors" title="Delete" aria-label="Delete">
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <!-- Pagination -->
      <div v-if="filteredCustomers.length > 0" class="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="text-center sm:text-left">
          <p class="text-sm font-medium text-slate-500 dark:text-slate-400">
              Showing <span class="font-bold text-slate-900 dark:text-white">1</span> to <span class="font-bold text-slate-900 dark:text-white">{{ filteredCustomers.length }}</span> of <span class="font-bold text-slate-900 dark:text-white">{{ filteredCustomers.length }}</span> results
          </p>
        </div>
        <div>
          <nav class="inline-flex shadow-soft rounded-xl overflow-hidden" aria-label="Pagination">
            <button class="btn btn-secondary btn-sm px-3" disabled>Previous</button>
            <button class="btn btn-sm bg-primary-600 text-white border-primary-600">1</button>
            <button class="btn btn-secondary btn-sm px-3" disabled>Next</button>
          </nav>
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
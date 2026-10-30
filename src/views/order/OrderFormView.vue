<template>
  <div class="max-w-2xl mx-auto pb-20 animate-fade-in">
      <!-- Header -->
      <div class="flex items-center mb-6">
          <button @click="router.back()" class="mr-4 p-2 hover:bg-gray-100 rounded-full transition-colors">
              <ArrowLeft class="w-5 h-5 text-gray-500" />
          </button>
          <h1 class="text-2xl font-bold text-gray-900">
              Create New Order
          </h1>
      </div>

      <!-- Form Content -->
      <div class="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden">
          <!-- Fetching State -->
          <div v-if="fetching" class="p-12 flex flex-col items-center justify-center text-gray-500">
              <div class="animate-spin w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full mb-3"></div>
              <p class="font-medium">Memuat data order...</p>
          </div>

          <div v-else class="p-8 space-y-6">
              
              <!-- Customer Selection -->
              <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Customer</label>
                  <select v-model="form.customer_id" class="w-full px-4 py-3 border rounded-xl bg-white focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all">
                      <option value="0" disabled>Select Customer...</option>
                      <option v-for="c in customers" :key="c.id" :value="c.id">
                          {{ c.name }} ({{ c.phone }})
                      </option>
                  </select>
                  <p v-if="customers.length === 0" class="text-xs text-amber-600 mt-1">No customers found. Please create a customer first.</p>
              </div>

              <!-- Product Selection -->
               <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Product (Bouquet)</label>
                  <select v-model="form.product_id" @change="checkStock" class="w-full px-4 py-3 border rounded-xl bg-white focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all" :class="{'border-amber-500 ring-2 ring-amber-500/20': stockWarning}">
                      <option value="0" disabled>Select Product...</option>
                      <option v-for="p in activeProducts" :key="p.id" :value="p.id">
                          {{ p.name }} — Rp {{ Number(p.price || 0).toLocaleString() }}
                      </option>
                  </select>
                  <!-- Stock Warning -->
                  <div v-if="stockWarning" class="mt-2 text-xs flex items-center text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-200 animate-pulse">
                      <AlertTriangle class="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span>Warning: {{ stockWarning }}</span>
                  </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <!-- Quantity -->
                  <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                      <input v-model.number="form.quantity" @input="checkStock" type="number" min="1" class="w-full px-4 py-3 border rounded-xl focus:border-rose-500 outline-none">
                  </div>
                  <!-- Calculated Total Price -->
                  <div>
                      <label class="block text-sm font-medium text-gray-700 mb-1">Total Price (Auto)</label>
                      <div class="px-4 py-3 bg-gray-50 rounded-xl font-bold text-gray-900 border border-gray-100">
                          Rp {{ calculatedTotalPrice.toLocaleString() }}
                      </div>
                  </div>
              </div>

              <!-- Notes -->
              <div>
                  <label class="block text-sm font-medium text-gray-700 mb-1">Order Notes / Greetings</label>
                  <textarea v-model="form.notes" rows="3" placeholder="Additional notes for florist or greeting card message..." class="w-full px-4 py-3 border rounded-xl focus:border-rose-500 outline-none resize-none"></textarea>
              </div>
          </div>

          <!-- Footer Actions -->
          <div class="bg-gray-50 px-8 py-5 border-t border-gray-100 flex justify-end">
              <button 
                @click="submitOrder" 
                :disabled="loading || fetching || form.customer_id === 0 || form.product_id === 0"
                class="px-6 py-2.5 bg-rose-600 text-white rounded-xl font-medium hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all flex items-center disabled:opacity-70 disabled:cursor-not-allowed"
              >
                  <span v-if="loading" class="flex items-center">
                    <Loader2 class="w-4 h-4 mr-2 animate-spin" /> Processing...
                  </span>
                  <span v-else class="flex items-center">
                      Create Order <Check class="w-4 h-4 ml-2" />
                  </span>
              </button>
          </div>
      </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useOrder } from '@/composables/useOrder';
import { useProduct } from '@/composables/useProduct';
import { useCustomer } from '@/composables/useCustomer';
import { useInventory } from '@/composables/useInventory';
import { useToast } from '@/composables/useToast';
import { ArrowLeft, Check, Loader2, AlertTriangle } from 'lucide-vue-next';

const router = useRouter();
const toast = useToast();
const { createOrder } = useOrder();
const { products, fetchProducts, getCostTemplates } = useProduct();
const { customers, fetchCustomers } = useCustomer();
const { materials, fetchMaterials } = useInventory();

const loading = ref(false);
const fetching = ref(true);
const stockWarning = ref('');

const form = reactive({
    customer_id: 0,
    product_id: 0,
    quantity: 1,
    notes: ''
});

onMounted(async () => {
    fetching.value = true;
    await Promise.all([
        fetchProducts(),
        fetchCustomers(),
        fetchMaterials()
    ]);
    // Preselect if any exist for faster UX
    if (customers.value.length > 0) form.customer_id = Number(customers.value[0]?.id || 0);
    fetching.value = false;
});

const checkStock = async () => {
    if (!form.product_id) {
        stockWarning.value = '';
        return;
    }

    try {
        const templates = await getCostTemplates(Number(form.product_id));
        let warning = '';

        for (const tpl of templates) {
            if (tpl.cost_type === 'material') {
                const match = tpl.name.match(/(.+) x(\d+)$/);
                if (match) {
                    const matName = match[1].trim();
                    const itemQty = parseInt(match[2], 10);
                    const totalNeeded = itemQty * form.quantity;

                    const material = materials.value.find(m => m.name === matName);
                    if (material && material.stock < totalNeeded) {
                        warning = `Insufficient ${matName}: Need ${totalNeeded}, only ${material.stock} left.`;
                        break;
                    }
                }
            }
        }
        stockWarning.value = warning;
    } catch (err) {
        console.error('Error checking stock:', err);
    }
};

watch(() => form.product_id, checkStock);
watch(() => form.quantity, checkStock);

const activeProducts = computed(() => {
    return products.value.filter((p: any) => p.is_active);
});

const calculatedTotalPrice = computed(() => {
    if (!form.product_id) return 0;
    const selectedProd: any = products.value.find((p: any) => p.id === form.product_id);
    if (!selectedProd) return 0;
    return parseInt(selectedProd.price) * form.quantity;
});

const submitOrder = async () => {
    if (form.customer_id === 0 || form.product_id === 0) return;
    loading.value = true;
    try {
        await createOrder({
            customer_id: Number(form.customer_id),
            product_id: Number(form.product_id),
            quantity: Number(form.quantity),
            notes: form.notes
        });
        toast.success(`Order for ${customers.value.find(c => String(c.id) === String(form.customer_id))?.name} created!`);
        router.push('/orders');
    } catch (error: any) {
        toast.error(error.message || 'Gagal membuat order');
    } finally {
        loading.value = false;
    }
}
</script>

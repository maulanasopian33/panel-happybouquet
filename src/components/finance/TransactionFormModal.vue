<template>
  <div v-if="isOpen" class="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
    <div class="bg-white rounded-2xl shadow-xl w-full max-w-md animate-scale-in">
      <div class="p-6 border-b border-gray-100 flex justify-between items-center">
        <h2 class="text-xl font-bold text-gray-900">{{ isEdit ? 'Edit Transaction' : 'New Transaction' }}</h2>
        <button @click="$emit('close')" class="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <X class="w-5 h-5 text-gray-500" />
        </button>
      </div>

      <form @submit.prevent="handleSubmit" class="p-6 space-y-4">
        <div>
          <label class="block text-xs font-bold text-gray-400 uppercase mb-1">Fund Account</label>
          <select 
            v-model="form.fund_account_id" 
            required
            :disabled="isEdit"
            class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-rose-500 outline-none transition-all text-sm"
          >
            <option v-for="fund in funds" :key="fund.id" :value="fund.id">{{ fund.name }}</option>
          </select>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold text-gray-400 uppercase mb-1">Type</label>
            <select v-model="form.type" required class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-rose-500 outline-none transition-all text-sm">
              <option value="credit">Credit (In)</option>
              <option value="debit">Debit (Out)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-400 uppercase mb-1">Amount</label>
            <input v-model.number="form.amount" type="number" step="100" required class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-rose-500 outline-none transition-all text-sm" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-400 uppercase mb-1">Description</label>
          <textarea v-model="form.description" required rows="3" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:border-rose-500 outline-none transition-all text-sm resize-none"></textarea>
        </div>

        <div class="pt-4">
          <button 
            type="submit" 
            :disabled="loading"
            class="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 disabled:opacity-50"
          >
            <span v-if="loading" class="flex items-center justify-center"><Loader2 class="w-4 h-4 mr-2 animate-spin" /> Processing...</span>
            <span v-else>{{ isEdit ? 'Save Changes' : 'Post Transaction' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { X, Loader2 } from 'lucide-vue-next';

const props = defineProps<{
  isOpen: boolean;
  funds: any[];
  initialData?: any;
}>();

const emit = defineEmits(['close', 'success']);

const isEdit = ref(false);
const loading = ref(false);

const form = ref({
  fund_account_id: 0,
  amount: 0,
  type: 'credit',
  description: ''
});

watch(() => props.isOpen, (newVal) => {
  if (newVal) {
    if (props.initialData) {
      isEdit.value = true;
      form.value = { ...props.initialData };
    } else {
      isEdit.value = false;
      form.value = {
        fund_account_id: props.funds[0]?.id || 0,
        amount: 0,
        type: 'credit',
        description: ''
      };
    }
  }
});

const handleSubmit = () => {
  emit('success', { ...form.value, id: props.initialData?.id });
};
</script>

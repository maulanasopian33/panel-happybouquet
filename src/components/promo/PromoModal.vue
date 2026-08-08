<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import type { Promo, PromoInput } from '@/types/promo';
import { X, Calendar, Percent, DollarSign, Tag } from 'lucide-vue-next';

const props = defineProps<{
    modelValue: boolean;
    promoToEdit?: Promo | null;
}>();

const emit = defineEmits(['update:modelValue', 'save']);

// Form State
const form = ref<PromoInput>({
    name: '',
    code: '',
    type: 'percentage',
    value: 0,
    minOrderAmount: 0,
    startDate: new Date().toISOString().split('T')[0] || '',
    endDate: new Date().toISOString().split('T')[0] || '',
    status: 'active'
});

// Watch for edit mode
watch(() => props.promoToEdit, (newVal) => {
    if (newVal) {
        form.value = {
            name: newVal.name ?? '',
            code: newVal.code ?? '',
            type: newVal.type ?? 'percentage',
            value: newVal.value ?? 0,
            minOrderAmount: newVal.minOrderAmount ?? 0,
            startDate: (newVal.startDate ?? new Date().toISOString()).split('T')[0] || '',
            endDate: (newVal.endDate ?? new Date().toISOString()).split('T')[0] || '',
            status: newVal.status ?? 'active'
        };
    } else {
        // Reset
        form.value = {
            name: '',
            code: '',
            type: 'percentage',
            value: 0,
            minOrderAmount: 0,
            startDate: new Date().toISOString().split('T')[0] || '',
            endDate: new Date().toISOString().split('T')[0] || '',
            status: 'active'
        };
    }
});

const isEditing = computed(() => !!props.promoToEdit);

const closeModal = () => {
    emit('update:modelValue', false);
};

const save = () => {
    // Basic validation
    if (!form.value.name || !form.value.code) return;
    
    emit('save', { ...form.value });
    closeModal();
};
</script>

<template>
    <Teleport to="body">
        <Transition name="modal">
            <div v-if="modelValue" class="fixed inset-0 z-50 flex items-center justify-center p-4">
                <!-- Backdrop -->
                <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" @click="closeModal"></div>

                <!-- Modal Content -->
                <div class="relative bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden transform transition-all">
                    
                    <!-- Header -->
                    <div class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                        <h3 class="text-lg font-bold text-gray-900">
                            {{ isEditing ? 'Edit Promo' : 'New Promo' }}
                        </h3>
                        <button @click="closeModal" class="p-2 hover:bg-gray-200 rounded-full transition-colors">
                            <X class="w-5 h-5 text-gray-500" />
                        </button>
                    </div>

                    <!-- Body -->
                    <div class="p-6 space-y-4">
                        
                        <!-- Name & Code -->
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Promo Name</label>
                                <div class="relative">
                                    <Tag class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input v-model="form.name" type="text" placeholder="e.g. Flash Sale" class="w-full pl-9 pr-4 py-2 border rounded-xl focus:border-rose-500 outline-none text-sm">
                                </div>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Code</label>
                                <input v-model="form.code" type="text" placeholder="e.g. SAVE10" class="w-full px-4 py-2 border rounded-xl focus:border-rose-500 outline-none text-sm uppercase font-mono">
                            </div>
                        </div>

                        <!-- Type & Value -->
                        <div class="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase mb-2">Discount Type</label>
                                <div class="flex gap-2">
                                    <button 
                                        @click="form.type = 'percentage'"
                                        class="flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all"
                                        :class="form.type === 'percentage' ? 'bg-rose-100 border-rose-200 text-rose-700' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'"
                                    >
                                        Percent (%)
                                    </button>
                                    <button 
                                        @click="form.type = 'fixed_amount'"
                                        class="flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all"
                                        :class="form.type === 'fixed_amount' ? 'bg-rose-100 border-rose-200 text-rose-700' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'"
                                    >
                                        Fixed (Rp)
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase mb-2">Value</label>
                                <div class="relative">
                                    <component :is="form.type === 'percentage' ? Percent : DollarSign" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-rose-500" />
                                    <input v-model.number="form.value" type="number" min="0" class="w-full pl-9 pr-4 py-2 border rounded-xl focus:border-rose-500 outline-none font-bold text-gray-900">
                                </div>
                            </div>
                        </div>

                        <!-- Min Order -->
                         <div>
                            <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Min. Order Amount (Rp)</label>
                            <input v-model.number="form.minOrderAmount" type="number" min="0" class="w-full px-4 py-2 border rounded-xl focus:border-rose-500 outline-none text-sm">
                        </div>

                        <!-- Dates -->
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase mb-1">Start Date</label>
                                <div class="relative">
                                    <Calendar class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input v-model="form.startDate" type="date" class="w-full pl-9 pr-4 py-2 border rounded-xl focus:border-rose-500 outline-none text-sm text-gray-600">
                                </div>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-gray-500 uppercase mb-1">End Date</label>
                                <div class="relative">
                                    <Calendar class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input v-model="form.endDate" type="date" class="w-full pl-9 pr-4 py-2 border rounded-xl focus:border-rose-500 outline-none text-sm text-gray-600">
                                </div>
                            </div>
                        </div>

                    </div>

                    <!-- Footer -->
                    <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
                        <button @click="closeModal" class="px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-200 rounded-lg transition-colors">
                            Cancel
                        </button>
                        <button @click="save" class="px-6 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-lg shadow-rose-200 transition-colors">
                            Save Promo
                        </button>
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .transform,
.modal-leave-active .transform {
    transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.modal-enter-from .transform,
.modal-leave-to .transform {
    transform: scale(0.95) translateY(10px);
    opacity: 0;
}
</style>

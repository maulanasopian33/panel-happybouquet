import { ref, computed } from 'vue';
import type { Promo, PromoInput } from '@/types/promo';

const STORAGE_KEY = 'happy_bouquet_promos';

// Mock Data
const mockPromos: Promo[] = [
    {
        id: 'PRM-001',
        name: 'Grand Opening Sale',
        code: 'OPENING10',
        type: 'percentage',
        value: 10,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // +7 days
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: 'PRM-002',
        name: 'Valentine Early Bird',
        code: 'VALENTINE50K',
        type: 'fixed_amount',
        value: 50000,
        minOrderAmount: 300000,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    }
];

export function usePromo() {
    const promos = ref<Promo[]>([]);
    const loading = ref(false);

    const fetchPromos = async () => {
        loading.value = true;
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            promos.value = JSON.parse(stored);
        } else {
            promos.value = [...mockPromos];
            saveToStorage();
        }
        loading.value = false;
    };

    const saveToStorage = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(promos.value));
    };

    const addPromo = async (input: PromoInput) => {
        loading.value = true;
        await new Promise(resolve => setTimeout(resolve, 600));

        const newPromo: Promo = {
            ...input,
            id: `PRM-${Math.floor(Math.random() * 10000)}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        promos.value.unshift(newPromo);
        saveToStorage();
        loading.value = false;
        return newPromo;
    };

    const updatePromo = async (id: string, updates: Partial<PromoInput>) => {
        loading.value = true;
        await new Promise(resolve => setTimeout(resolve, 500));

        const index = promos.value.findIndex(p => p.id === id);
        if (index !== -1) {
            const existing = promos.value[index];
            const updatedPromo: Promo = {
                id: existing.id,
                name: updates.name ?? existing.name,
                code: updates.code ?? existing.code,
                type: updates.type ?? existing.type,
                value: updates.value ?? existing.value,
                minOrderAmount: updates.minOrderAmount ?? existing.minOrderAmount,
                startDate: updates.startDate ?? existing.startDate,
                endDate: updates.endDate ?? existing.endDate,
                status: updates.status ?? existing.status,
                createdAt: existing.createdAt,
                updatedAt: new Date().toISOString()
            };
            promos.value[index] = updatedPromo;
            saveToStorage();
        }
        loading.value = false;
    };

    const deletePromo = async (id: string) => {
        loading.value = true;
        await new Promise(resolve => setTimeout(resolve, 500));
        promos.value = promos.value.filter(p => p.id !== id);
        saveToStorage();
        loading.value = false;
    };

    const activePromos = computed(() => {
        return promos.value.filter(p => p.status === 'active');
    });

    return {
        promos,
        activePromos,
        loading,
        fetchPromos,
        addPromo,
        updatePromo,
        deletePromo
    };
}

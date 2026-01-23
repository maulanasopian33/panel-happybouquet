import { ref, computed } from 'vue';
import type { Material, MaterialInput, MaterialCategory } from '@/types/inventory';

// Mock Data
const mockMaterials: Material[] = [
  { id: 'MAT-001', name: 'Fresh Red Rose', category: 'flower', unit: 'stem', pricePerUnit: 5000, stock: 150, minStock: 50 },
  { id: 'MAT-002', name: 'White Lily', category: 'flower', unit: 'stem', pricePerUnit: 12000, stock: 40, minStock: 20 },
  { id: 'MAT-003', name: 'Premium Kraft Paper', category: 'wrapping', unit: 'sheet', pricePerUnit: 2500, stock: 200, minStock: 50 },
  { id: 'MAT-004', name: 'Satin Ribbon (Red)', category: 'ribbon', unit: 'meter', pricePerUnit: 500, stock: 50, minStock: 10 },
  { id: 'MAT-005', name: 'Floral Foam', category: 'tool', unit: 'block', pricePerUnit: 8000, stock: 25, minStock: 5 },
  { id: 'MAT-006', name: 'Baby Breath', category: 'flower', unit: 'bunch', pricePerUnit: 25000, stock: 15, minStock: 5 },
];

const STORAGE_KEY = 'happy_bouquet_inventory';

export function useInventory() {
  const materials = ref<Material[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  // Load from local storage or use mock
  const fetchMaterials = async () => {
    loading.value = true;
    error.value = null;
    try {
      await new Promise(resolve => setTimeout(resolve, 600)); // Simulate delay
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        materials.value = JSON.parse(stored);
      } else {
        materials.value = [...mockMaterials];
        saveToStorage();
      }
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  };

  const saveToStorage = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(materials.value));
  };

  const getMaterial = (id: string) => {
    return materials.value.find(m => m.id === id);
  };

  const addMaterial = async (input: MaterialInput) => {
    loading.value = true;
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      const newMaterial: Material = {
        ...input,
        id: `MAT-${Math.floor(Math.random() * 10000)}`,
        lastUpdated: new Date().toISOString(),
      };
      materials.value.push(newMaterial);
      saveToStorage();
    } catch (e: any) {
        error.value = e.message;
    } finally {
        loading.value = false;
    }
  };

  const updateMaterial = async (id: string, input: Partial<MaterialInput>) => {
    loading.value = true;
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
        const index = materials.value.findIndex(m => m.id === id);
        if (index !== -1) {
            materials.value[index] = { ...materials.value[index], ...input, lastUpdated: new Date().toISOString() };
            saveToStorage();
        }
    } catch (e: any) {
        error.value = e.message;
    } finally {
        loading.value = false;
    }
  };

  const deleteMaterial = async (id: string) => {
      loading.value = true;
      try {
        await new Promise(resolve => setTimeout(resolve, 500));
        materials.value = materials.value.filter(m => m.id !== id);
        saveToStorage();
      } catch (e: any) {
          error.value = e.message;
      } finally {
          loading.value = false;
      }
  };
  
  // Helpers
  const lowStockMaterials = computed(() => {
      return materials.value.filter(m => m.stock <= m.minStock);
  });

  return {
    materials,
    loading,
    error,
    lowStockMaterials,
    fetchMaterials,
    getMaterial,
    addMaterial,
    updateMaterial,
    deleteMaterial
  };
}

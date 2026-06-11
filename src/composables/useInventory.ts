import { ref, computed } from 'vue';
import type { Material, MaterialInput } from '@/types/inventory';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function useInventory() {
  const materials = ref<Material[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const fetchMaterials = async () => {
    loading.value = true;
    error.value = null;
    try {
      const response = await fetch(`${API_URL}/materials`, {
        headers: getHeaders()
      });
      const data = await response.json();
      if (data.status) {
        materials.value = data.data;
      } else {
        error.value = data.message;
      }
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  };

  const getMaterial = (id: string) => {
    return materials.value.find(m => m.id.toString() === id.toString());
  };

  const addMaterial = async (input: MaterialInput & { photo?: File }) => {
    loading.value = true;
    try {
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const formData = new FormData();
      formData.append('name', input.name);
      formData.append('category', input.category);
      formData.append('unit', input.unit);
      formData.append('pricePerUnit', input.pricePerUnit.toString());
      formData.append('stock', input.stock.toString());
      formData.append('minStock', input.minStock.toString());
      if (input.photo) {
        formData.append('photo', input.photo);
      }

      const response = await fetch(`${API_URL}/materials`, {
        method: 'POST',
        headers, // Do not set Content-Type for FormData
        body: formData
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      
      await fetchMaterials();
      return data.data;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    } finally {
      loading.value = false;
    }
  };

  const updateMaterial = async (id: string, input: Partial<MaterialInput> & { photo?: File }) => {
    loading.value = true;
    try {
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      let body: any;
      
      if (input.photo) {
        const formData = new FormData();
        if (input.name) formData.append('name', input.name);
        if (input.category) formData.append('category', input.category);
        if (input.unit) formData.append('unit', input.unit);
        if (input.pricePerUnit !== undefined) formData.append('pricePerUnit', input.pricePerUnit.toString());
        if (input.stock !== undefined) formData.append('stock', input.stock.toString());
        if (input.minStock !== undefined) formData.append('minStock', input.minStock.toString());
        formData.append('photo', input.photo);
        body = formData;
      } else {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(input);
      }

      const response = await fetch(`${API_URL}/materials/${id}`, {
        method: 'PUT',
        headers,
        body
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      
      await fetchMaterials();
      return data.data;
    } catch (e: any) {
      error.value = e.message;
      throw e;
    } finally {
      loading.value = false;
    }
  };

  const deleteMaterial = async (id: string) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/materials/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      
      await fetchMaterials();
    } catch (e: any) {
      error.value = e.message;
      throw e;
    } finally {
      loading.value = false;
    }
  };
  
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

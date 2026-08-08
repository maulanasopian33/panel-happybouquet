import { ref, computed } from 'vue';
import type { Material, MaterialInput } from '@/types/inventory';
import { apiFetch, apiJson } from '@/lib/apiFetch';

export function useInventory() {
  const materials = ref<Material[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const fetchMaterials = async () => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/materials');
      const data = await response.json();
      if (data.status) {
        materials.value = data.data.map((item: any) => ({
          ...item,
          pricePerUnit: item.price_per_unit,
          minStock: item.min_stock,
          photo: item.photo_url
        }));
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

  const addMaterial = async (input: Omit<MaterialInput, 'photo'> & { photo?: File }) => {
    loading.value = true;
    try {
      const formData = new FormData();
      formData.append('name', input.name);
      formData.append('category', input.category);
      formData.append('unit', input.unit);
      formData.append('price_per_unit', input.pricePerUnit.toString());
      formData.append('stock', input.stock.toString());
      formData.append('min_stock', input.minStock.toString());
      if (input.photo) {
        formData.append('photo', input.photo);
      }

      const response = await apiFetch('/materials', {
        method: 'POST',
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

  const updateMaterial = async (id: string, input: Omit<Partial<MaterialInput>, 'photo'> & { photo?: File | string }) => {
    loading.value = true;
    try {
      let body: any;

      if (input.photo && (input.photo as any) instanceof File) {
        const formData = new FormData();
        if (input.name) formData.append('name', input.name);
        if (input.category) formData.append('category', input.category);
        if (input.unit) formData.append('unit', input.unit);
        if (input.pricePerUnit !== undefined) formData.append('price_per_unit', input.pricePerUnit.toString());
        if (input.stock !== undefined) formData.append('stock', input.stock.toString());
        if (input.minStock !== undefined) formData.append('min_stock', input.minStock.toString());
        formData.append('photo', input.photo);
        body = formData;
      } else {
        const jsonBody: any = {};
        if (input.name) jsonBody.name = input.name;
        if (input.category) jsonBody.category = input.category;
        if (input.unit) jsonBody.unit = input.unit;
        if (input.pricePerUnit !== undefined) jsonBody.price_per_unit = input.pricePerUnit.toString();
        if (input.stock !== undefined) jsonBody.stock = input.stock.toString();
        if (input.minStock !== undefined) jsonBody.min_stock = input.minStock.toString();
        body = JSON.stringify(jsonBody);
      }

      const response = await apiFetch(`/materials/${id}`, {
        method: 'PUT',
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
      const response = await apiJson(`/materials/${id}`, {
        method: 'DELETE'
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

import { ref } from 'vue';
import type { Product, ProductInput } from '@/types/product';
import type { Material } from '@/types/inventory';
import { useOrderChannel } from '@/composables/useOrderChannel';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function useProduct() {
  const products = ref<Product[]>([]);
  const loading = ref(false);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const fetchProducts = async () => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/products`, {
        headers: getHeaders()
      });
      const data = await response.json();
      if (data.status) {
        products.value = data.data;
      }
    } catch (error) {
      console.error('Failed fetching products', error);
    } finally {
      loading.value = false;
    }
  };

  const fetchProductById = async (id: string | number) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        headers: getHeaders()
      });
      const data = await response.json();
      if (data.status) {
        return data.data as Product;
      }
      return null;
    } catch (error) {
      console.error(`Failed fetching product ${id}`, error);
      return null;
    } finally {
      loading.value = false;
    }
  };

  const addProduct = async (input: ProductInput) => {
    loading.value = true;
    try {
      // 1. Create Product
      let fetchOptions: RequestInit = {};
      
      if (input.photo) {
        const formData = new FormData();
        formData.append('name', input.name);
        formData.append('description', input.description);
        formData.append('price', input.sellingPrice.toString());
        if (input.categoryId) formData.append('category_id', input.categoryId.toString());
        formData.append('is_active', (input.status === 'active').toString());
        formData.append('type', input.type || 'ready');
        if (input.type === 'preorder' && input.preorder_duration) {
           formData.append('preorder_duration', input.preorder_duration.toString());
        }
        formData.append('photo', input.photo);
        
        const token = localStorage.getItem('token');
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        
        fetchOptions = {
          method: 'POST',
          headers, // FormData handles Content-Type
          body: formData
        };
      } else {
        fetchOptions = {
          method: 'POST',
          headers: getHeaders(),
          body: JSON.stringify({
            name: input.name,
            description: input.description,
            price: input.sellingPrice,
            category_id: input.categoryId,
            is_active: input.status === 'active',
            type: input.type || 'ready',
            preorder_duration: input.type === 'preorder' ? input.preorder_duration : undefined,
          })
        };
      }

      const prodRes = await fetch(`${API_URL}/products`, fetchOptions);
      const prodData = await prodRes.json();
      
      if (!prodData.status) throw new Error(prodData.message);
      
      const newProduct = prodData.data;

      // 2. Format & Submit Cost Templates (Recipe + Labor)
      const templates: any[] = [];
      
      // -- Materials --
      if (input.recipe && input.recipe.length > 0) {
          const matRes = await fetch(`${API_URL}/materials`, { headers: getHeaders() });
          const matData = await matRes.json();
          const materials: Material[] = matData.data || [];

          for (const item of input.recipe) {
              const mat = materials.find(m => m.id.toString() === item.materialId.toString());
              if (mat) {
                templates.push({
                   name: `${mat.name} x${item.quantity}`,
                   cost_type: 'material',
                   amount: mat.pricePerUnit * item.quantity
                });
              }
          }
      }
      
      // -- Labor --
      if (input.laborCost > 0) {
         templates.push({
            name: 'Labor / Service Fee',
            cost_type: 'labor',
            amount: input.laborCost
         });
      }

      if (templates.length > 0) {
         await fetch(`${API_URL}/products/${newProduct.id}/cost-templates`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(templates)
         });
      }

      // 3. Set Order Channels (if provided)
      if (input.channelEntries && input.channelEntries.length > 0) {
        const { setProductChannels } = useOrderChannel();
        await setProductChannels(newProduct.id, input.channelEntries);
      }

      await fetchProducts(); // Refresh list
      return newProduct;

    } catch (error) {
      console.error('Failed creating product', error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const getCostTemplates = async (id: number) => {
    loading.value = true;
    try {
      const response = await fetch(`${API_URL}/products/${id}/cost-templates`, {
        headers: getHeaders()
      });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (error) {
      console.error(`Failed fetching cost templates for product ${id}`, error);
      throw error;
    } finally {
      loading.value = false;
    }
  };

  const updateProduct = async (id: string, updates: Partial<ProductInput>) => {
    loading.value = true;
    try {
      let fetchOptions: RequestInit = {};
      
      if (updates.photo) {
        const formData = new FormData();
        if (updates.name) formData.append('name', updates.name);
        if (updates.description) formData.append('description', updates.description);
        if (updates.sellingPrice !== undefined) formData.append('price', updates.sellingPrice.toString());
        if (updates.categoryId !== undefined) formData.append('category_id', updates.categoryId.toString());
        if (updates.status) formData.append('is_active', (updates.status === 'active').toString());
        if (updates.type) formData.append('type', updates.type);
        if (updates.type === 'preorder' && updates.preorder_duration !== undefined) {
           formData.append('preorder_duration', updates.preorder_duration.toString());
        }
        formData.append('photo', updates.photo);
        
        const token = localStorage.getItem('token');
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        
        fetchOptions = {
          method: 'PUT',
          headers,
          body: formData
        };
      } else {
        fetchOptions = {
          method: 'PUT',
          headers: getHeaders(),
          body: JSON.stringify({
            name: updates.name,
            description: updates.description,
            price: updates.sellingPrice,
            category_id: updates.categoryId,
            is_active: updates.status === 'active',
            type: updates.type || 'ready',
            preorder_duration: updates.type === 'preorder' ? updates.preorder_duration : undefined,
          })
        };
      }

      await fetch(`${API_URL}/products/${id}`, fetchOptions);

      // 2. Update Cost Templates
      const templates: any[] = [];
      
      if (updates.recipe && updates.recipe.length > 0) {
          const matRes = await fetch(`${API_URL}/materials`, { headers: getHeaders() });
          const matData = await matRes.json();
          const materials: Material[] = matData.data || [];

          for (const item of updates.recipe) {
              const mat = materials.find((m: any) => m.id.toString() === item.materialId.toString());
              if (mat) {
                templates.push({
                   name: `${mat.name} x${item.quantity}`,
                   cost_type: 'material',
                   amount: mat.pricePerUnit * item.quantity
                });
              }
          }
      }
      
      if (updates.laborCost && updates.laborCost > 0) {
         templates.push({
            name: 'Labor / Service Fee',
            cost_type: 'labor',
            amount: updates.laborCost
         });
      }

      if (templates.length > 0) {
         await fetch(`${API_URL}/products/${id}/cost-templates`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify(templates)
         });
      }

      // 3. Update Order Channels (if provided)
      if (updates.channelEntries && updates.channelEntries.length > 0) {
        const { setProductChannels } = useOrderChannel();
        await setProductChannels(id, updates.channelEntries);
      }

      await fetchProducts();
    } catch (error) {
      console.error('Failed updating product', error);
    } finally {
      loading.value = false;
    }
  };

  /**
   * Calculates the Total Base Cost (Material Cost) given a recipe and current material prices.
   */
  const calculateBaseCost = (recipe: { materialId: string; quantity: number }[], materials: Material[]) => {
      return recipe.reduce((total, item) => {
          const mat = materials.find(m => m.id.toString() === item.materialId.toString());
          if (mat) {
              return total + (mat.pricePerUnit * item.quantity);
          }
          return total;
      }, 0);
  };

  const calculateHPP = (baseCost: number, laborCost: number) => {
      return baseCost + laborCost;
  };

  const deleteProduct = async (id: number | string) => {
      loading.value = true;
      try {
          const response = await fetch(`${API_URL}/products/${id}`, {
              method: 'DELETE',
              headers: getHeaders()
          });
          const data = await response.json();
          if (!data.status) throw new Error(data.message);
          await fetchProducts();
      } catch (error) {
          console.error('Failed deleting product', error);
          throw error;
      } finally {
          loading.value = false;
      }
  };

  return {
      products,
      loading,
      fetchProducts,
      fetchProductById,
      addProduct,
      updateProduct,
      deleteProduct,
      getCostTemplates,
      calculateBaseCost,
      calculateHPP
  };
}

import { ref } from 'vue';
import type { Product, ProductInput } from '@/types/product';
import type { Material } from '@/types/inventory';
import { useOrderChannel } from '@/composables/useOrderChannel';
import { apiFetch, apiJson } from '@/lib/apiFetch';

export function useProduct() {
  const products = ref<Product[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const fetchProducts = async () => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson('/products');
      const data = await response.json();
      if (data.status) {
        products.value = data.data;
      } else {
        error.value = data.message || 'Gagal memuat produk';
      }
    } catch (e: any) {
      error.value = e.message || 'Terjadi kesalahan saat memuat produk';
    } finally {
      loading.value = false;
    }
  };

  const fetchProductBySlug = async (slug: string) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/products/slug/${encodeURIComponent(slug)}`);
      const data = await response.json();
      if (data.status) {
        return data.data as Product;
      }
      error.value = data.message || 'Produk tidak ditemukan';
      return null;
    } catch (e: any) {
      error.value = e.message || 'Terjadi kesalahan saat memuat produk';
      return null;
    } finally {
      loading.value = false;
    }
  };

  const addProduct = async (input: ProductInput) => {
    loading.value = true;
    error.value = null;
    try {
      const productRes = await apiJson('/products', {
        method: 'POST',
        body: JSON.stringify({
          name: input.name,
          description: input.description || '',
          price: input.sellingPrice,
          category_id: input.categoryId,
          is_active: input.status === 'active',
          type: input.type || 'ready',
          preorder_duration: input.type === 'preorder' ? input.preorder_duration : undefined,
          photo_url: input.photo_url || undefined,
          gallery_urls: input.gallery_urls || [],
          variants: input.variants || null,
          specifications: input.specifications || null,
          stock: input.stock !== undefined ? input.stock : 20,
          rating: input.rating !== undefined ? input.rating : 4.9,
          review_count: input.review_count !== undefined ? input.review_count : 0,
        })
      });
      const prodData = await productRes.json();

      if (!prodData.status) throw new Error(prodData.message);
      const newProduct = prodData.data;

      // Submit cost templates (recipe + labor)
      const templates: any[] = [];

      if (input.recipe && input.recipe.length > 0) {
        const matRes = await apiJson('/materials');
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

      if (input.laborCost && input.laborCost > 0) {
        templates.push({
          name: 'Biaya Jasa',
          cost_type: 'labor',
          amount: input.laborCost
        });
      }

      if (templates.length > 0) {
        await apiJson(`/products/${newProduct.id}/cost-templates`, {
          method: 'POST',
          body: JSON.stringify(templates)
        });
      }

      // Set order channels
      if (input.channelEntries && input.channelEntries.length > 0) {
        const { setProductChannels } = useOrderChannel();
        await setProductChannels(newProduct.id, input.channelEntries);
      }

      await fetchProducts();
      return newProduct;

    } catch (e: any) {
      error.value = e.message || 'Gagal menambahkan produk';
      throw e;
    } finally {
      loading.value = false;
    }
  };

  const updateProduct = async (id: string, updates: Partial<ProductInput>) => {
    loading.value = true;
    error.value = null;
    try {
      const res = await apiJson(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: updates.name,
          description: updates.description,
          price: updates.sellingPrice,
          category_id: updates.categoryId,
          is_active: updates.status === 'active',
          type: updates.type || 'ready',
          preorder_duration: updates.type === 'preorder' ? updates.preorder_duration : undefined,
          photo_url: updates.photo_url || undefined,
          gallery_urls: updates.gallery_urls,
          variants: updates.variants,
          specifications: updates.specifications,
          stock: updates.stock,
          rating: updates.rating,
          review_count: updates.review_count,
        })
      });
      const updated = await res.json();
      if (!updated.status) throw new Error(updated.message);

      // Update cost templates
      const templates: any[] = [];

      if (updates.recipe && updates.recipe.length > 0) {
        const matRes = await apiJson('/materials');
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
          name: 'Biaya Jasa',
          cost_type: 'labor',
          amount: updates.laborCost
        });
      }

      if (templates.length > 0) {
        await apiJson(`/products/${id}/cost-templates`, {
          method: 'POST',
          body: JSON.stringify(templates)
        });
      }

      // Update order channels
      if (updates.channelEntries && updates.channelEntries.length > 0) {
        const { setProductChannels } = useOrderChannel();
        await setProductChannels(id, updates.channelEntries);
      }

      await fetchProducts();
      return updated.data as Product;
    } catch (e: any) {
      error.value = e.message || 'Gagal mengupdate produk';
      throw e;
    } finally {
      loading.value = false;
    }
  };

  const deleteProduct = async (id: number | string) => {
    loading.value = true;
    error.value = null;
    try {
      const response = await apiJson(`/products/${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      await fetchProducts();
    } catch (e: any) {
      error.value = e.message || 'Gagal menghapus produk';
      throw e;
    } finally {
      loading.value = false;
    }
  };

  const bulkDeleteProducts = async (ids: (number | string)[]) => {
    if (ids.length === 0) return;
    loading.value = true;
    error.value = null;
    try {
      // Delete sequentially to avoid overwhelming the server
      const results = [];
      for (const id of ids) {
        try {
          const response = await apiJson(`/products/${id}`, { method: 'DELETE' });
          const data = await response.json();
          results.push({ id, success: data.status, message: data.message });
        } catch (e: any) {
          results.push({ id, success: false, message: e.message });
        }
      }

      const failed = results.filter(r => !r.success);
      if (failed.length > 0) {
        error.value = `Gagal menghapus ${failed.length} produk: ${failed[0]?.message || 'Unknown error'}`;
      }

      await fetchProducts();
      return results;
    } catch (e: any) {
      error.value = e.message || 'Gagal menghapus produk';
      throw e;
    } finally {
      loading.value = false;
    }
  };

  const getCostTemplates = async (id: number) => {
    try {
      const response = await apiJson(`/products/${id}/cost-templates`);
      const data = await response.json();
      if (!data.status) throw new Error(data.message);
      return data.data;
    } catch (e: any) {
      console.error(`Failed fetching cost templates for product ${id}`, e);
      throw e;
    }
  };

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

  return {
    products,
    loading,
    error,
    fetchProducts,
    fetchProductBySlug,
    addProduct,
    updateProduct,
    deleteProduct,
    bulkDeleteProducts,
    getCostTemplates,
    calculateBaseCost,
    calculateHPP
  };
}

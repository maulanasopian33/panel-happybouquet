import { ref } from 'vue';
import type { Product, ProductInput } from '@/types/product';
import type { Material } from '@/types/inventory';

// Mock Products
const mockProducts: Product[] = [
  {
    id: 'PROD-001',
    name: 'Rose Deluxe Bouquet',
    description: 'A beautiful bouquet of 10 red roses with premium wrapping.',
    images: ['https://images.unsplash.com/photo-1563241527-94541ec608d4?w=800&auto=format&fit=crop'],
    category: 'bouquet',
    baseCost: 75000,
    laborCost: 50000,
    sellingPrice: 175000,
    stock: 5,
    status: 'active',
    recipe: [
        { materialId: 'MAT-001', quantity: 10 }, // 10 Roses
        { materialId: 'MAT-003', quantity: 3 },  // 3 Sheets
        { materialId: 'MAT-004', quantity: 2 },  // 2m Ribbon
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

const STORAGE_KEY = 'happy_bouquet_products';

export function useProduct() {
  const products = ref<Product[]>([]);
  const loading = ref(false);

  const fetchProducts = async () => {
      // Simulate fetch
      loading.value = true;
       await new Promise(resolve => setTimeout(resolve, 600));
       const stored = localStorage.getItem(STORAGE_KEY);
       if(stored) {
           products.value = JSON.parse(stored);
       } else {
           products.value = [...mockProducts];
           saveToStorage();
       }
       loading.value = false;
  };

  const saveToStorage = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products.value));
  };

  const addProduct = async (input: ProductInput) => {
      loading.value = true;
      await new Promise(resolve => setTimeout(resolve, 800));
      const newProduct: Product = {
          ...input,
          id: `PROD-${Math.floor(Math.random() * 10000)}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
      };
      products.value.push(newProduct);
      saveToStorage();
      loading.value = false;
      return newProduct;
  };

  const updateProduct = async (id: string, updates: Partial<ProductInput>) => {
      loading.value = true;
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const index = products.value.findIndex(p => p.id === id);
      if (index !== -1) {
          const existing = products.value[index];
          // Merge updates
          const updated: Product = {
              ...existing,
              ...updates,
              updatedAt: new Date().toISOString()
          };
          products.value[index] = updated;
          saveToStorage();
      }
      loading.value = false;
  };

  /**
   * Calculates the Total Base Cost (Material Cost) given a recipe and current material prices.
   */
  const calculateBaseCost = (recipe: { materialId: string; quantity: number }[], materials: Material[]) => {
      return recipe.reduce((total, item) => {
          const mat = materials.find(m => m.id === item.materialId);
          if (mat) {
              return total + (mat.pricePerUnit * item.quantity);
          }
          return total;
      }, 0);
  };

    /**
   * Calculates Suggested Selling Price.
   * Logic: (Base Cost + Labor) + Margin%? Or just manual?
   * For now, helper to sum base + labor.
   */
  const calculateHPP = (baseCost: number, laborCost: number) => {
      return baseCost + laborCost;
  };

  return {
      products,
      loading,
      fetchProducts,
      addProduct,
      updateProduct,
      calculateBaseCost,
      calculateHPP
  };
}

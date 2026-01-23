export type ProductCategory = 'bouquet' | 'box' | 'standing' | 'custom';
export type ProductStatus = 'active' | 'draft' | 'archived';

export interface RecipeItem {
  materialId: string;
  quantity: number;
}

export interface Product {
    id: string;
    name: string;
    description: string;
    images: string[];
    category: ProductCategory;
    baseCost: number; // Calculated from recipe
    laborCost: number; // Jasa
    sellingPrice: number;
    stock: number;
    recipe: RecipeItem[];
    status: ProductStatus;
    createdAt: string;
    updatedAt: string;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

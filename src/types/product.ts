import type { OrderChannel, ProductChannelEntry } from './orderChannel';

export type ProductCategory = 'bouquet' | 'box' | 'standing' | 'custom';
export type ProductStatus = 'active' | 'draft' | 'archived';
export type ProductType = 'ready' | 'preorder';

export interface RecipeItem {
  materialId: string;
  quantity: number;
}

export interface Product {
    id: string;
    name: string;
    slug?: string;
    description: string;
    images?: string[]; // Keep for future-proofing
    photo_url?: string; // Backend field
    category?: ProductCategory | any;
    categoryId?: number;
    categoryData?: any;
    type?: ProductType;
    preorder_duration?: number;
    orderChannels?: OrderChannel[];
    baseCost?: number;
    laborCost?: number;
    sellingPrice?: number;
    price?: number | string; // Backend field
    stock: number;
    recipe?: RecipeItem[];
    status?: ProductStatus;
    is_active?: boolean; // Backend field
    createdAt: string;
    updatedAt: string;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'categoryData' | 'orderChannels'> & {
    categoryId?: number;
    sellingPrice: number; // Required for form logic
    laborCost: number; // Required for form logic
    baseCost: number; // Required for form logic
    type: ProductType;
    preorder_duration?: number;
    channelEntries?: ProductChannelEntry[]; // [{ channel_id, store_url? }]
    photo?: File; // For image upload
};

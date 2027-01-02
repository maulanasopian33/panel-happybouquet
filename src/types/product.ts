import type { OrderChannel, ProductChannelEntry } from './orderChannel';

export type ProductCategory = 'bouquet' | 'box' | 'standing' | 'custom';
export type ProductStatus = 'active' | 'draft' | 'archived' | 'inactive';
export type ProductType = 'ready' | 'preorder';

export interface RecipeItem {
  materialId: string;
  quantity: number;
}

export interface Product {
    id: string | number;
    name: string;
    slug?: string;
    sku?:string;
    revision?:number;
    image_alts?:Record<string,string>;
    seo?:Partial<import('@/lib/productEditor').ProductSeo>;
    warning?:string;
    description: string;
    images?: string[];
    photo_url?: string;
    gallery_urls?: string[];
    variants?: any;
    specifications?: any;
    stock: number;
    rating?: number;
    review_count?: number;
    category?: ProductCategory | { id: number; name: string; slug?: string } | any;
    category_id?: number; // Backend snake_case field
    categoryId?: number;
    categoryData?: any;
    type?: ProductType;
    preorder_duration?: number;
    orderChannels?: OrderChannel[];
    costTemplates?: any[];
    baseCost?: number;
    laborCost?: number;
    sellingPrice?: number;
    price?: number;
    recipe?: RecipeItem[];
    status?: ProductStatus;
    is_active?: boolean;
    gbp_posted?: boolean;
    gbp_posted_at?: string;
    gbp_post_name?: string;
    gbp_location?: string;
    createdAt: string;
    updatedAt: string;
}

export type ProductInput = {
    name: string;
    description?: string;
    sellingPrice: number;
    categoryId?: number | null;
    status?: ProductStatus;
    type: ProductType;
    preorder_duration?: number;
    laborCost?: number;
    baseCost?: number;
    recipe?: RecipeItem[];
    channelEntries?: ProductChannelEntry[];
    photo_url?: string | null;
    gallery_urls?: string[];
    variants?: any;
    specifications?: any;
    stock?: number;
    rating?: number;
    review_count?: number;
};

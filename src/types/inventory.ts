export type MaterialCategory = 'flower' | 'wrapping' | 'ribbon' | 'accessory' | 'tool';

export interface Material {
  id: string;
  name: string;
  category: MaterialCategory;
  unit: string;
  pricePerUnit: number;
  stock: number;
  minStock: number;
  lastUpdated?: string;
  photo?: string;
}

export type MaterialInput = Omit<Material, 'id' | 'lastUpdated'>;

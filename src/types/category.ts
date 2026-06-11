export interface Category {
    id: number;
    name: string;
    icon?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface CategoryInput {
    name: string;
    icon?: string;
}

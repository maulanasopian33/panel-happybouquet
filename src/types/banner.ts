export interface HeroBanner {
    id: number;
    imageUrl: string;
    title?: string;
    link?: string;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface BannerInput {
    imageUrl: string;
    title?: string;
    link?: string;
    order: number;
}

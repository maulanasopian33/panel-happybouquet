export interface OrderChannel {
  id: number;
  name: string;
  icon_url?: string;
  is_active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderChannelInput {
  name: string;
  icon_url?: string;
  is_active?: boolean;
}

export interface ProductChannelEntry {
  channel_id: number;
  store_url?: string;
}

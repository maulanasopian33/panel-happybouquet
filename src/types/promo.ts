export type PromoType = 'percentage' | 'fixed_amount';
export type PromoStatus = 'active' | 'inactive' | 'scheduled' | 'expired';

export interface Promo {
  id: string;
  name: string; // e.g. "Flash Sale", "Lebaran Discount"
  code: string; // e.g. "FLASH50"
  type: PromoType;
  value: number; // e.g. 10 (for 10%) or 50000 (for Rp 50.000)
  minOrderAmount?: number;
  startDate: string;
  endDate: string;
  status: PromoStatus;
  createdAt: string;
  updatedAt: string;
}

export type PromoInput = Omit<Promo, 'id' | 'createdAt' | 'updatedAt'>;

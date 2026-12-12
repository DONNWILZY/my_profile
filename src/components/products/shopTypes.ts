export const CURRENCY = 'NGN';

export type TrackItem = {
  id: string;
  name: string;
  price: number;
  quantity?: number;
  category?: string;
  brand?: string;
  variant?: string;
};

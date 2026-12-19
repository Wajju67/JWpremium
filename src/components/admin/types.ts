import type { ProductCategory, StockStatus } from '../../types';

export type AdminTab = 'inventory' | 'orders' | 'payments' | 'arrange' | 'hero' | 'announcement';

export interface ProductFormState {
  id: string;
  name: string;
  category: ProductCategory;
  badge: string;
  price: string;
  variantPrices: Record<string, string>;
  stockStatus: StockStatus;
  stockCount: string;
  subtitle: string;
  variantLabel: string;
  variants: string;
  imagesText: string;
  description: string;
  highlightsText: string;
  sortOrder: number;
}

export function createEmptyProductForm(sortOrder: number): ProductFormState {
  return {
    id: '',
    name: '',
    category: 'jackets',
    badge: '',
    price: '',
    variantPrices: {},
    stockStatus: 'in_stock',
    stockCount: '12',
    subtitle: '',
    variantLabel: 'Select Size',
    variants: 'S, M, L, XL',
    imagesText: 'images/jw-jacket-1.webp',
    description: '',
    highlightsText: '',
    sortOrder,
  };
}

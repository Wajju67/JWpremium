export type ProductCategory = 'jackets' | 'watches';
export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type OrderStatus = 'placed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'upi' | 'cod';
export type PaymentStatus =
  | 'pending_verification'
  | 'paid'
  | 'cod_pending'
  | 'failed'
  | 'refunded';
export type HeroCategory = 'all' | 'jackets' | 'watches';
export type RouteView = 'store' | 'account' | 'profile' | 'admin';
export type ColorSchemePreference = 'system' | 'light' | 'dark';
export type PolicyTopic = 'shipping' | 'warranty' | 'materials' | 'returns';

export interface Product {
  id: string;
  category: ProductCategory;
  categoryLabel: string;
  badge: string;
  name: string;
  subtitle: string;
  price: number;
  variantPrices?: Record<string, number>;
  stockStatus: StockStatus;
  stockCount: number;
  image: string;
  images: string[];
  variants: string[];
  variantLabel: string;
  description: string;
  highlights: string[];
  sortOrder: number;
  createdMillis?: number;
}

export interface Pairing {
  id: string;
  tag: string;
  title: string;
  description: string;
  productIds: [string, string];
  bundlePrice: number;
  originalPrice: number;
}

export interface CartItem {
  id: string;
  variant: string;
  qty: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface SavedAddress extends ShippingAddress {
  id: string;
  label: string;
  isDefault: boolean;
}

export interface OrderItem {
  id: string;
  name: string;
  variant: string;
  qty: number;
  unitPrice: number;
}

export interface OrderRecord {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
  subtotal: number;
  currency: 'INR';
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paymentUtr?: string;
  paymentUpiId?: string;
  codFee?: number;
  createdMillis: number;
}

export interface PaymentSettings {
  upiEnabled: boolean;
  upiId: string;
  upiPayeeName: string;
  upiNote: string;
  codEnabled: boolean;
  codFee: number;
  codMaxAmount: number;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  primaryCtaLabel: string;
  primaryCtaCategory: HeroCategory;
  secondaryCtaLabel: string;
  secondaryCtaCategory: HeroCategory;
}

export interface HeroContent extends Omit<HeroSlide, 'id'> {
  banners?: HeroSlide[];
  autoRotateSeconds?: number;
}

export interface AnnouncementContent {
  text: string;
  backgroundColor: string;
  textColor: string;
  visible: boolean;
}

export interface AdminAccessStatus {
  isAdmin: boolean;
  reason: 'ok' | 'not-signed-in' | 'missing-admin-doc' | 'rules-not-published' | 'error';
  message?: string;
}

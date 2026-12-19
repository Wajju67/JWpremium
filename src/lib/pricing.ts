import type { CartItem, Pairing, Product } from '../types';

export interface AppliedPairingDiscount {
  id: string;
  title: string;
  pairs: number;
  discount: number;
}

export interface BagTotals {
  itemsSubtotal: number;
  bundleDiscount: number;
  appliedPairings: AppliedPairingDiscount[];
  total: number;
}

export function clampString(value: unknown, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

export function getVariantPrice(product: Product, variant?: string): number {
  const base = Number(product.price || 0);
  if (
    variant &&
    product.variantPrices &&
    Object.prototype.hasOwnProperty.call(product.variantPrices, variant)
  ) {
    const custom = Number(product.variantPrices[variant]);
    if (Number.isFinite(custom) && custom >= 0) {
      return custom;
    }
  }
  return base;
}

export function calculateBagTotals(
  cart: CartItem[],
  products: Product[],
  pairings: Pairing[]
): BagTotals {
  let itemsSubtotal = 0;
  const qtyByProduct = new Map<string, number>();

  for (const entry of cart) {
    const product = products.find((p) => p.id === entry.id);
    if (!product) continue;
    const qty = Math.max(1, Math.floor(entry.qty));
    itemsSubtotal += getVariantPrice(product, entry.variant) * qty;
    qtyByProduct.set(product.id, (qtyByProduct.get(product.id) || 0) + qty);
  }

  let rawDiscount = 0;
  const appliedPairings: AppliedPairingDiscount[] = [];

  for (const pairing of pairings) {
    const [idA, idB] = pairing.productIds;
    const qtyA = qtyByProduct.get(idA) || 0;
    const qtyB = qtyByProduct.get(idB) || 0;
    const pairs = Math.min(qtyA, qtyB);
    const discountPerPair = Math.max(0, pairing.originalPrice - pairing.bundlePrice);
    if (pairs > 0 && discountPerPair > 0) {
      const discount = pairs * discountPerPair;
      rawDiscount += discount;
      appliedPairings.push({
        id: pairing.id,
        title: pairing.title,
        pairs,
        discount,
      });
      qtyByProduct.set(idA, qtyA - pairs);
      qtyByProduct.set(idB, qtyB - pairs);
    }
  }

  const maxSafeDiscount = itemsSubtotal > 1 ? itemsSubtotal - 1 : 0;
  const bundleDiscount = Math.min(rawDiscount, maxSafeDiscount);
  const total = Math.max(0, itemsSubtotal - bundleDiscount);

  return {
    itemsSubtotal,
    bundleDiscount,
    appliedPairings,
    total,
  };
}

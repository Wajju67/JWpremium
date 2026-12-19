import type { CartItem, Product } from '../types';

export type CartAppendOutcome =
  | { status: 'added'; chosen: string }
  | { status: 'out_of_stock' }
  | { status: 'capped'; maxStock: number };

export type CartQtyOutcome =
  | { status: 'updated'; cart: CartItem[] }
  | { status: 'removed_orphan'; cart: CartItem[] }
  | { status: 'out_of_stock'; productName: string }
  | { status: 'capped'; productName: string; maxStock: number; cart?: CartItem[] }
  | { status: 'noop' };

export function getEffectiveMaxStock(product: Product): number {
  return Math.min(99, Math.max(0, Math.floor(Number(product.stockCount || 0))));
}

/**
 * Append one unit of `product` (or increment existing variant line) to a mutable cart draft
 * while enforcing stockStatus and combined per-product stockCount caps.
 */
export function tryAppendToCartDraft(
  draft: CartItem[],
  product: Product,
  variant?: string
): CartAppendOutcome {
  const maxStock = getEffectiveMaxStock(product);
  if (product.stockStatus === 'out_of_stock' || maxStock <= 0) {
    return { status: 'out_of_stock' };
  }
  const chosen = variant || product.variants[0] || 'Standard';
  const totalProductQty = draft
    .filter((e) => e.id === product.id)
    .reduce((sum, e) => sum + e.qty, 0);
  if (totalProductQty >= maxStock) {
    return { status: 'capped', maxStock };
  }
  const existing = draft.find((e) => e.id === product.id && e.variant === chosen);
  if (existing) {
    existing.qty += 1;
  } else {
    draft.push({ id: product.id, variant: chosen, qty: 1 });
  }
  return { status: 'added', chosen };
}

/**
 * Apply a quantity delta to `cart[index]` immutably, removing lines at <= 0 or missing products,
 * and enforcing total per-product stockCount caps across variants.
 */
export function applyCartQtyDelta(
  cart: CartItem[],
  index: number,
  delta: number,
  products: Product[]
): CartQtyOutcome {
  const next = cart.map((item) => ({ ...item }));
  const item = next[index];
  if (!item) return { status: 'noop' };

  if (delta > 0) {
    const product = products.find((p) => p.id === item.id);
    if (!product) {
      next.splice(index, 1);
      return { status: 'removed_orphan', cart: next };
    }
    const maxStock = getEffectiveMaxStock(product);
    if (product.stockStatus === 'out_of_stock' || maxStock <= 0) {
      return { status: 'out_of_stock', productName: product.name };
    }
    const otherVariantsQty = next.reduce(
      (sum, e, idx) => (idx !== index && e.id === item.id ? sum + e.qty : sum),
      0
    );
    const allowedForLine = Math.max(0, maxStock - otherVariantsQty);
    if (item.qty >= allowedForLine) {
      if (item.qty > allowedForLine && allowedForLine > 0) {
        item.qty = allowedForLine;
        return { status: 'capped', productName: product.name, maxStock, cart: next };
      }
      return { status: 'capped', productName: product.name, maxStock };
    }
    item.qty = Math.min(allowedForLine, item.qty + delta);
  } else {
    item.qty += delta;
    if (item.qty <= 0) {
      next.splice(index, 1);
    }
  }

  return { status: 'updated', cart: next };
}

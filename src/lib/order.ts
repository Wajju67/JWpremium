import type { CartItem, OrderItem, Pairing, Product, StockStatus } from '../types';
import { calculateBagTotals, clampString, getVariantPrice } from './pricing';

export interface RequestedOrderLine {
  id: string;
  variant: string;
  qty: number;
}

export interface ProductStockUpdate {
  id: string;
  stockCount: number;
  stockStatus: StockStatus;
}

export interface AuthoritativeOrderResult {
  items: OrderItem[];
  subtotal: number;
  stockUpdates: ProductStockUpdate[];
}

export interface BuildOrderOptions {
  expectedSubtotal?: number;
  deductStock?: boolean;
}

/**
 * Validate requested cart lines against authoritative catalog products, verify
 * variant membership and combined stock availability, and recalculate item
 * names, unit prices (with variant pricing), pairing discounts, and subtotal.
 */
export function buildAuthoritativeOrder(
  requestedLines: RequestedOrderLine[],
  catalogById: Map<string, Product>,
  pairings: Pairing[],
  options: BuildOrderOptions = {}
): AuthoritativeOrderResult {
  const { expectedSubtotal, deductStock = true } = options;

  const normalizedLines = (Array.isArray(requestedLines) ? requestedLines : [])
    .filter((entry) => entry && typeof entry.id === 'string')
    .slice(0, 50)
    .map((entry) => {
      const id = clampString(entry.id, 80);
      const rawQty = Number(entry.qty);
      const qty =
        Number.isFinite(rawQty) && rawQty >= 1
          ? Math.min(99, Math.floor(rawQty))
          : 0;
      const variant = clampString(entry.variant, 60) || 'Standard';
      return { id, variant, qty };
    })
    .filter((entry) => entry.id.length > 0 && entry.qty > 0);

  if (normalizedLines.length === 0) {
    throw new Error(
      'Your shopping bag is empty. Please add at least one item before placing an order.'
    );
  }

  const requestedQtyByProduct = new Map<string, number>();
  const authoritativeItems: OrderItem[] = [];

  for (const line of normalizedLines) {
    const product = catalogById.get(line.id);
    if (!product) {
      throw new Error('One or more items in your bag are no longer available in the catalog.');
    }

    const validVariants =
      Array.isArray(product.variants) && product.variants.length > 0
        ? product.variants
        : ['Standard'];
    if (!validVariants.includes(line.variant)) {
      throw new Error(
        `Selected option "${line.variant}" is no longer available for "${product.name}".`
      );
    }

    const unitPrice = Math.min(
      10000000,
      Math.max(0, Math.round(getVariantPrice(product, line.variant) * 100) / 100)
    );
    const name = clampString(product.name, 120) || product.id;

    authoritativeItems.push({
      id: product.id,
      name,
      variant: line.variant,
      qty: line.qty,
      unitPrice,
    });

    requestedQtyByProduct.set(
      product.id,
      (requestedQtyByProduct.get(product.id) || 0) + line.qty
    );
  }

  const stockUpdates: ProductStockUpdate[] = [];
  for (const [productId, totalQty] of requestedQtyByProduct.entries()) {
    const product = catalogById.get(productId);
    if (!product) continue;

    const currentStock = Math.max(0, Math.floor(Number(product.stockCount ?? 0)));
    const currentStatus = product.stockStatus;

    if (currentStatus === 'out_of_stock' || currentStock <= 0) {
      throw new Error(`"${product.name}" is currently out of stock.`);
    }
    if (totalQty > currentStock) {
      throw new Error(
        `Only ${currentStock} unit${currentStock === 1 ? '' : 's'} of "${product.name}" left in stock.`
      );
    }

    if (deductStock) {
      const nextStock = currentStock - totalQty;
      const nextStatus: StockStatus =
        nextStock <= 0
          ? 'out_of_stock'
          : nextStock <= 3
            ? 'low_stock'
            : currentStatus === 'low_stock'
              ? 'low_stock'
              : 'in_stock';
      stockUpdates.push({
        id: product.id,
        stockCount: nextStock,
        stockStatus: nextStatus,
      });
    }
  }

  const cartForTotals: CartItem[] = authoritativeItems.map((item) => ({
    id: item.id,
    variant: item.variant,
    qty: item.qty,
  }));
  const totals = calculateBagTotals(
    cartForTotals,
    Array.from(catalogById.values()),
    pairings
  );
  const subtotal = Math.round(totals.total * 100) / 100;

  if (!Number.isFinite(subtotal) || subtotal <= 0 || subtotal > 100000000) {
    throw new Error('Order total must be between ₹1 and ₹10,00,00,000.');
  }

  if (
    expectedSubtotal !== undefined &&
    Number.isFinite(expectedSubtotal) &&
    Math.abs(subtotal - expectedSubtotal) > 0.01
  ) {
    throw new Error(
      'Catalog pricing changed while you were checking out. Please review your bag and try again.'
    );
  }

  return {
    items: authoritativeItems,
    subtotal,
    stockUpdates,
  };
}

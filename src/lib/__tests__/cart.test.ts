import { describe, expect, it } from 'vitest';
import { STARTER_PRODUCTS } from '../../data/starterProducts';
import type { CartItem, Product } from '../../types';
import { applyCartQtyDelta, tryAppendToCartDraft } from '../cart';

describe('tryAppendToCartDraft', () => {
  it('adds distinct items sequentially to the same draft without dropping earlier items', () => {
    const draft: CartItem[] = [];
    const r1 = tryAppendToCartDraft(draft, STARTER_PRODUCTS[0]);
    const r2 = tryAppendToCartDraft(draft, STARTER_PRODUCTS[1]);

    expect(r1).toEqual({ status: 'added', chosen: 'S' });
    expect(r2).toEqual({ status: 'added', chosen: '40mm · Steel' });
    expect(draft).toHaveLength(2);
  });

  it('blocks out-of-stock products and enforces stockCount across variants', () => {
    const lowStock: Product = {
      ...STARTER_PRODUCTS[0],
      stockStatus: 'low_stock',
      stockCount: 2,
    };
    const soldOut: Product = {
      ...STARTER_PRODUCTS[0],
      stockStatus: 'out_of_stock',
      stockCount: 5,
    };

    expect(tryAppendToCartDraft([], soldOut)).toEqual({ status: 'out_of_stock' });

    const draft: CartItem[] = [];
    expect(tryAppendToCartDraft(draft, lowStock, 'S').status).toBe('added');
    expect(tryAppendToCartDraft(draft, lowStock, 'M').status).toBe('added');
    expect(tryAppendToCartDraft(draft, lowStock, 'L')).toEqual({
      status: 'capped',
      maxStock: 2,
    });
  });
});

describe('applyCartQtyDelta', () => {
  it('increments, decrements, removes at zero, and removes orphaned products', () => {
    const limited: Product = {
      ...STARTER_PRODUCTS[0],
      id: 'limited-jacket',
      stockStatus: 'low_stock',
      stockCount: 2,
    };
    const initial: CartItem[] = [{ id: 'limited-jacket', variant: 'M', qty: 1 }];

    const inc = applyCartQtyDelta(initial, 0, 1, [limited]);
    expect(inc).toEqual({
      status: 'updated',
      cart: [{ id: 'limited-jacket', variant: 'M', qty: 2 }],
    });

    const capped = applyCartQtyDelta(
      [{ id: 'limited-jacket', variant: 'M', qty: 2 }],
      0,
      1,
      [limited]
    );
    expect(capped).toEqual({
      status: 'capped',
      productName: limited.name,
      maxStock: 2,
    });

    const removed = applyCartQtyDelta(initial, 0, -1, [limited]);
    expect(removed).toEqual({ status: 'updated', cart: [] });

    const orphan = applyCartQtyDelta(
      [{ id: 'deleted-id', variant: 'S', qty: 1 }],
      0,
      1,
      [limited]
    );
    expect(orphan).toEqual({ status: 'removed_orphan', cart: [] });
  });
});

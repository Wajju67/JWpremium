import { describe, expect, it } from 'vitest';
import { PAIRINGS, STARTER_PRODUCTS } from '../../data/starterProducts';
import type { Product } from '../../types';
import { buildAuthoritativeOrder } from '../order';

describe('buildAuthoritativeOrder', () => {
  it('recalculates names, variant prices, pairing discounts, and stock updates from catalog data', () => {
    const customJacket: Product = {
      ...STARTER_PRODUCTS[0],
      name: 'Noir Atelier Moto Jacket',
      price: 16800,
      variantPrices: { XL: 18200 },
      stockCount: 5,
    };
    const watch: Product = {
      ...STARTER_PRODUCTS[1],
      stockCount: 4,
    };
    const catalog = new Map<string, Product>([
      [customJacket.id, customJacket],
      [watch.id, watch],
    ]);

    const result = buildAuthoritativeOrder(
      [
        { id: customJacket.id, variant: 'XL', qty: 1 },
        { id: watch.id, variant: '40mm · Steel', qty: 1 },
      ],
      catalog,
      PAIRINGS
    );

    expect(result.items).toEqual([
      {
        id: customJacket.id,
        name: 'Noir Atelier Moto Jacket',
        variant: 'XL',
        qty: 1,
        unitPrice: 18200,
      },
      {
        id: watch.id,
        name: watch.name,
        variant: '40mm · Steel',
        qty: 1,
        unitPrice: 21600,
      },
    ]);
    // 18200 + 21600 = 39800 minus 2800 pairing discount = 37000
    expect(result.subtotal).toBe(37000);
    expect(result.stockUpdates).toEqual([
      { id: customJacket.id, stockCount: 4, stockStatus: 'in_stock' },
      { id: watch.id, stockCount: 3, stockStatus: 'low_stock' },
    ]);
  });

  it('rejects unknown products, invalid variants, stale expectedSubtotal, and insufficient combined stock', () => {
    const limited: Product = {
      ...STARTER_PRODUCTS[0],
      stockCount: 2,
      stockStatus: 'low_stock',
    };
    const catalog = new Map<string, Product>([[limited.id, limited]]);

    expect(() =>
      buildAuthoritativeOrder([{ id: 'missing-id', variant: 'S', qty: 1 }], catalog, PAIRINGS)
    ).toThrow(/no longer available/);

    expect(() =>
      buildAuthoritativeOrder([{ id: limited.id, variant: 'XXXL', qty: 1 }], catalog, PAIRINGS)
    ).toThrow(/Selected option/);

    expect(() =>
      buildAuthoritativeOrder(
        [
          { id: limited.id, variant: 'S', qty: 1 },
          { id: limited.id, variant: 'M', qty: 2 },
        ],
        catalog,
        PAIRINGS
      )
    ).toThrow(/Only 2 units/);

    expect(() =>
      buildAuthoritativeOrder(
        [{ id: limited.id, variant: 'S', qty: 1 }],
        catalog,
        PAIRINGS,
        { expectedSubtotal: 1 }
      )
    ).toThrow(/Catalog pricing changed/);
  });
});

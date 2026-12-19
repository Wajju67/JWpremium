import { describe, expect, it } from 'vitest';
import { PAIRINGS, STARTER_PRODUCTS } from '../../data/starterProducts';
import type { CartItem, Product } from '../../types';
import {
  calculateBagTotals,
  clampString,
  getProductPriceRange,
  getVariantPrice,
  parseImageList,
  sanitizeImageSource,
  slugify,
} from '../format';

describe('getVariantPrice & getProductPriceRange', () => {
  const sample: Product = {
    ...STARTER_PRODUCTS[0],
    price: 15000,
    variants: ['S', 'M', 'XL'],
    variantPrices: { XL: 16500 },
  };

  it('returns custom variant price when present and base price otherwise', () => {
    expect(getVariantPrice(sample, 'S')).toBe(15000);
    expect(getVariantPrice(sample, 'XL')).toBe(16500);
    expect(getVariantPrice(sample, 'Missing')).toBe(15000);
  });

  it('computes min, max, and hasRange across variants', () => {
    expect(getProductPriceRange(sample)).toEqual({
      min: 15000,
      max: 16500,
      hasRange: true,
    });
    expect(getProductPriceRange(STARTER_PRODUCTS[0]).hasRange).toBe(false);
  });
});

describe('calculateBagTotals', () => {
  it('applies signature pairing bundle discount when both pairing items are in bag', () => {
    const cart: CartItem[] = [
      { id: 'jacket-moto-black', variant: 'M', qty: 1 },
      { id: 'watch-chrono-steel', variant: '40mm · Steel', qty: 1 },
    ];
    const totals = calculateBagTotals(cart, STARTER_PRODUCTS, PAIRINGS);
    expect(totals.itemsSubtotal).toBe(16800 + 21600);
    expect(totals.bundleDiscount).toBe(2800);
    expect(totals.total).toBe(35600);
    expect(totals.appliedPairings).toHaveLength(1);
    expect(totals.appliedPairings[0]).toMatchObject({
      id: 'pairing-midnight',
      pairs: 1,
      discount: 2800,
    });
  });

  it('scales bundle discount for multiple pairs and ignores unmatched items', () => {
    const cart: CartItem[] = [
      { id: 'jacket-moto-black', variant: 'M', qty: 2 },
      { id: 'watch-chrono-steel', variant: '40mm · Steel', qty: 3 },
      { id: 'jacket-overcoat-camel', variant: 'L', qty: 1 },
    ];
    const totals = calculateBagTotals(cart, STARTER_PRODUCTS, PAIRINGS);
    expect(totals.bundleDiscount).toBe(5600);
    expect(totals.itemsSubtotal).toBe(2 * 16800 + 3 * 21600 + 15400);
    expect(totals.total).toBe(totals.itemsSubtotal - 5600);
  });

  it('ignores missing/deleted product IDs and clamps discount below itemsSubtotal', () => {
    const discountedCatalog = STARTER_PRODUCTS.map((p) =>
      p.id === 'jacket-moto-black' || p.id === 'watch-chrono-steel' ? { ...p, price: 500 } : p
    );
    const cart: CartItem[] = [
      { id: 'jacket-moto-black', variant: 'S', qty: 1 },
      { id: 'watch-chrono-steel', variant: '40mm · Steel', qty: 1 },
      { id: 'deleted-product', variant: 'Standard', qty: 2 },
    ];
    const totals = calculateBagTotals(cart, discountedCatalog, PAIRINGS);
    expect(totals.itemsSubtotal).toBe(1000);
    expect(totals.total).toBe(1);
  });
});

describe('sanitizeImageSource', () => {
  it('accepts valid raster base64 data URIs and rejects case-bypass or SVG/HTML data URIs', () => {
    const validPng = 'data:image/png;base64,iVBORw0KGgo=';
    expect(sanitizeImageSource(validPng, 150000, 'fallback.webp')).toBe(validPng);
    expect(
      sanitizeImageSource('Data:text/html;base64,PHNjcmlwdD4=', 150000, 'fallback.webp')
    ).toBe('fallback.webp');
    expect(
      sanitizeImageSource('DATA:image/svg+xml;base64,PHN2Zz4=', 150000, 'fallback.webp')
    ).toBe('fallback.webp');
  });

  it('allows https URLs and safe local images/ paths while rejecting unsafe schemes and traversal', () => {
    expect(sanitizeImageSource('https://cdn.example.com/pic.webp', 150000, '')).toBe(
      'https://cdn.example.com/pic.webp'
    );
    expect(sanitizeImageSource('http://cdn.example.com/pic.webp', 150000, 'safe.webp')).toBe(
      'safe.webp'
    );
    expect(sanitizeImageSource('javascript:alert(1)', 150000, 'safe.webp')).toBe('safe.webp');
    expect(sanitizeImageSource('images/../secret.txt', 150000, 'safe.webp')).toBe('safe.webp');
  });

  it('maps legacy local preset .jpg paths to .webp without altering external URLs', () => {
    expect(sanitizeImageSource('images/jw-jacket-1.jpg', 150000, '')).toBe(
      'images/jw-jacket-1.webp'
    );
    expect(sanitizeImageSource('/images/jw-hero-banner.jpg', 150000, '')).toBe(
      '/images/jw-hero-banner.webp'
    );
    expect(sanitizeImageSource('https://cdn.example.com/custom.jpg', 150000, '')).toBe(
      'https://cdn.example.com/custom.jpg'
    );
  });
});

describe('parseImageList', () => {
  it('preserves base64 data URIs containing internal commas alongside other entries', () => {
    const dataUri = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
    const raw = `${dataUri}\nimages/jw-jacket-1.webp, https://cdn.example.com/alt.webp`;
    expect(parseImageList(raw)).toEqual([
      dataUri,
      'images/jw-jacket-1.webp',
      'https://cdn.example.com/alt.webp',
    ]);
  });
});

describe('slugify & clampString', () => {
  it('slugifies titles and clamps strings', () => {
    expect(slugify('  Noir Atelier Moto Jacket! ')).toBe('noir-atelier-moto-jacket');
    expect(clampString('  hello world  ', 5)).toBe('hello');
  });
});

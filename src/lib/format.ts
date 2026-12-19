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

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function getVariantPrice(product: Product, variant?: string): number {
  const base = Number(product.price || 0);
  if (variant && product.variantPrices && Object.prototype.hasOwnProperty.call(product.variantPrices, variant)) {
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

export function getProductPriceRange(product: Product): {
  min: number;
  max: number;
  hasRange: boolean;
} {
  const variants = Array.isArray(product.variants) && product.variants.length > 0 ? product.variants : ['Standard'];
  const prices = variants.map((v) => getVariantPrice(product, v));
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return {
    min,
    max,
    hasRange: min !== max,
  };
}

export function formatOrderDate(millis: number): string {
  if (!millis) return 'Just now';
  return new Date(millis).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

export function clampString(value: unknown, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

/**
 * Parse a newline- or comma-separated list of image paths/URLs/data URIs
 * without splitting `data:image/...;base64,...` at its internal comma.
 */
export function parseImageList(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((item) => String(item ?? '').trim()).filter(Boolean);
  }
  return String(input ?? '')
    .split(/\r?\n|,(?=\s*(?:https?:\/\/|\/?images\/|data:))/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

const LEGACY_PRESET_IMAGES = new Set([
  'jw-cat-jackets.jpg',
  'jw-cat-watches.jpg',
  'jw-editorial-craft.jpg',
  'jw-Gunderao.jpg',
  'jw-hero-banner-2.jpg',
  'jw-hero-banner.jpg',
  'jw-jacket-1.jpg',
  'jw-jacket-2.jpg',
  'jw-jacket-3.jpg',
  'jw-jacket-4.jpg',
  'jw-watch-1.jpg',
  'jw-watch-2.jpg',
  'jw-watch-3.jpg',
  'jw-watch-4.jpg',
]);

export function sanitizeImageSource(
  value: unknown,
  maxLen = 150000,
  fallback = ''
): string {
  const clean = String(value ?? '').trim();
  if (!clean) return fallback;

  if (clean.toLowerCase().startsWith('data:')) {
    if (!/^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/i.test(clean)) {
      return fallback;
    }
    return clean.length <= maxLen ? clean : fallback;
  }

  const maxUrlLen = Math.min(2000, maxLen);
  if (clean.length > maxUrlLen || /[\s<>"'`]/.test(clean)) {
    return fallback;
  }

  if (clean.toLowerCase().startsWith('https://')) {
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === 'https:' && parsed.hostname.length > 0) {
        return clean;
      }
    } catch {
      return fallback;
    }
    return fallback;
  }

  if (/^\/?images\/[A-Za-z0-9._/-]+$/.test(clean) && !clean.includes('..')) {
    const fileName = clean.replace(/^\/?images\//, '');
    if (LEGACY_PRESET_IMAGES.has(fileName)) {
      return clean.replace(/\.jpg$/i, '.webp');
    }
    return clean;
  }

  return fallback;
}

/**
 * Decode an image File and draw it resized onto an HTMLCanvasElement.
 */
async function drawResizedCanvas(file: File, maxWidth: number): Promise<HTMLCanvasElement> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image format.'));
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxWidth / Math.max(1, img.width));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

/**
 * Resize and encode a local image file as a binary WebP/JPEG Blob for CDN/R2 upload.
 */
export async function resizeImageToBlob(
  file: File,
  maxWidth = 1400,
  quality = 0.84
): Promise<Blob> {
  const canvas = await drawResizedCanvas(file, maxWidth);

  const toBlob = (mime: string, q: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, q));

  const webpBlob = await toBlob('image/webp', quality);
  if (webpBlob && webpBlob.type === 'image/webp') {
    return webpBlob;
  }

  const jpegBlob = await toBlob('image/jpeg', quality);
  if (jpegBlob) {
    return jpegBlob;
  }

  throw new Error('Could not encode image.');
}

/**
 * Resize and compress a local image file to a base64 JPEG/WebP data URI
 * that fits safely inside Cloud Firestore document limits.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 900,
  maxBytes = 120000
): Promise<string> {
  const canvas = await drawResizedCanvas(file, maxWidth);

  let quality = 0.82;
  let result = canvas.toDataURL('image/webp', quality);
  if (!result.startsWith('data:image/webp')) {
    result = canvas.toDataURL('image/jpeg', quality);
  }

  while (result.length > maxBytes && quality > 0.35) {
    quality -= 0.1;
    result = canvas.toDataURL('image/jpeg', quality);
  }

  if (result.length > maxBytes) {
    throw new Error('Image is still too large after compression. Try a smaller photo.');
  }
  return result;
}

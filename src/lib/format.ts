import type { Product } from '../types';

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

export function sanitizeImageSource(
  value: unknown,
  maxLen = 150000,
  fallback = ''
): string {
  const clean = String(value ?? '').trim();
  if (!clean) return fallback;
  if (clean.startsWith('data:')) {
    if (!/^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/i.test(clean)) {
      return fallback;
    }
    return clean.length <= maxLen ? clean : fallback;
  }
  return clean.slice(0, Math.min(500, maxLen));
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

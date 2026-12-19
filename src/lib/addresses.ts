import type { SavedAddress } from '../types';
import { clampString } from './pricing';

export const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;

export function isValidIndianPinCode(value: unknown): boolean {
  const clean = String(value ?? '').replace(/\s+/g, '');
  return INDIAN_PIN_REGEX.test(clean);
}

export function isValidPhoneNumber(value: unknown): boolean {
  const clean = String(value ?? '').trim();
  if (!/^\+?[\d\s().-]+$/.test(clean)) return false;
  const digits = clean.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function sanitizeSavedAddresses(addresses: SavedAddress[]): SavedAddress[] {
  if (!Array.isArray(addresses)) return [];
  const cleaned = addresses
    .slice(0, 10)
    .filter(
      (entry) =>
        entry &&
        typeof entry === 'object' &&
        typeof entry.street === 'string' &&
        entry.street.trim().length > 0
    )
    .map((entry, idx) => ({
      id: clampString(entry.id, 60) || `addr-${idx + 1}`,
      label: clampString(entry.label, 40) || 'Address',
      fullName: clampString(entry.fullName || '', 120),
      phone: clampString(entry.phone || '', 30),
      street: clampString(entry.street || '', 250),
      city: clampString(entry.city || '', 100),
      state: clampString(entry.state || '', 100),
      postalCode: clampString(entry.postalCode || '', 20),
      isDefault: Boolean(entry.isDefault),
    }));

  if (cleaned.length > 0) {
    let defaultIdx = cleaned.findIndex((a) => a.isDefault);
    if (defaultIdx === -1) defaultIdx = 0;
    return cleaned.map((a, idx) => ({ ...a, isDefault: idx === defaultIdx }));
  }

  return cleaned;
}

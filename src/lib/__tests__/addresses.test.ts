import { describe, expect, it } from 'vitest';
import type { SavedAddress } from '../../types';
import {
  isValidIndianPinCode,
  isValidPhoneNumber,
  sanitizeSavedAddresses,
} from '../addresses';

describe('sanitizeSavedAddresses', () => {
  it('filters invalid entries, caps at 10, and ensures exactly one default address', () => {
    const raw: SavedAddress[] = [
      {
        id: '',
        label: '',
        fullName: 'Asha Rao',
        phone: '+91 98765 00001',
        street: '',
        city: 'Bengaluru',
        state: 'KA',
        postalCode: '560001',
        isDefault: true,
      },
      {
        id: 'a1',
        label: 'Home',
        fullName: 'Asha Rao',
        phone: '+91 98765 00001',
        street: '12 MG Road',
        city: 'Bengaluru',
        state: 'KA',
        postalCode: '560001',
        isDefault: false,
      },
      {
        id: 'a2',
        label: 'Studio',
        fullName: 'Asha Rao',
        phone: '+91 98765 00002',
        street: '44 Indiranagar',
        city: 'Bengaluru',
        state: 'KA',
        postalCode: '560038',
        isDefault: false,
      },
    ];

    const cleaned = sanitizeSavedAddresses(raw);
    expect(cleaned).toHaveLength(2);
    expect(cleaned[0].isDefault).toBe(true);
    expect(cleaned[1].isDefault).toBe(false);
  });

  it('keeps only the first default when multiple are marked default', () => {
    const raw: SavedAddress[] = [
      {
        id: 'a1',
        label: 'Home',
        fullName: 'Dev',
        phone: '111',
        street: 'Street 1',
        city: 'Mumbai',
        state: 'MH',
        postalCode: '400001',
        isDefault: true,
      },
      {
        id: 'a2',
        label: 'Work',
        fullName: 'Dev',
        phone: '222',
        street: 'Street 2',
        city: 'Mumbai',
        state: 'MH',
        postalCode: '400002',
        isDefault: true,
      },
    ];

    const cleaned = sanitizeSavedAddresses(raw);
    expect(cleaned.map((a) => a.isDefault)).toEqual([true, false]);
  });
});

describe('shipping address validators', () => {
  it('validates 6-digit Indian PIN codes', () => {
    expect(isValidIndianPinCode('560001')).toBe(true);
    expect(isValidIndianPinCode('110011')).toBe(true);
    expect(isValidIndianPinCode('056001')).toBe(false);
    expect(isValidIndianPinCode('56001')).toBe(false);
    expect(isValidIndianPinCode('56000A')).toBe(false);
  });

  it('validates phone numbers with 10 to 15 digits', () => {
    expect(isValidPhoneNumber('+91 98765 43210')).toBe(true);
    expect(isValidPhoneNumber('9876543210')).toBe(true);
    expect(isValidPhoneNumber('+91-98765-43210')).toBe(true);
    expect(isValidPhoneNumber('12345')).toBe(false);
    expect(isValidPhoneNumber('98765abc10')).toBe(false);
  });
});

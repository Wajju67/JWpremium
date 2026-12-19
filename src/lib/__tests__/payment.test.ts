import { describe, expect, it } from 'vitest';
import {
  buildUpiUri,
  DEFAULT_PAYMENT_SETTINGS,
  getPayableAmount,
  isCodAllowedForAmount,
  isValidUpiId,
  isValidUtr,
  normalizeUtr,
  sanitizePaymentSettings,
  validateCheckoutPayment,
} from '../payment';

describe('payment helpers', () => {
  it('validates UPI IDs (VPA)', () => {
    expect(isValidUpiId('jwstore@okicici')).toBe(true);
    expect(isValidUpiId('atelier.jw-01@ybl')).toBe(true);
    expect(isValidUpiId('')).toBe(false);
    expect(isValidUpiId('not-a-vpa')).toBe(false);
    expect(isValidUpiId('bad space@upi')).toBe(false);
    expect(isValidUpiId('a@123')).toBe(false);
  });

  it('normalizes and validates UTR references', () => {
    expect(normalizeUtr(' 4356 1234 5678 ')).toBe('435612345678');
    expect(isValidUtr('4356 1234 5678')).toBe(true);
    expect(isValidUtr('ab12cd34ef56')).toBe(true);
    expect(isValidUtr('12345')).toBe(false);
    expect(isValidUtr('UTR-1234567890')).toBe(false);
  });

  it('builds NPCI-compatible upi://pay deep links using %20 encoding', () => {
    const uri = buildUpiUri({
      upiId: 'jwstore@okicici',
      payeeName: 'J&W Atelier',
      amount: 16800,
      note: 'J&W Order (1 item)',
      transactionRef: 'ORD123',
    });

    expect(uri.startsWith('upi://pay?')).toBe(true);
    expect(uri).toContain('pa=jwstore%40okicici');
    expect(uri).toContain('pn=J%26W%20Atelier');
    expect(uri).toContain('cu=INR');
    expect(uri).toContain('am=16800.00');
    expect(uri).toContain('tn=J%26W%20Order%20(1%20item)');
    expect(uri).toContain('tr=ORD123');
    expect(uri).not.toContain('+');
  });

  it('sanitizes payment settings safely and disables UPI when VPA is invalid', () => {
    const invalidUpi = sanitizePaymentSettings({
      upiEnabled: true,
      upiId: 'bad-vpa',
      codEnabled: true,
      codFee: -25,
      codMaxAmount: 25000,
    });
    expect(invalidUpi.upiEnabled).toBe(false);
    expect(invalidUpi.upiId).toBe('');
    expect(invalidUpi.codFee).toBe(0);
    expect(invalidUpi.codMaxAmount).toBe(25000);

    const validUpi = sanitizePaymentSettings({
      upiEnabled: true,
      upiId: 'jw@okaxis',
      upiPayeeName: 'J&W',
      codEnabled: true,
      codFee: 99,
      codMaxAmount: 30000,
    });
    expect(validUpi.upiEnabled).toBe(true);
    expect(validUpi.upiId).toBe('jw@okaxis');
    expect(validUpi.codFee).toBe(99);
  });

  it('calculates COD fees and enforces COD max order limits', () => {
    const settings = {
      ...DEFAULT_PAYMENT_SETTINGS,
      upiEnabled: true,
      upiId: 'jw@okaxis',
      codEnabled: true,
      codFee: 100,
      codMaxAmount: 20000,
    };

    expect(isCodAllowedForAmount(settings, 16800)).toBe(true);
    expect(isCodAllowedForAmount(settings, 21600)).toBe(false);
    expect(getPayableAmount(16800, 'cod', settings)).toEqual({
      codFee: 100,
      payableTotal: 16900,
    });
    expect(getPayableAmount(16800, 'upi', settings)).toEqual({
      codFee: 0,
      payableTotal: 16800,
    });
  });

  it('validates checkout selections for both UPI and COD', () => {
    const settings = {
      ...DEFAULT_PAYMENT_SETTINGS,
      upiEnabled: true,
      upiId: 'jw@okaxis',
      codEnabled: true,
      codFee: 50,
      codMaxAmount: 20000,
    };

    expect(validateCheckoutPayment('upi', ' 4356 1234 5678 ', 16800, settings)).toEqual({
      paymentMethod: 'upi',
      paymentStatus: 'pending_verification',
      codFee: 0,
      payableTotal: 16800,
      paymentUtr: '435612345678',
      paymentUpiId: 'jw@okaxis',
    });

    expect(() => validateCheckoutPayment('upi', '', 16800, settings)).toThrow(/UTR/i);
    expect(() => validateCheckoutPayment('upi', '123', 16800, settings)).toThrow(/10–35/);
    expect(() => validateCheckoutPayment('cod', '', 25000, settings)).toThrow(/up to/i);

    expect(validateCheckoutPayment('cod', '', 16800, settings)).toEqual({
      paymentMethod: 'cod',
      paymentStatus: 'cod_pending',
      codFee: 50,
      payableTotal: 16850,
    });
  });
});

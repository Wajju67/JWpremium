import type { PaymentMethod, PaymentSettings, PaymentStatus } from '../types';
import { clampString } from './pricing';

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  upiEnabled: false,
  upiId: '',
  upiPayeeName: 'J&W',
  upiNote:
    'Scan the QR code with GPay, PhonePe, Paytm, or BHIM and enter the 12-digit UTR/reference number below.',
  codEnabled: true,
  codFee: 0,
  codMaxAmount: 0,
};

export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,80}@[a-zA-Z]{2,32}$/;
export const UTR_REGEX = /^[A-Z0-9]{10,35}$/;

export function isValidUpiId(value: unknown): boolean {
  const clean = String(value ?? '').trim();
  return UPI_ID_REGEX.test(clean);
}

export function normalizeUtr(value: unknown): string {
  return String(value ?? '')
    .replace(/\s+/g, '')
    .toUpperCase()
    .slice(0, 35);
}

export function isValidUtr(value: unknown): boolean {
  return UTR_REGEX.test(normalizeUtr(value));
}

export function sanitizePaymentSettings(
  raw: Partial<PaymentSettings> | null | undefined
): PaymentSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PAYMENT_SETTINGS };
  }

  const rawUpiId = clampString(raw.upiId || '', 120);
  const upiId = isValidUpiId(rawUpiId) ? rawUpiId : '';
  const upiEnabled = Boolean(raw.upiEnabled) && upiId.length > 0;
  const upiPayeeName = clampString(raw.upiPayeeName || '', 80) || 'J&W';
  const upiNote =
    clampString(raw.upiNote ?? DEFAULT_PAYMENT_SETTINGS.upiNote, 300) ||
    DEFAULT_PAYMENT_SETTINGS.upiNote;

  const codEnabled = raw.codEnabled !== false;
  const parsedCodFee = Number(raw.codFee);
  const codFee =
    Number.isFinite(parsedCodFee) && parsedCodFee >= 0
      ? Math.min(5000, Math.round(parsedCodFee * 100) / 100)
      : 0;
  const parsedMaxCod = Number(raw.codMaxAmount);
  const codMaxAmount =
    Number.isFinite(parsedMaxCod) && parsedMaxCod >= 0
      ? Math.min(10000000, Math.round(parsedMaxCod * 100) / 100)
      : 0;

  return {
    upiEnabled,
    upiId,
    upiPayeeName,
    upiNote,
    codEnabled,
    codFee,
    codMaxAmount,
  };
}

/**
 * Build an NPCI-compatible `upi://pay` deep link URI.
 * Uses `encodeURIComponent` instead of `URLSearchParams` so spaces encode as `%20`
 * (some Indian UPI apps reject `+` in payee name / transaction note).
 */
export function buildUpiUri(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  note?: string;
  transactionRef?: string;
}): string {
  const upiId = params.upiId.trim();
  const payeeName = clampString(params.payeeName || 'J&W', 80) || 'J&W';
  const amount = Math.max(0, Number(params.amount || 0));
  const pairs: Array<[string, string]> = [
    ['pa', upiId],
    ['pn', payeeName],
    ['cu', 'INR'],
  ];
  if (Number.isFinite(amount) && amount > 0) {
    pairs.push(['am', amount.toFixed(2)]);
  }
  const cleanNote = clampString(params.note || '', 80);
  if (cleanNote) {
    pairs.push(['tn', cleanNote]);
  }
  const cleanRef = clampString(params.transactionRef || '', 35).replace(/[^a-zA-Z0-9._-]/g, '');
  if (cleanRef) {
    pairs.push(['tr', cleanRef]);
  }
  return `upi://pay?${pairs.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}

export function isCodAllowedForAmount(
  settings: PaymentSettings,
  orderAmount: number
): boolean {
  if (!settings.codEnabled) return false;
  if (settings.codMaxAmount > 0 && orderAmount > settings.codMaxAmount) {
    return false;
  }
  return true;
}

export function getPayableAmount(
  bagTotal: number,
  method: PaymentMethod,
  settings: PaymentSettings
): { codFee: number; payableTotal: number } {
  const base = Math.max(0, Math.round(Number(bagTotal || 0) * 100) / 100);
  if (method === 'cod' && settings.codFee > 0) {
    const codFee = Math.round(settings.codFee * 100) / 100;
    return {
      codFee,
      payableTotal: Math.round((base + codFee) * 100) / 100,
    };
  }
  return { codFee: 0, payableTotal: base };
}

export interface ValidatedPaymentSelection {
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  codFee: number;
  payableTotal: number;
  paymentUtr?: string;
  paymentUpiId?: string;
}

export function validateCheckoutPayment(
  methodInput: unknown,
  utrInput: unknown,
  bagTotal: number,
  settings: PaymentSettings
): ValidatedPaymentSelection {
  const method: PaymentMethod = methodInput === 'upi' ? 'upi' : 'cod';

  if (method === 'upi') {
    if (!settings.upiEnabled || !isValidUpiId(settings.upiId)) {
      throw new Error('UPI payments are currently unavailable. Please choose Cash on Delivery.');
    }
    const normalizedUtr = normalizeUtr(utrInput);
    if (!normalizedUtr) {
      throw new Error('Please enter your UPI transaction reference (UTR) number after paying.');
    }
    if (!isValidUtr(normalizedUtr)) {
      throw new Error(
        'Please enter a valid UTR / reference number (10–35 letters or digits, no spaces).'
      );
    }
    return {
      paymentMethod: 'upi',
      paymentStatus: 'pending_verification',
      codFee: 0,
      payableTotal: Math.round(bagTotal * 100) / 100,
      paymentUtr: normalizedUtr,
      paymentUpiId: settings.upiId,
    };
  }

  if (!settings.codEnabled) {
    throw new Error('Cash on Delivery is currently unavailable. Please pay via UPI.');
  }
  if (settings.codMaxAmount > 0 && bagTotal > settings.codMaxAmount) {
    throw new Error(
      `Cash on Delivery is available for orders up to ₹${settings.codMaxAmount.toLocaleString('en-IN')}. Please pay via UPI for this order.`
    );
  }
  const { codFee, payableTotal } = getPayableAmount(bagTotal, 'cod', settings);
  return {
    paymentMethod: 'cod',
    paymentStatus: 'cod_pending',
    codFee,
    payableTotal,
  };
}

export function getPaymentMethodLabel(method?: PaymentMethod): string {
  if (method === 'upi') return 'UPI / QR';
  if (method === 'cod') return 'Cash on Delivery';
  return 'Standard Order';
}

export function getPaymentStatusLabel(status?: PaymentStatus): string {
  switch (status) {
    case 'pending_verification':
      return 'Pending Verification';
    case 'paid':
      return 'Paid';
    case 'cod_pending':
      return 'Pay on Delivery';
    case 'failed':
      return 'Failed';
    case 'refunded':
      return 'Refunded';
    default:
      return 'Unrecorded';
  }
}

export const PAYMENT_STATUS_OPTIONS: ReadonlyArray<{
  value: PaymentStatus;
  label: string;
}> = [
  { value: 'pending_verification', label: 'Pending Verification' },
  { value: 'paid', label: 'Paid' },
  { value: 'cod_pending', label: 'Pay on Delivery' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

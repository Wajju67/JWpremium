import React, { useEffect, useMemo, useState } from 'react';
import {
  formatFirebaseError,
  resetPaymentSettings,
  savePaymentSettings,
} from '../../lib/firebase';
import { formatINR } from '../../lib/format';
import {
  buildUpiUri,
  DEFAULT_PAYMENT_SETTINGS,
  isValidUpiId,
} from '../../lib/payment';
import type { PaymentSettings } from '../../types';
import { UpiQrCode } from '../UpiQrCode';

interface PaymentsTabProps {
  paymentSettings: PaymentSettings;
  showToast: (msg: string) => void;
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  paymentSettings,
  showToast,
}) => {
  const [form, setForm] = useState<PaymentSettings>(paymentSettings);
  const [codFeeText, setCodFeeText] = useState(String(paymentSettings.codFee || 0));
  const [codMaxText, setCodMaxText] = useState(String(paymentSettings.codMaxAmount || 0));
  const [dirty, setDirty] = useState(false);
  const [remoteOutOfSync, setRemoteOutOfSync] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const settingsSignature = JSON.stringify(paymentSettings);

  useEffect(() => {
    if (!dirty) {
      setForm(paymentSettings);
      setCodFeeText(String(paymentSettings.codFee || 0));
      setCodMaxText(String(paymentSettings.codMaxAmount || 0));
      setRemoteOutOfSync(false);
      return;
    }
    setRemoteOutOfSync(true);
  }, [settingsSignature]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateForm = (updater: (prev: PaymentSettings) => PaymentSettings) => {
    setDirty(true);
    setErrorMsg('');
    setForm(updater);
  };

  const handleSyncFromLive = () => {
    setForm(paymentSettings);
    setCodFeeText(String(paymentSettings.codFee || 0));
    setCodMaxText(String(paymentSettings.codMaxAmount || 0));
    setDirty(false);
    setRemoteOutOfSync(false);
    setErrorMsg('');
  };

  const trimmedUpiId = form.upiId.trim();
  const upiFormatValid = trimmedUpiId.length > 0 && isValidUpiId(trimmedUpiId);
  const previewUri = useMemo(() => {
    if (!upiFormatValid) return '';
    return buildUpiUri({
      upiId: trimmedUpiId,
      payeeName: form.upiPayeeName.trim() || 'J&W',
      amount: 1,
      note: 'J&W Test QR',
    });
  }, [upiFormatValid, trimmedUpiId, form.upiPayeeName]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const parsedCodFee = Number(codFeeText || 0);
    const parsedCodMax = Number(codMaxText || 0);
    if (!Number.isFinite(parsedCodFee) || parsedCodFee < 0 || parsedCodFee > 5000) {
      setErrorMsg('COD fee must be between ₹0 and ₹5,000.');
      return;
    }
    if (!Number.isFinite(parsedCodMax) || parsedCodMax < 0 || parsedCodMax > 10000000) {
      setErrorMsg('COD max order limit must be ₹0 (no limit) or up to ₹1,00,00,000.');
      return;
    }

    setSaving(true);
    try {
      const saved = await savePaymentSettings({
        ...form,
        upiId: trimmedUpiId,
        codFee: parsedCodFee,
        codMaxAmount: parsedCodMax,
      });
      setForm(saved);
      setCodFeeText(String(saved.codFee || 0));
      setCodMaxText(String(saved.codMaxAmount || 0));
      setDirty(false);
      setRemoteOutOfSync(false);
      showToast('Payment settings updated live!');
    } catch (err) {
      const msg = formatFirebaseError(err);
      setErrorMsg(msg);
      showToast(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setErrorMsg('');
    try {
      await resetPaymentSettings();
      setForm(DEFAULT_PAYMENT_SETTINGS);
      setCodFeeText('0');
      setCodMaxText('0');
      setDirty(false);
      setRemoteOutOfSync(false);
      showToast('Payment settings reset to defaults (COD only)');
    } catch (err) {
      const msg = formatFirebaseError(err);
      setErrorMsg(msg);
      showToast(msg);
    } finally {
      setResetting(false);
    }
  };

  return (
    <form className="form-grid" style={{ maxWidth: '760px' }} onSubmit={handleSave}>
      <div
        className="announcement-preview-box"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div>
          <span className="field-label" style={{ display: 'block', marginBottom: '4px' }}>
            Zero-Fee Checkout Setup{dirty ? ' (Unsaved changes)' : ''}
          </span>
          <p className="product-sub" style={{ margin: 0 }}>
            Customers pay ₹0 gateway commission via Direct UPI QR + UTR verification, or choose
            Cash on Delivery.
          </p>
        </div>
        {remoteOutOfSync || dirty ? (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleSyncFromLive}
          >
            {remoteOutOfSync ? 'Sync Live Settings' : 'Discard Draft'}
          </button>
        ) : null}
      </div>

      <section className="announcement-preview-box form-grid">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div>
            <h2 className="qv-title" style={{ fontSize: '20px', margin: '0 0 2px' }}>
              Direct UPI QR Payments
            </h2>
            <p className="product-sub" style={{ margin: 0 }}>
              0% fee — transfers land directly in your bank account; verify each UTR in Orders.
            </p>
          </div>
          <label className="checkbox-inline" htmlFor="pay-upi-enabled">
            <input
              id="pay-upi-enabled"
              type="checkbox"
              checked={form.upiEnabled}
              onChange={(e) =>
                updateForm((prev) => ({ ...prev, upiEnabled: e.target.checked }))
              }
            />
            <span>{form.upiEnabled ? 'Enabled' : 'Disabled'}</span>
          </label>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label htmlFor="pay-upi-id" className="field-label">
              Merchant / Personal UPI ID (VPA)
            </label>
            <input
              id="pay-upi-id"
              name="upiId"
              type="text"
              className="field-input"
              maxLength={120}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="yourstore@okicici"
              value={form.upiId}
              onChange={(e) => updateForm((prev) => ({ ...prev, upiId: e.target.value }))}
            />
            <span className="product-sub">
              {trimmedUpiId && !upiFormatValid
                ? 'Invalid format. Expected name@bankhandle (e.g. jwstore@okaxis).'
                : 'Payments go straight to this UPI ID.'}
            </span>
          </div>

          <div className="field-group">
            <label htmlFor="pay-payee-name" className="field-label">
              Payee Display Name
            </label>
            <input
              id="pay-payee-name"
              name="upiPayeeName"
              type="text"
              className="field-input"
              maxLength={80}
              placeholder="J&W"
              value={form.upiPayeeName}
              onChange={(e) =>
                updateForm((prev) => ({ ...prev, upiPayeeName: e.target.value }))
              }
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="pay-upi-note" className="field-label">
            Customer Instructions
          </label>
          <textarea
            id="pay-upi-note"
            name="upiNote"
            className="field-textarea"
            rows={2}
            maxLength={300}
            value={form.upiNote}
            onChange={(e) => updateForm((prev) => ({ ...prev, upiNote: e.target.value }))}
          />
        </div>

        {upiFormatValid ? (
          <div className="upi-pay-top" style={{ paddingTop: '4px' }}>
            <UpiQrCode
              value={previewUri}
              alt={`Test UPI QR code for ${trimmedUpiId}`}
              size={128}
            />
            <div className="upi-pay-meta">
              <strong style={{ fontSize: '14px' }}>Live QR Preview (₹1 test)</strong>
              <span className="product-sub">
                Scan with your phone to verify that <strong>{form.upiPayeeName || 'J&W'}</strong>{' '}
                and <code>{trimmedUpiId}</code> appear correctly before enabling.
              </span>
            </div>
          </div>
        ) : null}
      </section>

      <section className="announcement-preview-box form-grid">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div>
            <h2 className="qv-title" style={{ fontSize: '20px', margin: '0 0 2px' }}>
              Cash on Delivery (COD)
            </h2>
            <p className="product-sub" style={{ margin: 0 }}>
              Collect payment at the doorstep. Optionally add a flat fee or cap high-ticket orders.
            </p>
          </div>
          <label className="checkbox-inline" htmlFor="pay-cod-enabled">
            <input
              id="pay-cod-enabled"
              type="checkbox"
              checked={form.codEnabled}
              onChange={(e) =>
                updateForm((prev) => ({ ...prev, codEnabled: e.target.checked }))
              }
            />
            <span>{form.codEnabled ? 'Enabled' : 'Disabled'}</span>
          </label>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label htmlFor="pay-cod-fee" className="field-label">
              COD Handling Fee (₹)
            </label>
            <input
              id="pay-cod-fee"
              name="codFee"
              type="number"
              className="field-input"
              min={0}
              max={5000}
              step={1}
              value={codFeeText}
              onChange={(e) => {
                setDirty(true);
                setErrorMsg('');
                setCodFeeText(e.target.value);
              }}
            />
            <span className="product-sub">
              {Number(codFeeText) > 0
                ? `Adds ${formatINR(Number(codFeeText))} on COD orders.`
                : 'Set to 0 for free COD.'}
            </span>
          </div>

          <div className="field-group">
            <label htmlFor="pay-cod-max" className="field-label">
              Max COD Order Value (₹)
            </label>
            <input
              id="pay-cod-max"
              name="codMaxAmount"
              type="number"
              className="field-input"
              min={0}
              max={10000000}
              step={100}
              value={codMaxText}
              onChange={(e) => {
                setDirty(true);
                setErrorMsg('');
                setCodMaxText(e.target.value);
              }}
            />
            <span className="product-sub">
              {Number(codMaxText) > 0
                ? `Orders above ${formatINR(Number(codMaxText))} must use UPI.`
                : 'Set to 0 for no upper limit.'}
            </span>
          </div>
        </div>
      </section>

      <p
        className={`status-text ${errorMsg ? 'is-error' : ''}`}
        role="status"
        aria-live="polite"
      >
        {errorMsg}
      </p>

      <div className="cta-row">
        <button type="submit" className="btn btn-primary" disabled={saving || resetting}>
          {saving ? 'Saving...' : 'Save Payment Settings'}
        </button>
        <button
          type="button"
          className="btn btn-outline"
          disabled={saving || resetting}
          onClick={handleReset}
        >
          {resetting ? 'Resetting...' : 'Reset Default'}
        </button>
      </div>
    </form>
  );
};

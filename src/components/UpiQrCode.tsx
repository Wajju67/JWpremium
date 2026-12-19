import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface UpiQrCodeProps {
  value: string;
  alt?: string;
  size?: number;
}

export const UpiQrCode: React.FC<UpiQrCodeProps> = ({
  value,
  alt = 'UPI Payment QR Code',
  size = 188,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    if (!value) {
      setDataUrl('');
      setError(false);
      return;
    }

    QRCode.toDataURL(value, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: size * 2,
      color: {
        dark: '#171614',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!active) return;
        setDataUrl(url);
        setError(false);
      })
      .catch(() => {
        if (!active) return;
        setDataUrl('');
        setError(true);
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (error) {
    return (
      <div className="upi-qr-frame upi-qr-fallback" role="img" aria-label={alt}>
        <span>QR unavailable — copy the UPI ID below to pay.</span>
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className="upi-qr-frame upi-qr-fallback"
        style={{ width: `${size}px`, height: `${size}px` }}
        aria-busy="true"
      >
        <span>Generating QR…</span>
      </div>
    );
  }

  return (
    <div className="upi-qr-frame">
      <img
        src={dataUrl}
        alt={alt}
        width={size}
        height={size}
        decoding="async"
      />
    </div>
  );
};

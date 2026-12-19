import React, { useEffect, useRef, useState } from 'react';
import { formatFirebaseError, uploadMediaImage } from '../../lib/firebase';
import type { SavedAddress } from '../../types';

interface ProfileOverviewTabProps {
  uidPrefix: string;
  userEmail: string;
  displayName: string;
  photoURL: string;
  initials: string;
  photoError: boolean;
  onPhotoError: () => void;
  defaultAddress: SavedAddress | null;
  savedAddressCount: number;
  updateDisplayName: (nextName: string) => Promise<void>;
  updateProfilePhoto: (nextPhotoURL: string) => Promise<void>;
  onOpenAddresses: () => void;
  onAddFirstAddress: () => void;
}

export const ProfileOverviewTab: React.FC<ProfileOverviewTabProps> = ({
  uidPrefix,
  userEmail,
  displayName,
  photoURL,
  initials,
  photoError,
  onPhotoError,
  defaultAddress,
  savedAddressCount,
  updateDisplayName,
  updateProfilePhoto,
  onOpenAddresses,
  onAddFirstAddress,
}) => {
  const [nameInput, setNameInput] = useState(displayName);
  const [nameBusy, setNameBusy] = useState(false);
  const [nameStatus, setNameStatus] = useState<{ text: string; error: boolean }>({
    text: '',
    error: false,
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoUrlInput, setPhotoUrlInput] = useState(
    photoURL && !photoURL.startsWith('data:') ? photoURL : ''
  );
  const [photoStatus, setPhotoStatus] = useState<{ text: string; error: boolean }>({
    text: '',
    error: false,
  });

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  useEffect(() => {
    setPhotoUrlInput(photoURL && !photoURL.startsWith('data:') ? photoURL : '');
  }, [photoURL]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameStatus({ text: 'Please enter a display name.', error: true });
      return;
    }
    setNameBusy(true);
    setNameStatus({ text: '', error: false });
    try {
      await updateDisplayName(trimmed);
      setNameStatus({ text: 'Display name saved to your profile.', error: false });
    } catch (err) {
      setNameStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setNameBusy(false);
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    setPhotoStatus({ text: 'Uploading profile photo...', error: false });
    try {
      const { src } = await uploadMediaImage('avatars', file, {
        maxWidth: 512,
        fallbackMaxWidth: 360,
        fallbackMaxBytes: 90000,
      });
      await updateProfilePhoto(src);
      setPhotoStatus({ text: 'Profile picture updated.', error: false });
    } catch (err) {
      setPhotoStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSavePhotoUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = photoUrlInput.trim();
    if (!trimmed) {
      setPhotoStatus({ text: 'Paste an image URL or upload a photo file.', error: true });
      return;
    }
    setPhotoBusy(true);
    setPhotoStatus({ text: '', error: false });
    try {
      await updateProfilePhoto(trimmed);
      setPhotoStatus({ text: 'Profile picture URL saved.', error: false });
    } catch (err) {
      setPhotoStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoBusy(true);
    setPhotoStatus({ text: '', error: false });
    try {
      await updateProfilePhoto('');
      setPhotoStatus({ text: 'Profile picture removed.', error: false });
    } catch (err) {
      setPhotoStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <div className="profile-section-grid">
      <div className="profile-card">
        <span className="kicker">Identity</span>
        <h2 className="section-heading" style={{ fontSize: '22px', marginBottom: '6px' }}>
          Profile Picture &amp; Name
        </h2>
        <p className="product-sub" style={{ marginBottom: '18px' }}>
          Customize your avatar and display name across your J&amp;W account.
        </p>

        <div className="profile-photo-box">
          <div className="profile-photo-preview" aria-hidden={!(photoURL && !photoError)}>
            {photoURL && !photoError ? (
              <img
                src={photoURL}
                alt={displayName ? `${displayName} preview` : 'Profile preview'}
                onError={onPhotoError}
              />
            ) : (
              initials
            )}
          </div>

          <div className="profile-photo-controls">
            <div className="cta-row" style={{ gap: '8px' }}>
              <input
                ref={fileInputRef}
                id={`${uidPrefix}-photo-file`}
                type="file"
                accept="image/*"
                className="visually-hidden"
                onChange={handlePhotoFileChange}
              />
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={photoBusy}
                onClick={() => fileInputRef.current?.click()}
              >
                {photoBusy ? 'Uploading...' : 'Upload Photo'}
              </button>
              {photoURL ? (
                <button
                  type="button"
                  className="link-muted"
                  disabled={photoBusy}
                  onClick={handleRemovePhoto}
                >
                  Remove
                </button>
              ) : null}
            </div>

            <form className="profile-photo-url-row" onSubmit={handleSavePhotoUrl}>
              <label htmlFor={`${uidPrefix}-photo-url`} className="visually-hidden">
                Profile picture image URL
              </label>
              <input
                id={`${uidPrefix}-photo-url`}
                name="photoUrl"
                type="url"
                className="field-input"
                placeholder="Or paste image URL (https://...)"
                value={photoUrlInput}
                onChange={(e) => {
                  setPhotoUrlInput(e.target.value);
                  if (photoStatus.text) setPhotoStatus({ text: '', error: false });
                }}
              />
              <button type="submit" className="btn btn-outline btn-sm" disabled={photoBusy}>
                Apply
              </button>
            </form>

            {photoStatus.text ? (
              <p
                className={`status-text ${photoStatus.error ? 'is-error' : ''}`}
                style={{ marginTop: '8px', marginBottom: 0 }}
                role="status"
                aria-live="polite"
              >
                {photoStatus.text}
              </p>
            ) : null}
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSaveName}>
          <div className="field-group">
            <label htmlFor={`${uidPrefix}-display-name`} className="field-label">
              Full / Display Name
            </label>
            <input
              id={`${uidPrefix}-display-name`}
              name="displayName"
              type="text"
              className="field-input"
              autoComplete="name"
              maxLength={120}
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (nameStatus.text) setNameStatus({ text: '', error: false });
              }}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor={`${uidPrefix}-email`} className="field-label">
              Account Email
            </label>
            <input
              id={`${uidPrefix}-email`}
              type="email"
              className="field-input"
              value={userEmail}
              disabled
              readOnly
            />
          </div>

          <div className="cta-row">
            <button type="submit" className="btn btn-primary btn-sm" disabled={nameBusy}>
              {nameBusy ? 'Saving...' : 'Save Display Name'}
            </button>
          </div>

          <p
            className={`status-text ${nameStatus.error ? 'is-error' : ''}`}
            role="status"
            aria-live="polite"
          >
            {nameStatus.text}
          </p>
        </form>
      </div>

      <div className="profile-card">
        <div className="profile-card-head">
          <div>
            <span className="kicker">Shipping</span>
            <h3 style={{ margin: 0, fontSize: '18px' }}>Default Address</h3>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onOpenAddresses}
          >
            Manage ({savedAddressCount})
          </button>
        </div>

        {defaultAddress ? (
          <div className="address-summary-box">
            <div className="address-card-badges">
              <span className="address-label-pill">{defaultAddress.label}</span>
              <span className="order-pill">Default</span>
            </div>
            <strong>{defaultAddress.fullName}</strong>
            <p>{defaultAddress.street}</p>
            <p>
              {defaultAddress.city}, {defaultAddress.state} {defaultAddress.postalCode}
            </p>
            <p className="product-sub">{defaultAddress.phone}</p>
          </div>
        ) : (
          <div className="empty-inline">
            <p className="product-sub" style={{ marginBottom: '12px' }}>
              No shipping addresses saved yet. Add an address to prefill checkout.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onAddFirstAddress}
            >
              Add First Address
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

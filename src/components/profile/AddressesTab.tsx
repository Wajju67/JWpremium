import React, { useState } from 'react';
import { formatFirebaseError } from '../../lib/firebase';
import type { SavedAddress } from '../../types';

export interface AddressDraft {
  id?: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

export function createEmptyAddressDraft(
  defaultName: string,
  forceDefault: boolean
): AddressDraft {
  return {
    label: 'Home',
    fullName: defaultName,
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    isDefault: forceDefault,
  };
}

interface AddressesTabProps {
  uidPrefix: string;
  displayName: string;
  savedAddresses: SavedAddress[];
  addressFormOpen: boolean;
  setAddressFormOpen: React.Dispatch<React.SetStateAction<boolean>>;
  addressDraft: AddressDraft;
  setAddressDraft: React.Dispatch<React.SetStateAction<AddressDraft>>;
  saveAddress: (address: Omit<SavedAddress, 'id'> & { id?: string }) => Promise<void>;
  deleteAddress: (addressId: string) => Promise<void>;
  setDefaultAddress: (addressId: string) => Promise<void>;
}

export const AddressesTab: React.FC<AddressesTabProps> = ({
  uidPrefix,
  displayName,
  savedAddresses,
  addressFormOpen,
  setAddressFormOpen,
  addressDraft,
  setAddressDraft,
  saveAddress,
  deleteAddress,
  setDefaultAddress,
}) => {
  const [addressBusy, setAddressBusy] = useState(false);
  const [addressStatus, setAddressStatus] = useState<{ text: string; error: boolean }>({
    text: '',
    error: false,
  });

  const openAddAddress = () => {
    setAddressDraft(createEmptyAddressDraft(displayName || '', savedAddresses.length === 0));
    setAddressStatus({ text: '', error: false });
    setAddressFormOpen(true);
  };

  const openEditAddress = (addr: SavedAddress) => {
    setAddressDraft({
      id: addr.id,
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      isDefault: addr.isDefault,
    });
    setAddressStatus({ text: '', error: false });
    setAddressFormOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressBusy(true);
    setAddressStatus({ text: '', error: false });
    try {
      await saveAddress({
        id: addressDraft.id,
        label: addressDraft.label.trim() || 'Address',
        fullName: addressDraft.fullName.trim(),
        phone: addressDraft.phone.trim(),
        street: addressDraft.street.trim(),
        city: addressDraft.city.trim(),
        state: addressDraft.state.trim(),
        postalCode: addressDraft.postalCode.trim(),
        isDefault: addressDraft.isDefault,
      });
      setAddressFormOpen(false);
      setAddressStatus({ text: '', error: false });
    } catch (err) {
      setAddressStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setAddressBusy(false);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    setAddressBusy(true);
    setAddressStatus({ text: '', error: false });
    try {
      await setDefaultAddress(addressId);
    } catch (err) {
      setAddressStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setAddressBusy(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    setAddressBusy(true);
    setAddressStatus({ text: '', error: false });
    try {
      await deleteAddress(addressId);
      if (addressDraft.id === addressId) {
        setAddressFormOpen(false);
      }
    } catch (err) {
      setAddressStatus({ text: formatFirebaseError(err), error: true });
    } finally {
      setAddressBusy(false);
    }
  };

  return (
    <>
      <div className="profile-card-head" style={{ marginBottom: '18px' }}>
        <div>
          <span className="kicker">Address Book ({savedAddresses.length}/10)</span>
          <h2 className="section-heading" style={{ fontSize: '22px', marginBottom: 0 }}>
            Saved Shipping Addresses
          </h2>
        </div>
        {savedAddresses.length < 10 && !addressFormOpen ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={openAddAddress}>
            + Add New Address
          </button>
        ) : null}
      </div>

      {addressFormOpen ? (
        <form
          className="profile-card address-form-card"
          onSubmit={handleSaveAddress}
          aria-labelledby={`${uidPrefix}-addr-form-heading`}
        >
          <div className="profile-card-head" style={{ marginBottom: '14px' }}>
            <h3 id={`${uidPrefix}-addr-form-heading`} style={{ margin: 0, fontSize: '18px' }}>
              {addressDraft.id ? 'Edit Address' : 'Add New Address'}
            </h3>
            <button
              type="button"
              className="link-muted"
              onClick={() => setAddressFormOpen(false)}
            >
              Cancel
            </button>
          </div>

          <div className="form-grid">
            <div className="form-row-2">
              <div className="field-group">
                <label htmlFor={`${uidPrefix}-addr-label`} className="field-label">
                  Address Label
                </label>
                <input
                  id={`${uidPrefix}-addr-label`}
                  name="addressLabel"
                  type="text"
                  list={`${uidPrefix}-label-presets`}
                  className="field-input"
                  placeholder="Home, Office, Studio..."
                  maxLength={40}
                  value={addressDraft.label}
                  onChange={(e) =>
                    setAddressDraft((prev) => ({ ...prev, label: e.target.value }))
                  }
                  required
                />
                <datalist id={`${uidPrefix}-label-presets`}>
                  <option value="Home" />
                  <option value="Office" />
                  <option value="Studio" />
                  <option value="Other" />
                </datalist>
              </div>

              <div className="field-group">
                <label htmlFor={`${uidPrefix}-addr-name`} className="field-label">
                  Recipient Full Name
                </label>
                <input
                  id={`${uidPrefix}-addr-name`}
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  className="field-input"
                  maxLength={120}
                  value={addressDraft.fullName}
                  onChange={(e) =>
                    setAddressDraft((prev) => ({ ...prev, fullName: e.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field-group">
                <label htmlFor={`${uidPrefix}-addr-phone`} className="field-label">
                  Phone Number
                </label>
                <input
                  id={`${uidPrefix}-addr-phone`}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  className="field-input"
                  placeholder="+91 98765 43210"
                  maxLength={30}
                  value={addressDraft.phone}
                  onChange={(e) =>
                    setAddressDraft((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field-group">
                <label htmlFor={`${uidPrefix}-addr-postal`} className="field-label">
                  PIN / Postal Code
                </label>
                <input
                  id={`${uidPrefix}-addr-postal`}
                  name="postalCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  className="field-input"
                  maxLength={20}
                  value={addressDraft.postalCode}
                  onChange={(e) =>
                    setAddressDraft((prev) => ({ ...prev, postalCode: e.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor={`${uidPrefix}-addr-street`} className="field-label">
                Street Address
              </label>
              <textarea
                id={`${uidPrefix}-addr-street`}
                name="street"
                autoComplete="street-address"
                className="field-input"
                rows={2}
                maxLength={250}
                placeholder="House/flat no., building, street, landmark"
                value={addressDraft.street}
                onChange={(e) =>
                  setAddressDraft((prev) => ({ ...prev, street: e.target.value }))
                }
                required
              />
            </div>

            <div className="form-row-2">
              <div className="field-group">
                <label htmlFor={`${uidPrefix}-addr-city`} className="field-label">
                  City
                </label>
                <input
                  id={`${uidPrefix}-addr-city`}
                  name="city"
                  type="text"
                  autoComplete="address-level2"
                  className="field-input"
                  maxLength={100}
                  value={addressDraft.city}
                  onChange={(e) =>
                    setAddressDraft((prev) => ({ ...prev, city: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field-group">
                <label htmlFor={`${uidPrefix}-addr-state`} className="field-label">
                  State
                </label>
                <input
                  id={`${uidPrefix}-addr-state`}
                  name="state"
                  type="text"
                  autoComplete="address-level1"
                  className="field-input"
                  maxLength={100}
                  value={addressDraft.state}
                  onChange={(e) =>
                    setAddressDraft((prev) => ({ ...prev, state: e.target.value }))
                  }
                  required
                />
              </div>
            </div>

            <label className="checkbox-inline" htmlFor={`${uidPrefix}-addr-default`}>
              <input
                id={`${uidPrefix}-addr-default`}
                type="checkbox"
                checked={addressDraft.isDefault}
                onChange={(e) =>
                  setAddressDraft((prev) => ({ ...prev, isDefault: e.target.checked }))
                }
              />
              <span>Set as my default shipping address</span>
            </label>

            <p
              className={`status-text ${addressStatus.error ? 'is-error' : ''}`}
              role="status"
              aria-live="polite"
            >
              {addressStatus.text}
            </p>

            <div className="cta-row">
              <button type="submit" className="btn btn-primary btn-sm" disabled={addressBusy}>
                {addressBusy
                  ? 'Saving...'
                  : addressDraft.id
                    ? 'Update Address'
                    : 'Save Address'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setAddressFormOpen(false)}
                disabled={addressBusy}
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {savedAddresses.length === 0 ? (
        !addressFormOpen ? (
          <div className="profile-card empty-state" style={{ paddingBlock: '36px' }}>
            <p style={{ marginBottom: '16px' }}>
              You haven&apos;t saved any delivery addresses yet. Add multiple addresses for home,
              studio, or office and set one as your default.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={openAddAddress}>
              Add Shipping Address
            </button>
          </div>
        ) : null
      ) : (
        <div className="address-grid">
          {savedAddresses.map((addr) => (
            <article
              key={addr.id}
              className={`address-card ${addr.isDefault ? 'is-default' : ''}`}
            >
              <div className="address-card-head">
                <div className="address-card-badges">
                  <span className="address-label-pill">{addr.label}</span>
                  {addr.isDefault ? <span className="order-pill">Default</span> : null}
                </div>
              </div>
              <strong className="address-name">{addr.fullName}</strong>
              <p className="address-lines">
                {addr.street}
                <br />
                {addr.city}, {addr.state} {addr.postalCode}
              </p>
              <p className="product-sub" style={{ marginBottom: '14px' }}>
                {addr.phone}
              </p>

              <div className="address-card-actions">
                {!addr.isDefault ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={addressBusy}
                    onClick={() => handleSetDefault(addr.id)}
                  >
                    Set as Default
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={addressBusy}
                  onClick={() => openEditAddress(addr)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="link-muted"
                  disabled={addressBusy}
                  onClick={() => handleDeleteAddress(addr.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
};

import React, { useEffect, useState } from 'react';
import { DEFAULT_ANNOUNCEMENT } from '../../data/starterProducts';
import {
  formatFirebaseError,
  resetAnnouncementContent,
  saveAnnouncementContent,
} from '../../lib/firebase';
import type { AnnouncementContent } from '../../types';

const ANNOUNCEMENT_PRESETS: ReadonlyArray<{
  label: string;
  backgroundColor: string;
  textColor: string;
}> = [
  { label: 'Theme Auto', backgroundColor: '', textColor: '' },
  { label: 'Charcoal & Ivory', backgroundColor: '#171614', textColor: '#f8f6f1' },
  { label: 'Atelier Bronze', backgroundColor: '#9a6b42', textColor: '#ffffff' },
  { label: 'Ivory & Charcoal', backgroundColor: '#efeae1', textColor: '#171614' },
  { label: 'Forest & Cream', backgroundColor: '#1f3a2e', textColor: '#f6f3ec' },
  { label: 'Burgundy & Gold', backgroundColor: '#4a1c24', textColor: '#f9e6c4' },
];

interface AnnouncementTabProps {
  announcement: AnnouncementContent;
  showToast: (msg: string) => void;
}

export const AnnouncementTab: React.FC<AnnouncementTabProps> = ({
  announcement,
  showToast,
}) => {
  const [annForm, setAnnForm] = useState<AnnouncementContent>(announcement);
  const [dirty, setDirty] = useState(false);
  const [remoteOutOfSync, setRemoteOutOfSync] = useState(false);
  const [savingAnn, setSavingAnn] = useState(false);
  const [resettingAnn, setResettingAnn] = useState(false);

  const annSignature = JSON.stringify(announcement);

  useEffect(() => {
    if (!dirty) {
      setAnnForm(announcement);
      setRemoteOutOfSync(false);
      return;
    }
    setRemoteOutOfSync(true);
  }, [annSignature]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateForm = (updater: (prev: AnnouncementContent) => AnnouncementContent) => {
    setDirty(true);
    setAnnForm(updater);
  };

  const handleSyncFromLive = () => {
    setAnnForm(announcement);
    setDirty(false);
    setRemoteOutOfSync(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAnn(true);
    try {
      const saved = await saveAnnouncementContent(annForm);
      setAnnForm(saved);
      setDirty(false);
      setRemoteOutOfSync(false);
      showToast('Announcement bar updated live!');
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setSavingAnn(false);
    }
  };

  const handleReset = async () => {
    setResettingAnn(true);
    try {
      await resetAnnouncementContent();
      setAnnForm(DEFAULT_ANNOUNCEMENT);
      setDirty(false);
      setRemoteOutOfSync(false);
      showToast('Announcement bar reset to default');
    } catch (err) {
      showToast(formatFirebaseError(err));
    } finally {
      setResettingAnn(false);
    }
  };

  return (
    <form className="form-grid" style={{ maxWidth: '720px' }} onSubmit={handleSave}>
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
            Visibility{dirty ? ' (Unsaved changes)' : ''}
          </span>
          <label className="checkbox-inline" htmlFor="ann-visible">
            <input
              id="ann-visible"
              type="checkbox"
              checked={annForm.visible}
              onChange={(e) =>
                updateForm((prev) => ({ ...prev, visible: e.target.checked }))
              }
            />
            <span>{annForm.visible ? 'Shown on storefront' : 'Hidden from storefront'}</span>
          </label>
        </div>
        <div className="cta-row">
          {remoteOutOfSync || dirty ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleSyncFromLive}
            >
              {remoteOutOfSync ? 'Sync Live Bar' : 'Discard Draft'}
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => updateForm((prev) => ({ ...prev, visible: !prev.visible }))}
          >
            {annForm.visible ? 'Hide Bar' : 'Show Bar'}
          </button>
        </div>
      </div>

      <div className="announcement-preview-box">
        <span className="field-label" style={{ display: 'block', marginBottom: '8px' }}>
          Live Preview {annForm.visible ? '' : '(Hidden on Storefront)'}
        </span>
        <div
          className="announcement-bar"
          style={{
            borderRadius: 'var(--radius-md)',
            opacity: annForm.visible ? 1 : 0.45,
            ...(annForm.backgroundColor ? { backgroundColor: annForm.backgroundColor } : {}),
            ...(annForm.textColor ? { color: annForm.textColor } : {}),
          }}
        >
          {annForm.text.trim() || DEFAULT_ANNOUNCEMENT.text}
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="ann-text" className="field-label">
          Announcement Text
        </label>
        <input
          id="ann-text"
          type="text"
          className="field-input"
          maxLength={180}
          placeholder={DEFAULT_ANNOUNCEMENT.text}
          value={annForm.text}
          onChange={(e) => updateForm((prev) => ({ ...prev, text: e.target.value }))}
          required
        />
      </div>

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="ann-bg-picker" className="field-label">
            Background Color
          </label>
          <div className="color-picker-row">
            <input
              id="ann-bg-picker"
              type="color"
              className="color-swatch-input"
              value={annForm.backgroundColor || '#171614'}
              onChange={(e) =>
                updateForm((prev) => ({ ...prev, backgroundColor: e.target.value }))
              }
              aria-label="Pick announcement background color"
            />
            <input
              id="ann-bg-hex"
              type="text"
              className="field-input"
              maxLength={7}
              placeholder="Theme default"
              aria-label="Announcement background hex color"
              value={annForm.backgroundColor}
              onChange={(e) =>
                updateForm((prev) => ({ ...prev, backgroundColor: e.target.value }))
              }
            />
            {annForm.backgroundColor ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => updateForm((prev) => ({ ...prev, backgroundColor: '' }))}
              >
                Auto
              </button>
            ) : null}
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="ann-fg-picker" className="field-label">
            Text Color
          </label>
          <div className="color-picker-row">
            <input
              id="ann-fg-picker"
              type="color"
              className="color-swatch-input"
              value={annForm.textColor || '#f8f6f1'}
              onChange={(e) => updateForm((prev) => ({ ...prev, textColor: e.target.value }))}
              aria-label="Pick announcement text color"
            />
            <input
              id="ann-fg-hex"
              type="text"
              className="field-input"
              maxLength={7}
              placeholder="Theme default"
              aria-label="Announcement text hex color"
              value={annForm.textColor}
              onChange={(e) => updateForm((prev) => ({ ...prev, textColor: e.target.value }))}
            />
            {annForm.textColor ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => updateForm((prev) => ({ ...prev, textColor: '' }))}
              >
                Auto
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="field-group">
        <span className="field-label" style={{ display: 'block', marginBottom: '6px' }}>
          Quick Color Presets
        </span>
        <div className="announcement-presets">
          {ANNOUNCEMENT_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={`chip ${
                annForm.backgroundColor === preset.backgroundColor &&
                annForm.textColor === preset.textColor
                  ? 'is-active'
                  : ''
              }`}
              onClick={() =>
                updateForm((prev) => ({
                  ...prev,
                  backgroundColor: preset.backgroundColor,
                  textColor: preset.textColor,
                }))
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="cta-row">
        <button type="submit" className="btn btn-primary" disabled={savingAnn || resettingAnn}>
          {savingAnn ? 'Saving...' : 'Save Announcement Bar'}
        </button>
        <button
          type="button"
          className="btn btn-outline"
          disabled={savingAnn || resettingAnn}
          onClick={handleReset}
        >
          {resettingAnn ? 'Resetting...' : 'Reset Default'}
        </button>
      </div>
    </form>
  );
};

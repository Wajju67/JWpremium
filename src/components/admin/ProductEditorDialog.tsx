import React, { useEffect, useState } from 'react';
import { PRESET_IMAGES } from '../../data/starterProducts';
import { formatFirebaseError, uploadMediaImage, upsertProduct } from '../../lib/firebase';
import { parseImageList, slugify } from '../../lib/format';
import type { ProductCategory } from '../../types';
import { NativeDialog } from '../NativeDialog';
import type { ProductFormState } from './types';

interface ProductEditorDialogProps {
  open: boolean;
  onClose: () => void;
  isNewProduct: boolean;
  initialForm: ProductFormState;
  showToast: (msg: string) => void;
}

export const ProductEditorDialog: React.FC<ProductEditorDialogProps> = ({
  open,
  onClose,
  isNewProduct,
  initialForm,
  showToast,
}) => {
  const [editForm, setEditForm] = useState<ProductFormState>(initialForm);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [editorError, setEditorError] = useState('');

  useEffect(() => {
    if (open) {
      setEditForm(initialForm);
      setEditorError('');
    }
  }, [open, initialForm]);

  const uniqueVariants = Array.from(
    new Set(
      editForm.variants
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    )
  );

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setEditorError('');
    try {
      const id = isNewProduct ? editForm.id.trim() || slugify(editForm.name) : editForm.id;
      const images = parseImageList(editForm.imagesText);
      const variants = uniqueVariants;

      const variantPrices: Record<string, number> = {};
      for (const variant of variants) {
        const raw = editForm.variantPrices[variant];
        if (raw !== undefined && raw.trim() !== '') {
          const parsed = Number(raw);
          if (Number.isFinite(parsed) && parsed >= 0) {
            variantPrices[variant] = parsed;
          }
        }
      }

      await upsertProduct(
        {
          id,
          name: editForm.name,
          category: editForm.category,
          categoryLabel: editForm.category === 'watches' ? 'Watch' : 'Jacket',
          badge: editForm.badge,
          price: Number(editForm.price),
          variantPrices,
          stockStatus: editForm.stockStatus,
          stockCount: Number(editForm.stockCount),
          subtitle: editForm.subtitle,
          variantLabel: editForm.variantLabel,
          variants,
          image: images[0] || 'images/jw-jacket-1.webp',
          images,
          description: editForm.description,
          highlights: editForm.highlightsText
            .split('\n')
            .map((h) => h.trim())
            .filter(Boolean),
          sortOrder: editForm.sortOrder,
        },
        isNewProduct
      );
      onClose();
      showToast(isNewProduct ? `Added "${editForm.name}"` : `Updated "${editForm.name}"`);
    } catch (err) {
      setEditorError(formatFirebaseError(err));
    } finally {
      setSavingProduct(false);
    }
  };

  const handleUploadProductPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setEditorError('');
    try {
      const { src, storage } = await uploadMediaImage('products', file, {
        maxWidth: 1200,
        fallbackMaxWidth: 900,
        fallbackMaxBytes: 120000,
      });
      setEditForm((prev) => ({
        ...prev,
        imagesText: prev.imagesText.trim() ? `${src}\n${prev.imagesText}` : src,
      }));
      showToast(
        storage === 'r2'
          ? 'Uploaded WebP photo to Cloudflare R2'
          : 'Compressed and added photo to gallery'
      );
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const usedInputIds = new Set<string>();

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title={isNewProduct ? 'Add New Item' : `Edit: ${editForm.name}`}
      titleId="admin-editor-title"
      variant="modal"
    >
      <form className="form-grid" onSubmit={handleSaveProduct}>
        <div className="form-row-2">
          <div className="field-group">
            <label htmlFor="ed-name" className="field-label">
              Item Name
            </label>
            <input
              id="ed-name"
              className="field-input"
              maxLength={120}
              value={editForm.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setEditForm((prev) => ({
                  ...prev,
                  name: nextName,
                  id: isNewProduct ? slugify(nextName) : prev.id,
                }));
              }}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="ed-id" className="field-label">
              Product ID (Slug)
            </label>
            <input
              id="ed-id"
              className="field-input"
              maxLength={80}
              readOnly={!isNewProduct}
              value={editForm.id}
              onChange={(e) => setEditForm((prev) => ({ ...prev, id: slugify(e.target.value) }))}
              required
            />
          </div>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label htmlFor="ed-cat" className="field-label">
              Category
            </label>
            <select
              id="ed-cat"
              className="field-select"
              value={editForm.category}
              onChange={(e) => {
                const cat = e.target.value as ProductCategory;
                setEditForm((prev) => ({
                  ...prev,
                  category: cat,
                  variantLabel: cat === 'watches' ? 'Select Strap' : 'Select Size',
                }));
              }}
            >
              <option value="jackets">Jackets</option>
              <option value="watches">Watches</option>
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="ed-badge" className="field-label">
              Badge (Optional)
            </label>
            <input
              id="ed-badge"
              className="field-input"
              maxLength={40}
              value={editForm.badge}
              onChange={(e) => setEditForm((prev) => ({ ...prev, badge: e.target.value }))}
            />
          </div>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label htmlFor="ed-price" className="field-label">
              Price (₹ INR)
            </label>
            <input
              id="ed-price"
              type="number"
              min="0"
              className="field-input"
              value={editForm.price}
              onChange={(e) => setEditForm((prev) => ({ ...prev, price: e.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label htmlFor="ed-stock" className="field-label">
              Stock Quantity
            </label>
            <input
              id="ed-stock"
              type="number"
              min="0"
              className="field-input"
              value={editForm.stockCount}
              onChange={(e) => setEditForm((prev) => ({ ...prev, stockCount: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="ed-sub" className="field-label">
            Short Subtitle
          </label>
          <input
            id="ed-sub"
            className="field-input"
            maxLength={180}
            value={editForm.subtitle}
            onChange={(e) => setEditForm((prev) => ({ ...prev, subtitle: e.target.value }))}
          />
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label htmlFor="ed-vlabel" className="field-label">
              Variant Label
            </label>
            <input
              id="ed-vlabel"
              className="field-input"
              value={editForm.variantLabel}
              onChange={(e) => setEditForm((prev) => ({ ...prev, variantLabel: e.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label htmlFor="ed-variants" className="field-label">
              Variants (comma-separated)
            </label>
            <input
              id="ed-variants"
              className="field-input"
              value={editForm.variants}
              onChange={(e) => setEditForm((prev) => ({ ...prev, variants: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="size-price-box">
          <div className="size-price-head">
            <span className="field-label">
              Price per Size / Variant (Optional — blank uses base price)
            </span>
            <button
              type="button"
              className="link-muted"
              onClick={() => setEditForm((prev) => ({ ...prev, variantPrices: {} }))}
            >
              Use base price for all
            </button>
          </div>
          <div className="size-price-grid">
            {uniqueVariants.map((variant, idx) => {
              const baseSlug = `ed-vp-${slugify(variant) || idx}`;
              const inputId = usedInputIds.has(baseSlug) ? `${baseSlug}-${idx}` : baseSlug;
              usedInputIds.add(inputId);
              return (
                <div key={variant} className="size-price-row">
                  <label htmlFor={inputId}>{variant}</label>
                  <input
                    id={inputId}
                    type="number"
                    min="0"
                    className="field-input"
                    placeholder={editForm.price ? `₹${editForm.price}` : 'Base'}
                    value={editForm.variantPrices[variant] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditForm((prev) => ({
                        ...prev,
                        variantPrices: {
                          ...prev.variantPrices,
                          [variant]: val,
                        },
                      }));
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">Quick-pick local photo from images/</span>
          <div className="preset-grid">
            {PRESET_IMAGES.map((preset) => {
              const selected = editForm.imagesText.split('\n')[0]?.trim() === preset.path;
              return (
                <button
                  key={preset.path}
                  type="button"
                  className={`preset-thumb ${selected ? 'is-selected' : ''}`}
                  aria-label={`Use ${preset.label}`}
                  onClick={() =>
                    setEditForm((prev) => ({
                      ...prev,
                      imagesText: preset.path,
                    }))
                  }
                >
                  <img src={preset.path} alt={preset.label} width={80} height={106} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-row-2">
          <div className="field-group">
            <label htmlFor="ed-images" className="field-label">
              Image Paths / URLs (one per line)
            </label>
            <textarea
              id="ed-images"
              rows={3}
              className="field-textarea"
              value={editForm.imagesText}
              onChange={(e) => setEditForm((prev) => ({ ...prev, imagesText: e.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label htmlFor="ed-upload" className="field-label">
              Or Upload Photo From Device
            </label>
            <input
              id="ed-upload"
              type="file"
              accept="image/*"
              className="field-input"
              disabled={uploadingPhoto || savingProduct}
              onChange={handleUploadProductPhoto}
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="ed-desc" className="field-label">
            Description
          </label>
          <textarea
            id="ed-desc"
            rows={3}
            className="field-textarea"
            maxLength={1500}
            value={editForm.description}
            onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
          />
        </div>

        <div className="field-group">
          <label htmlFor="ed-highlights" className="field-label">
            Highlights (one per line)
          </label>
          <textarea
            id="ed-highlights"
            rows={3}
            className="field-textarea"
            value={editForm.highlightsText}
            onChange={(e) => setEditForm((prev) => ({ ...prev, highlightsText: e.target.value }))}
          />
        </div>

        <p className={`status-text ${editorError ? 'is-error' : ''}`} role="status" aria-live="polite">
          {editorError}
        </p>

        <div className="cta-row">
          <button type="submit" className="btn btn-primary" disabled={savingProduct || uploadingPhoto}>
            {uploadingPhoto
              ? 'Uploading photo...'
              : savingProduct
                ? 'Saving...'
                : isNewProduct
                  ? 'Add Item'
                  : 'Save Changes'}
          </button>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </NativeDialog>
  );
};

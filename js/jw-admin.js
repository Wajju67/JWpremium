(() => {
  'use strict';

  const PRESET_IMAGES = [
    { path: 'images/jw-jacket-1.jpg', label: 'Jacket 1' },
    { path: 'images/jw-jacket-2.jpg', label: 'Jacket 2' },
    { path: 'images/jw-jacket-3.jpg', label: 'Jacket 3' },
    { path: 'images/jw-jacket-4.jpg', label: 'Jacket 4' },
    { path: 'images/jw-watch-1.jpg', label: 'Watch 1' },
    { path: 'images/jw-watch-2.jpg', label: 'Watch 2' },
    { path: 'images/jw-watch-3.jpg', label: 'Watch 3' },
    { path: 'images/jw-watch-4.jpg', label: 'Watch 4' },
    { path: 'images/jw-Gunderao.jpg', label: 'Gunderao' },
  ];

  const views = {
    loading: document.getElementById('admin-loading-view'),
    login: document.getElementById('admin-login-view'),
    denied: document.getElementById('admin-denied-view'),
    dashboard: document.getElementById('admin-dashboard-view'),
  };

  const userPill = document.getElementById('admin-user-pill');
  const headerSignOutBtn = document.getElementById('admin-header-signout');

  const loginForm = document.getElementById('admin-login-form');
  const loginEmail = document.getElementById('admin-login-email');
  const loginPassword = document.getElementById('admin-login-password');
  const loginSubmitBtn = document.getElementById('admin-login-submit');
  const googleSignInBtn = document.getElementById('admin-google-btn');
  const loginStatus = document.getElementById('admin-login-status');

  const deniedEmailEl = document.getElementById('denied-email');
  const deniedUidEl = document.getElementById('denied-uid');
  const copyUidBtn = document.getElementById('copy-uid-btn');
  const recheckAdminBtn = document.getElementById('recheck-admin-btn');
  const deniedSignOutBtn = document.getElementById('denied-signout-btn');
  const deniedStatus = document.getElementById('denied-status');

  const emptyCloudBanner = document.getElementById('admin-empty-cloud-banner');
  const seedCatalogBtn = document.getElementById('seed-catalog-btn');
  const seedBannerBtn = document.getElementById('seed-banner-btn');
  const addProductBtn = document.getElementById('add-product-btn');

  const kpiTotal = document.getElementById('kpi-total');
  const kpiInStock = document.getElementById('kpi-instock');
  const kpiLowStock = document.getElementById('kpi-lowstock');
  const kpiOutStock = document.getElementById('kpi-outstock');

  const HERO_PRESET_IMAGES = [
    { path: 'images/jw-hero-banner.jpg', label: 'Main Hero' },
    { path: 'images/jw-cat-jackets.jpg', label: 'Jackets Banner' },
    { path: 'images/jw-cat-watches.jpg', label: 'Watches Banner' },
    { path: 'images/jw-editorial-craft.jpg', label: 'Craft Banner' },
  ];

  const DEFAULT_HERO = {
    eyebrow: 'Autumn / Winter Edition',
    titleLine1: 'Tailored Outerwear.',
    titleLine2: 'Precision Time.',
    subtitle:
      'Architectural jackets crafted from full-grain leather and virgin wool, paired with sapphire-crystal watches built to keep pace with every hour.',
    image: 'images/jw-hero-banner.jpg',
    imageAlt: 'Model wearing a tailored J&W charcoal leather jacket and brushed steel chronograph watch',
    primaryCtaLabel: 'Shop Jackets',
    primaryCtaCategory: 'jackets',
    secondaryCtaLabel: 'Explore Watches',
    secondaryCtaCategory: 'watches',
  };

  const inventoryHeaderActions = document.getElementById('inventory-header-actions');
  const tabInventory = document.getElementById('tab-inventory');
  const tabArrange = document.getElementById('tab-arrange');
  const tabOrders = document.getElementById('tab-orders');
  const tabHero = document.getElementById('tab-hero');
  const tabInventoryCount = document.getElementById('tab-inventory-count');
  const tabOrdersCount = document.getElementById('tab-orders-count');
  const panelInventory = document.getElementById('panel-inventory');
  const panelArrange = document.getElementById('panel-arrange');
  const panelOrders = document.getElementById('panel-orders');
  const panelHero = document.getElementById('panel-hero');

  const arrangeList = document.getElementById('arrange-list');
  const arrangeCategoryFilter = document.getElementById('arrange-category-filter');
  const arrangeSaveBtn = document.getElementById('arrange-save-btn');
  const arrangeResetBtn = document.getElementById('arrange-reset-btn');
  const arrangeDirtyStatus = document.getElementById('arrange-dirty-status');

  const heroForm = document.getElementById('hero-editor-form');
  const heroResetBtn = document.getElementById('hero-reset-btn');
  const heroSaveBtn = document.getElementById('hero-save-btn');
  const heroFormStatus = document.getElementById('hero-form-status');
  const heroEyebrowInput = document.getElementById('hero-eyebrow-input');
  const heroTitle1Input = document.getElementById('hero-title1-input');
  const heroTitle2Input = document.getElementById('hero-title2-input');
  const heroSubtitleInput = document.getElementById('hero-subtitle-input');
  const heroCta1Label = document.getElementById('hero-cta1-label');
  const heroCta1Cat = document.getElementById('hero-cta1-cat');
  const heroCta2Label = document.getElementById('hero-cta2-label');
  const heroCta2Cat = document.getElementById('hero-cta2-cat');
  const heroImageInput = document.getElementById('hero-image-input');
  const heroUploadBtn = document.getElementById('hero-upload-btn');
  const heroImageFile = document.getElementById('hero-image-file');
  const heroUploadBadge = document.getElementById('hero-upload-badge');
  const heroUploadLabel = document.getElementById('hero-upload-label');
  const heroUploadClear = document.getElementById('hero-upload-clear');
  const heroImagePresetsEl = document.getElementById('hero-image-presets');
  const heroAltInput = document.getElementById('hero-alt-input');
  const heroPreviewImg = document.getElementById('hero-preview-img');
  const heroPreviewEyebrow = document.getElementById('hero-preview-eyebrow');
  const heroPreviewLine1 = document.getElementById('hero-preview-line1');
  const heroPreviewLine2 = document.getElementById('hero-preview-line2');
  const heroPreviewSubtitle = document.getElementById('hero-preview-subtitle');
  const heroPreviewCta1 = document.getElementById('hero-preview-cta1');
  const heroPreviewCta2 = document.getElementById('hero-preview-cta2');

  const searchInput = document.getElementById('admin-search-input');
  const categoryFilter = document.getElementById('admin-category-filter');
  const stockFilter = document.getElementById('admin-stock-filter');
  const tableBody = document.getElementById('admin-table-body');

  const kpiOrdersTotal = document.getElementById('kpi-orders-total');
  const kpiOrdersPlaced = document.getElementById('kpi-orders-placed');
  const kpiOrdersFulfilled = document.getElementById('kpi-orders-fulfilled');
  const kpiOrdersRevenue = document.getElementById('kpi-orders-revenue');
  const ordersSearchInput = document.getElementById('orders-search-input');
  const ordersStatusFilter = document.getElementById('orders-status-filter');
  const ordersTableBody = document.getElementById('orders-table-body');

  const editorDialog = document.getElementById('product-editor-dialog');
  const editorTitle = document.getElementById('product-editor-title');
  const editorForm = document.getElementById('product-editor-form');
  const editModeInput = document.getElementById('edit-mode');
  const editSortOrderInput = document.getElementById('edit-sort-order');
  const prodNameInput = document.getElementById('prod-name');
  const prodCategoryInput = document.getElementById('prod-category');
  const prodBadgeInput = document.getElementById('prod-badge');
  const prodPriceInput = document.getElementById('prod-price');
  const prodStockStatusInput = document.getElementById('prod-stock-status');
  const prodStockCountInput = document.getElementById('prod-stock-count');
  const prodIdInput = document.getElementById('prod-id');
  const prodPositionMode = document.getElementById('prod-position-mode');
  const prodPositionCustomWrap = document.getElementById('prod-position-custom-wrap');
  const prodPositionNum = document.getElementById('prod-position-num');
  const prodSubtitleInput = document.getElementById('prod-subtitle');
  const prodVariantLabelInput = document.getElementById('prod-variant-label');
  const prodVariantsInput = document.getElementById('prod-variants');
  const prodUploadDropzone = document.getElementById('prod-upload-dropzone');
  const prodImageFile = document.getElementById('prod-image-file');
  const prodUploadBtn = document.getElementById('prod-upload-btn');
  const prodImageInput = document.getElementById('prod-image');
  const prodAddImageBtn = document.getElementById('prod-add-image-btn');
  const prodGalleryList = document.getElementById('prod-gallery-list');
  const prodGalleryCount = document.getElementById('prod-gallery-count');
  const imagePresetsEl = document.getElementById('admin-image-presets');
  const prodDescriptionInput = document.getElementById('prod-description');
  const prodHighlightsInput = document.getElementById('prod-highlights');
  const editorFormStatus = document.getElementById('editor-form-status');
  const editorSaveBtn = document.getElementById('editor-save-btn');
  const editorCancelBtn = document.getElementById('editor-cancel-btn');

  const deleteDialog = document.getElementById('delete-confirm-dialog');
  const deleteItemNameEl = document.getElementById('delete-item-name');
  const deleteStatusEl = document.getElementById('delete-status');
  const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

  const orderDetailsDialog = document.getElementById('order-details-dialog');
  const orderDetailsTitle = document.getElementById('order-details-title');
  const orderDetailsBody = document.getElementById('order-details-body');

  let allProducts = [];
  let allOrders = [];
  let arrangeOrderIds = [];
  let arrangeDirty = false;
  let dragSourceId = null;
  let unsubscribeProducts = null;
  let unsubscribeOrders = null;
  let unsubscribeHero = null;
  let pendingDeleteId = null;
  let idTouchedManually = false;
  let variantsTouchedManually = false;
  let editingGalleryImages = [];
  let heroUploadedImage = '';
  let toastTimer = null;

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  }

  function formatOrderDate(millis) {
    if (!millis) return 'Just now';
    return new Date(millis).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  function setStatus(el, text, isError = false) {
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('is-error', isError);
  }

  function showView(name) {
    Object.entries(views).forEach(([key, section]) => {
      if (section) section.hidden = key !== name;
    });
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70);
  }

  function setupDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) {
          dialog.close();
        }
      });
    }
  }

  function getFilteredProducts() {
    const term = (searchInput?.value || '').trim().toLowerCase();
    const cat = categoryFilter?.value || 'all';
    const stock = stockFilter?.value || 'all';

    return allProducts.filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (stock !== 'all' && item.stockStatus !== stock) return false;
      if (!term) return true;
      return (
        (item.name || '').toLowerCase().includes(term) ||
        (item.id || '').toLowerCase().includes(term) ||
        (item.subtitle || '').toLowerCase().includes(term)
      );
    });
  }

  function renderKpis() {
    const total = allProducts.length;
    const inStock = allProducts.filter((p) => p.stockStatus === 'in_stock').length;
    const lowStock = allProducts.filter((p) => p.stockStatus === 'low_stock').length;
    const outStock = allProducts.filter((p) => p.stockStatus === 'out_of_stock').length;

    if (kpiTotal) kpiTotal.textContent = String(total);
    if (kpiInStock) kpiInStock.textContent = String(inStock);
    if (kpiLowStock) kpiLowStock.textContent = String(lowStock);
    if (kpiOutStock) kpiOutStock.textContent = String(outStock);
    if (tabInventoryCount) tabInventoryCount.textContent = String(total);

    const isEmpty = total === 0;
    if (emptyCloudBanner) emptyCloudBanner.hidden = !isEmpty;
    if (seedCatalogBtn) seedCatalogBtn.hidden = !isEmpty;
  }

  function renderTable() {
    if (!tableBody) return;
    const items = getFilteredProducts();

    if (allProducts.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5" class="admin-table-empty">
            No items in Cloud Firestore yet. Click <strong>Import Starter 8 Items</strong> or <strong>+ Add New Item</strong> above.
          </td>
        </tr>
      `;
      return;
    }

    if (items.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5" class="admin-table-empty">No items match your current search or filter.</td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = items
      .map((item) => {
        const safeId = escapeHtml(item.id);
        const safeName = escapeHtml(item.name);
        const safeImage = escapeHtml(item.image || 'images/jw-jacket-1.jpg');
        const safeCategory = escapeHtml(item.categoryLabel || item.category);
        const badgeText = item.badge ? ` · ${escapeHtml(item.badge)}` : '';
        const photoCount = Array.isArray(item.images) && item.images.length > 1
          ? ` · ${item.images.length} photos`
          : '';
        const stockStatus = item.stockStatus || 'in_stock';
        const stockCount = typeof item.stockCount === 'number' ? item.stockCount : 12;

        return `
          <tr data-product-id="${safeId}">
            <th scope="row">
              <div class="admin-item-cell">
                <img class="admin-item-thumb" src="${safeImage}" alt="${safeName}" width="48" height="62" loading="lazy">
                <div>
                  <span class="admin-item-name">${safeName}</span>
                  <span class="admin-item-meta">${safeCategory}${badgeText}${photoCount}</span>
                </div>
              </div>
            </th>
            <td>
              <div class="admin-inline-price-wrap">
                <span class="admin-currency-prefix" aria-hidden="true">₹</span>
                <input
                  type="number"
                  class="admin-inline-input admin-inline-input--price"
                  min="0"
                  max="10000000"
                  step="1"
                  value="${Number(item.price || 0)}"
                  data-inline-field="price"
                  data-id="${safeId}"
                  aria-label="Price in INR for ${safeName}"
                >
              </div>
            </td>
            <td>
              <select
                class="admin-inline-select"
                data-inline-field="stockStatus"
                data-stock="${escapeHtml(stockStatus)}"
                data-id="${safeId}"
                aria-label="Stock availability for ${safeName}"
              >
                <option value="in_stock" ${stockStatus === 'in_stock' ? 'selected' : ''}>In Stock</option>
                <option value="low_stock" ${stockStatus === 'low_stock' ? 'selected' : ''}>Low Stock</option>
                <option value="out_of_stock" ${stockStatus === 'out_of_stock' ? 'selected' : ''}>Out of Stock</option>
              </select>
            </td>
            <td>
              <input
                type="number"
                class="admin-inline-input admin-inline-input--qty"
                min="0"
                max="100000"
                step="1"
                value="${stockCount}"
                data-inline-field="stockCount"
                data-id="${safeId}"
                aria-label="Stock quantity for ${safeName}"
              >
            </td>
            <td>
              <div class="admin-row-actions">
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  data-admin-action="edit"
                  data-id="${safeId}"
                  aria-label="Edit ${safeName}"
                >
                  Edit
                </button>
                <button
                  type="button"
                  class="admin-btn-danger-outline"
                  data-admin-action="delete"
                  data-id="${safeId}"
                  aria-label="Remove ${safeName}"
                >
                  Remove
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  const MAX_PRODUCT_IMAGES = 10;

  function renderImagePresets() {
    if (!imagePresetsEl) return;
    imagePresetsEl.innerHTML = PRESET_IMAGES.map(
      (preset) => `
        <button
          type="button"
          class="admin-preset-btn ${editingGalleryImages.includes(preset.path) ? 'is-selected' : ''}"
          data-preset-image="${escapeHtml(preset.path)}"
          aria-label="Add ${escapeHtml(preset.label)}"
        >
          <img src="${escapeHtml(preset.path)}" alt="${escapeHtml(preset.label)}" width="80" height="106">
        </button>
      `
    ).join('');
  }

  function renderGalleryEditor() {
    if (prodGalleryCount) {
      prodGalleryCount.textContent = `${editingGalleryImages.length} / ${MAX_PRODUCT_IMAGES}`;
    }
    if (prodGalleryList) {
      if (editingGalleryImages.length === 0) {
        prodGalleryList.innerHTML = '<p class="admin-helper-text">No images yet. Add a URL above or pick a preset below.</p>';
      } else {
        prodGalleryList.innerHTML = editingGalleryImages
          .map((url, idx) => {
            const safeUrl = escapeHtml(url);
            const isMain = idx === 0;
            return `
              <div class="admin-gallery-card ${isMain ? 'is-primary' : ''}">
                <img class="admin-gallery-thumb" src="${safeUrl}" alt="Product photo ${idx + 1}" width="120" height="160">
                ${isMain ? '<span class="admin-gallery-badge">Main</span>' : ''}
                <button
                  type="button"
                  class="admin-gallery-remove"
                  data-gallery-remove="${idx}"
                  aria-label="Remove photo ${idx + 1}"
                >&times;</button>
                ${
                  isMain
                    ? ''
                    : `<button
                        type="button"
                        class="admin-gallery-make-main"
                        data-gallery-main="${idx}"
                        aria-label="Set photo ${idx + 1} as main"
                      >Set Main</button>`
                }
              </div>
            `;
          })
          .join('');
      }
    }
    renderImagePresets();
  }

  const MAX_PRODUCT_IMAGE_CHARS = 140000;
  const MAX_PRODUCT_GALLERY_BYTES = 750000;
  const MAX_HERO_IMAGE_CHARS = 240000;

  async function decodeImageSource(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        return await createImageBitmap(file);
      } catch {
        // Fallback to Image element
      }
    }
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not decode this image file.'));
      };
      img.src = objectUrl;
    });
  }

  async function optimizeUploadedImageFile(
    file,
    { maxDimension = 760, maxChars = MAX_PRODUCT_IMAGE_CHARS, targetChars = 75000 } = {}
  ) {
    if (!file || !String(file.type || '').startsWith('image/')) {
      throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
    }
    if (file.size > 20 * 1024 * 1024) {
      throw new Error('Image is too large (max 20 MB raw file).');
    }

    const source = await decodeImageSource(file);
    try {
      const srcWidth = source.width || source.naturalWidth || 1;
      const srcHeight = source.height || source.naturalHeight || 1;

      const attempts = [
        { dim: maxDimension, quality: 0.80 },
        { dim: Math.round(maxDimension * 0.84), quality: 0.72 },
        { dim: Math.round(maxDimension * 0.68), quality: 0.64 },
        { dim: Math.round(maxDimension * 0.54), quality: 0.56 },
      ];

      let bestDataUrl = '';
      for (const attempt of attempts) {
        const scale = Math.min(1, attempt.dim / Math.max(srcWidth, srcHeight));
        const width = Math.max(1, Math.round(srcWidth * scale));
        const height = Math.max(1, Math.round(srcHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Browser canvas is unavailable.');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(source, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/webp', attempt.quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
        }

        if (!bestDataUrl || dataUrl.length < bestDataUrl.length) {
          bestDataUrl = dataUrl;
        }
        if (dataUrl.length <= targetChars) {
          return dataUrl;
        }
      }

      if (bestDataUrl && bestDataUrl.length <= maxChars) {
        return bestDataUrl;
      }
      throw new Error('Photo could not be compressed small enough. Try a smaller photo.');
    } finally {
      if (typeof source.close === 'function') {
        source.close();
      }
    }
  }

  function getGalleryPayloadBytes(list) {
    return (list || []).reduce((sum, item) => sum + String(item || '').length, 0);
  }

  function addGalleryImage(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!url) return false;
    if (editingGalleryImages.includes(url)) {
      showToast('That photo is already in the gallery.');
      return false;
    }
    if (editingGalleryImages.length >= MAX_PRODUCT_IMAGES) {
      showToast(`Maximum ${MAX_PRODUCT_IMAGES} images per product.`);
      return false;
    }
    if (getGalleryPayloadBytes(editingGalleryImages) + url.length > MAX_PRODUCT_GALLERY_BYTES) {
      setStatus(
        editorFormStatus,
        'Total photo upload size limit reached for this item. Remove a photo or use image URLs.',
        true
      );
      return false;
    }
    editingGalleryImages.push(url);
    renderGalleryEditor();
    return true;
  }

  async function handleProductFilesUpload(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const remainingSlots = MAX_PRODUCT_IMAGES - editingGalleryImages.length;
    if (remainingSlots <= 0) {
      showToast(`Maximum ${MAX_PRODUCT_IMAGES} images per product.`);
      return;
    }

    const toProcess = files.slice(0, remainingSlots);
    if (prodUploadBtn) prodUploadBtn.disabled = true;
    setStatus(editorFormStatus, `Optimizing ${toProcess.length} photo(s)...`);

    let addedCount = 0;
    try {
      for (const file of toProcess) {
        const dataUrl = await optimizeUploadedImageFile(file, {
          maxDimension: 760,
          maxChars: MAX_PRODUCT_IMAGE_CHARS,
          targetChars: 75000,
        });
        if (addGalleryImage(dataUrl)) {
          addedCount += 1;
        } else {
          break;
        }
      }
      if (addedCount > 0) {
        setStatus(editorFormStatus, '');
        showToast(`Added ${addedCount} uploaded ${addedCount === 1 ? 'photo' : 'photos'}.`);
      }
    } catch (err) {
      setStatus(editorFormStatus, err?.message || 'Could not process uploaded image.', true);
    } finally {
      if (prodUploadBtn) prodUploadBtn.disabled = false;
      if (prodImageFile) prodImageFile.value = '';
    }
  }

  function promoteGalleryImage(index) {
    if (index <= 0 || index >= editingGalleryImages.length) return;
    const [picked] = editingGalleryImages.splice(index, 1);
    editingGalleryImages.unshift(picked);
    renderGalleryEditor();
  }

  function removeGalleryImage(index) {
    if (index < 0 || index >= editingGalleryImages.length) return;
    editingGalleryImages.splice(index, 1);
    renderGalleryEditor();
  }

  function syncPositionControls() {
    if (!prodPositionMode || !prodPositionCustomWrap) return;
    prodPositionCustomWrap.hidden = prodPositionMode.value !== 'custom';
  }

  function openCreateDialog() {
    if (!editorDialog) return;
    editModeInput.value = 'create';
    editorTitle.textContent = 'Add New Item';
    editorSaveBtn.textContent = 'Add Item';
    setStatus(editorFormStatus, '');

    idTouchedManually = false;
    variantsTouchedManually = false;

    const maxSort = allProducts.reduce((max, p) => Math.max(max, Number(p.sortOrder || 0)), 0);
    editSortOrderInput.value = String(maxSort + 1);

    if (prodPositionMode) prodPositionMode.value = 'end';
    if (prodPositionNum) {
      prodPositionNum.max = String(allProducts.length + 1);
      prodPositionNum.value = String(allProducts.length + 1);
    }
    syncPositionControls();

    prodNameInput.value = '';
    prodCategoryInput.value = 'jackets';
    prodBadgeInput.value = '';
    prodPriceInput.value = '';
    prodStockStatusInput.value = 'in_stock';
    prodStockCountInput.value = '12';
    prodIdInput.value = '';
    prodIdInput.readOnly = false;
    prodSubtitleInput.value = '';
    prodVariantLabelInput.value = 'Select Size';
    prodVariantsInput.value = 'S, M, L, XL';
    prodImageInput.value = '';
    prodDescriptionInput.value = '';
    prodHighlightsInput.value = '';
    editingGalleryImages = ['images/jw-jacket-1.jpg'];
    renderGalleryEditor();

    editorDialog.showModal();
  }

  function openEditDialog(productId) {
    const product = allProducts.find((p) => p.id === productId);
    if (!product || !editorDialog) return;

    editModeInput.value = 'edit';
    editorTitle.textContent = `Edit: ${product.name}`;
    editorSaveBtn.textContent = 'Save Changes';
    setStatus(editorFormStatus, '');

    idTouchedManually = true;
    variantsTouchedManually = true;
    editSortOrderInput.value = String(Number(product.sortOrder || 0));

    const currentPos = Math.max(1, allProducts.findIndex((p) => p.id === product.id) + 1);
    if (prodPositionMode) prodPositionMode.value = 'custom';
    if (prodPositionNum) {
      prodPositionNum.max = String(Math.max(1, allProducts.length));
      prodPositionNum.value = String(currentPos);
    }
    syncPositionControls();

    prodNameInput.value = product.name || '';
    prodCategoryInput.value = product.category === 'watches' ? 'watches' : 'jackets';
    prodBadgeInput.value = product.badge || '';
    prodPriceInput.value = String(Number(product.price || 0));
    prodStockStatusInput.value = product.stockStatus || 'in_stock';
    prodStockCountInput.value = String(
      typeof product.stockCount === 'number' ? product.stockCount : 12
    );
    prodIdInput.value = product.id;
    prodIdInput.readOnly = true;
    prodSubtitleInput.value = product.subtitle || '';
    prodVariantLabelInput.value =
      product.variantLabel || (prodCategoryInput.value === 'watches' ? 'Select Strap' : 'Select Size');
    prodVariantsInput.value = Array.isArray(product.variants) ? product.variants.join(', ') : '';
    prodImageInput.value = '';
    prodDescriptionInput.value = product.description || '';
    prodHighlightsInput.value = Array.isArray(product.highlights)
      ? product.highlights.join('\n')
      : '';
    const initialImages =
      Array.isArray(product.images) && product.images.length
        ? product.images.filter(Boolean)
        : [product.image || 'images/jw-jacket-1.jpg'];
    editingGalleryImages = Array.from(new Set(initialImages)).slice(0, MAX_PRODUCT_IMAGES);
    renderGalleryEditor();

    editorDialog.showModal();
  }

  function openDeleteDialog(productId) {
    const product = allProducts.find((p) => p.id === productId);
    if (!product || !deleteDialog) return;

    pendingDeleteId = product.id;
    if (deleteItemNameEl) deleteItemNameEl.textContent = product.name;
    setStatus(deleteStatusEl, '');
    confirmDeleteBtn.disabled = false;
    deleteDialog.showModal();
  }

  async function handleInlineUpdate(target) {
    const fb = window.JWFirebase;
    if (!fb) return;

    const productId = target.dataset.id;
    const field = target.dataset.inlineField;
    const product = allProducts.find((p) => p.id === productId);
    if (!product || !field) return;

    const patch = {};
    if (field === 'price') {
      const val = Number(target.value);
      if (!Number.isFinite(val) || val < 0) {
        showToast('Enter a valid price (0 or greater).');
        target.value = String(product.price);
        return;
      }
      if (val === Number(product.price)) return;
      patch.price = val;
    } else if (field === 'stockStatus') {
      patch.stockStatus = target.value;
      target.dataset.stock = target.value;
    } else if (field === 'stockCount') {
      const qty = Math.floor(Number(target.value));
      if (!Number.isFinite(qty) || qty < 0) {
        showToast('Enter a valid stock quantity (0 or greater).');
        target.value = String(product.stockCount);
        return;
      }
      if (qty === Number(product.stockCount)) return;
      patch.stockCount = qty;
      if (qty === 0) {
        patch.stockStatus = 'out_of_stock';
      } else if (product.stockStatus === 'out_of_stock') {
        patch.stockStatus = qty <= 3 ? 'low_stock' : 'in_stock';
      }
    }

    target.disabled = true;
    try {
      await fb.updateProductFields(productId, patch);
      showToast(`Updated "${product.name}".`);
    } catch (err) {
      showToast(fb.formatError(err));
      renderTable();
    } finally {
      target.disabled = false;
    }
  }

  async function handleSeedCatalog(buttonEl) {
    const fb = window.JWFirebase;
    const starter = window.JW_PRODUCTS || [];
    if (!fb || starter.length === 0) return;

    if (buttonEl) buttonEl.disabled = true;
    try {
      const count = await fb.seedDefaultProducts(starter);
      showToast(
        count > 0
          ? `Imported ${count} starter item(s) to Cloud Firestore.`
          : 'Starter catalog is already imported.'
      );
    } catch (err) {
      showToast(fb.formatError(err));
    } finally {
      if (buttonEl) buttonEl.disabled = false;
    }
  }

  function switchAdminTab(tabName) {
    const activeTab =
      tabName === 'orders'
        ? 'orders'
        : tabName === 'arrange'
          ? 'arrange'
          : tabName === 'hero'
            ? 'hero'
            : 'inventory';
    const tabsMap = [
      { key: 'inventory', btn: tabInventory, panel: panelInventory },
      { key: 'arrange', btn: tabArrange, panel: panelArrange },
      { key: 'orders', btn: tabOrders, panel: panelOrders },
      { key: 'hero', btn: tabHero, panel: panelHero },
    ];

    for (const entry of tabsMap) {
      const selected = entry.key === activeTab;
      if (entry.btn) {
        entry.btn.setAttribute('aria-selected', String(selected));
        entry.btn.tabIndex = selected ? 0 : -1;
      }
      if (entry.panel) {
        entry.panel.hidden = !selected;
      }
    }

    if (inventoryHeaderActions) {
      inventoryHeaderActions.hidden = activeTab !== 'inventory';
    }
  }

  function syncArrangeDirtyUI() {
    if (arrangeSaveBtn) arrangeSaveBtn.disabled = !arrangeDirty;
    if (arrangeResetBtn) arrangeResetBtn.hidden = !arrangeDirty;
    if (arrangeDirtyStatus) {
      arrangeDirtyStatus.classList.toggle('is-dirty', arrangeDirty);
      arrangeDirtyStatus.textContent = arrangeDirty
        ? 'Unsaved order changes — click Save Display Order to apply to your store.'
        : 'Storefront order is up to date.';
    }
  }

  function syncArrangeOrderFromProducts(force = false) {
    if (arrangeDirty && !force) return;
    arrangeOrderIds = allProducts.map((p) => p.id);
    arrangeDirty = false;
    syncArrangeDirtyUI();
    renderArrangeList();
  }

  function getStockLabel(product) {
    if (product.stockStatus === 'out_of_stock') return 'Out of Stock';
    if (product.stockStatus === 'low_stock') return 'Low Stock';
    return 'In Stock';
  }

  function renderArrangeList() {
    if (!arrangeList) return;
    if (allProducts.length === 0) {
      arrangeList.innerHTML =
        '<li class="admin-table-empty">No products in Cloud Firestore yet. Import or add items first.</li>';
      return;
    }

    const filterCat = arrangeCategoryFilter?.value || 'all';
    const byId = new Map(allProducts.map((p) => [p.id, p]));
    const orderedProducts = arrangeOrderIds.map((id) => byId.get(id)).filter(Boolean);
    for (const p of allProducts) {
      if (!arrangeOrderIds.includes(p.id)) {
        orderedProducts.push(p);
        arrangeOrderIds.push(p.id);
      }
    }

    const visible = orderedProducts
      .map((product, fullIdx) => ({ product, fullIdx }))
      .filter(({ product }) => filterCat === 'all' || product.category === filterCat);

    if (visible.length === 0) {
      arrangeList.innerHTML = '<li class="admin-table-empty">No items in this category.</li>';
      return;
    }

    const totalCount = orderedProducts.length;
    arrangeList.innerHTML = visible
      .map(({ product, fullIdx }, visibleIdx) => {
        const safeId = escapeHtml(product.id);
        const safeName = escapeHtml(product.name);
        const safeImg = escapeHtml(product.image || 'images/jw-jacket-1.jpg');
        const stockLabel = getStockLabel(product);
        const isFirst = visibleIdx === 0;
        const isLast = visibleIdx === visible.length - 1;

        return `
          <li class="arrange-row" draggable="true" data-arrange-id="${safeId}">
            <span class="arrange-handle" title="Drag to reorder" aria-hidden="true">⋮⋮</span>
            <div class="arrange-pos-group">
              <span class="arrange-pos-label">#</span>
              <input
                type="number"
                class="arrange-pos-input"
                min="1"
                max="${totalCount}"
                step="1"
                value="${fullIdx + 1}"
                data-arrange-pos="${safeId}"
                aria-label="Display slot number for ${safeName}"
              >
            </div>
            <div class="admin-item-cell">
              <img class="admin-item-thumb" src="${safeImg}" alt="${safeName}" width="48" height="62" loading="lazy">
              <div>
                <span class="admin-item-name">${safeName}</span>
                <span class="admin-item-meta">${escapeHtml(product.categoryLabel || product.category)} · ${formatMoney(product.price)} · ${escapeHtml(stockLabel)}</span>
              </div>
            </div>
            <div class="arrange-controls">
              <button
                type="button"
                class="arrange-move-btn"
                data-arrange-move="top"
                data-id="${safeId}"
                aria-label="Move ${safeName} to first position"
                ${fullIdx === 0 ? 'disabled' : ''}
              >
                Top
              </button>
              <button
                type="button"
                class="arrange-move-btn"
                data-arrange-move="up"
                data-id="${safeId}"
                aria-label="Move ${safeName} up"
                ${isFirst ? 'disabled' : ''}
              >
                &uarr; Up
              </button>
              <button
                type="button"
                class="arrange-move-btn"
                data-arrange-move="down"
                data-id="${safeId}"
                aria-label="Move ${safeName} down"
                ${isLast ? 'disabled' : ''}
              >
                &darr; Down
              </button>
            </div>
          </li>
        `;
      })
      .join('');
  }

  function moveArrangeItemTo(productId, targetFullIndex) {
    const currentIdx = arrangeOrderIds.indexOf(productId);
    if (currentIdx === -1) return;
    const bounded = Math.max(0, Math.min(arrangeOrderIds.length - 1, targetFullIndex));
    if (bounded === currentIdx) return;

    const [moved] = arrangeOrderIds.splice(currentIdx, 1);
    arrangeOrderIds.splice(bounded, 0, moved);
    arrangeDirty = true;
    syncArrangeDirtyUI();
    renderArrangeList();
  }

  function moveArrangeRelative(productId, direction) {
    if (direction === 'top') {
      moveArrangeItemTo(productId, 0);
      return;
    }

    const filterCat = arrangeCategoryFilter?.value || 'all';
    const byId = new Map(allProducts.map((p) => [p.id, p]));
    const visibleIndices = arrangeOrderIds
      .map((id, idx) => ({ id, idx, product: byId.get(id) }))
      .filter((entry) => entry.product && (filterCat === 'all' || entry.product.category === filterCat));

    const posInVisible = visibleIndices.findIndex((entry) => entry.id === productId);
    if (posInVisible === -1) return;

    const neighborPos = direction === 'up' ? posInVisible - 1 : posInVisible + 1;
    if (neighborPos < 0 || neighborPos >= visibleIndices.length) return;

    const targetFullIndex = visibleIndices[neighborPos].idx;
    moveArrangeItemTo(productId, targetFullIndex);
  }

  async function saveArrangeOrder() {
    const fb = window.JWFirebase;
    if (!fb || typeof fb.saveProductOrder !== 'function' || arrangeOrderIds.length === 0) return;

    if (arrangeSaveBtn) {
      arrangeSaveBtn.disabled = true;
      arrangeSaveBtn.textContent = 'Saving...';
    }
    try {
      await fb.saveProductOrder(arrangeOrderIds);
      arrangeDirty = false;
      syncArrangeDirtyUI();
      showToast('Storefront display order saved!');
    } catch (err) {
      showToast(fb.formatError(err));
      if (arrangeSaveBtn) arrangeSaveBtn.disabled = false;
    } finally {
      if (arrangeSaveBtn) arrangeSaveBtn.textContent = 'Save Display Order';
    }
  }

  function getFilteredOrders() {
    const term = (ordersSearchInput?.value || '').trim().toLowerCase();
    const status = ordersStatusFilter?.value || 'all';

    return allOrders.filter((order) => {
      const orderStatus = order.status || 'placed';
      if (status !== 'all' && orderStatus !== status) return false;
      if (!term) return true;

      const addr = order.shippingAddress || {};
      const itemsText = (order.items || []).map((i) => i.name || '').join(' ').toLowerCase();
      return (
        (order.id || '').toLowerCase().includes(term) ||
        (order.customerName || '').toLowerCase().includes(term) ||
        (order.customerEmail || '').toLowerCase().includes(term) ||
        (addr.fullName || '').toLowerCase().includes(term) ||
        (addr.phone || '').toLowerCase().includes(term) ||
        (addr.city || '').toLowerCase().includes(term) ||
        itemsText.includes(term)
      );
    });
  }

  function renderOrdersKpis() {
    const total = allOrders.length;
    const placed = allOrders.filter((o) => (o.status || 'placed') === 'placed').length;
    const fulfilled = allOrders.filter(
      (o) => o.status === 'shipped' || o.status === 'delivered'
    ).length;
    const revenue = allOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.subtotal || 0), 0);

    if (kpiOrdersTotal) kpiOrdersTotal.textContent = String(total);
    if (kpiOrdersPlaced) kpiOrdersPlaced.textContent = String(placed);
    if (kpiOrdersFulfilled) kpiOrdersFulfilled.textContent = String(fulfilled);
    if (kpiOrdersRevenue) kpiOrdersRevenue.textContent = formatMoney(revenue);
    if (tabOrdersCount) tabOrdersCount.textContent = String(total);
  }

  function renderOrdersTable() {
    if (!ordersTableBody) return;
    const orders = getFilteredOrders();

    if (allOrders.length === 0) {
      ordersTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="admin-table-empty">No customer orders placed yet.</td>
        </tr>
      `;
      return;
    }

    if (orders.length === 0) {
      ordersTableBody.innerHTML = `
        <tr>
          <td colspan="6" class="admin-table-empty">No orders match your current search or filter.</td>
        </tr>
      `;
      return;
    }

    ordersTableBody.innerHTML = orders
      .map((order) => {
        const safeId = escapeHtml(order.id);
        const shortId = escapeHtml(order.id.slice(0, 8).toUpperCase());
        const addr = order.shippingAddress || {};
        const customerName = escapeHtml(addr.fullName || order.customerName || 'Customer');
        const customerEmail = escapeHtml(order.customerEmail || '');
        const customerPhone = escapeHtml(addr.phone || '');
        const cityLine = [addr.city, addr.state, addr.postalCode].filter(Boolean).join(', ');
        const items = Array.isArray(order.items) ? order.items : [];
        const currentStatus = order.status || 'placed';

        return `
          <tr data-order-id="${safeId}">
            <th scope="row">
              <div class="order-customer-block">
                <span class="order-customer-name">#${shortId}</span>
                <span class="order-sub-line">${escapeHtml(formatOrderDate(order.createdMillis))}</span>
              </div>
            </th>
            <td>
              <div class="order-customer-block">
                <span class="order-customer-name">${customerName}</span>
                ${customerEmail ? `<span class="order-sub-line">${customerEmail}</span>` : ''}
                ${customerPhone ? `<span class="order-sub-line">${customerPhone}</span>` : ''}
                ${cityLine ? `<span class="order-sub-line">${escapeHtml(cityLine)}</span>` : ''}
              </div>
            </td>
            <td>
              <ul class="order-items-list">
                ${items
                  .map(
                    (it) =>
                      `<li>${Number(it.qty || 1)}&times; ${escapeHtml(it.name)} <span class="order-sub-line">(${escapeHtml(it.variant || 'Standard')})</span></li>`
                  )
                  .join('')}
              </ul>
            </td>
            <td class="order-total-cell">${formatMoney(order.subtotal)}</td>
            <td>
              <select
                class="admin-inline-select"
                data-order-status="${escapeHtml(currentStatus)}"
                data-order-id="${safeId}"
                aria-label="Order status for order ${shortId}"
              >
                <option value="placed" ${currentStatus === 'placed' ? 'selected' : ''}>Placed</option>
                <option value="processing" ${currentStatus === 'processing' ? 'selected' : ''}>Processing</option>
                <option value="shipped" ${currentStatus === 'shipped' ? 'selected' : ''}>Shipped</option>
                <option value="delivered" ${currentStatus === 'delivered' ? 'selected' : ''}>Delivered</option>
                <option value="cancelled" ${currentStatus === 'cancelled' ? 'selected' : ''}>Cancelled</option>
              </select>
            </td>
            <td>
              <button
                type="button"
                class="btn btn-outline btn-sm"
                data-order-action="view"
                data-id="${safeId}"
                aria-label="View details for order ${shortId}"
              >
                View
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function openOrderDetailsDialog(orderId) {
    const order = allOrders.find((o) => o.id === orderId);
    if (!order || !orderDetailsDialog || !orderDetailsBody) return;

    const shortId = order.id.slice(0, 8).toUpperCase();
    const addr = order.shippingAddress || {};
    const items = Array.isArray(order.items) ? order.items : [];
    const statusLabel = (order.status || 'placed').toUpperCase();

    if (orderDetailsTitle) {
      orderDetailsTitle.textContent = `Order #${shortId}`;
    }

    orderDetailsBody.innerHTML = `
      <div class="order-detail-sections">
        <div class="order-detail-card">
          <h2 class="order-detail-heading">Order Summary</h2>
          <div><strong>Order ID:</strong> <code>${escapeHtml(order.id)}</code></div>
          <div><strong>Placed:</strong> ${escapeHtml(formatOrderDate(order.createdMillis))}</div>
          <div><strong>Status:</strong> ${escapeHtml(statusLabel)}</div>
        </div>

        <div class="order-detail-card">
          <h2 class="order-detail-heading">Customer &amp; Shipping Address</h2>
          <div><strong>${escapeHtml(addr.fullName || order.customerName || 'Customer')}</strong></div>
          ${order.customerEmail ? `<div>${escapeHtml(order.customerEmail)}</div>` : ''}
          ${addr.phone ? `<div>Phone: ${escapeHtml(addr.phone)}</div>` : ''}
          ${addr.street ? `<div>${escapeHtml(addr.street)}</div>` : ''}
          <div>${escapeHtml([addr.city, addr.state, addr.postalCode].filter(Boolean).join(', '))}</div>
        </div>

        <div class="order-detail-card">
          <h2 class="order-detail-heading">Items</h2>
          <ul class="order-detail-items">
            ${items
              .map((item) => {
                const qty = Number(item.qty || 1);
                const unitPrice = Number(item.unitPrice || 0);
                return `
                  <li class="order-detail-item-row">
                    <div>
                      <strong>${escapeHtml(item.name)}</strong>
                      <div class="order-sub-line">${escapeHtml(item.variant || 'Standard')} &times; ${qty} (${formatMoney(unitPrice)} each)</div>
                    </div>
                    <strong>${formatMoney(unitPrice * qty)}</strong>
                  </li>
                `;
              })
              .join('')}
          </ul>
          <div class="order-detail-total-row">
            <span>Total (${escapeHtml(order.currency || 'INR')})</span>
            <span>${formatMoney(order.subtotal)}</span>
          </div>
        </div>
      </div>
    `;

    orderDetailsDialog.showModal();
  }

  async function handleOrderStatusChange(selectEl) {
    const fb = window.JWFirebase;
    if (!fb || typeof fb.updateOrderStatus !== 'function') return;

    const orderId = selectEl.dataset.orderId;
    const newStatus = selectEl.value;
    selectEl.dataset.orderStatus = newStatus;
    selectEl.disabled = true;

    try {
      await fb.updateOrderStatus(orderId, newStatus);
      showToast(`Order #${orderId.slice(0, 8).toUpperCase()} marked "${newStatus}".`);
    } catch (err) {
      showToast(fb.formatError(err));
      renderOrdersTable();
    } finally {
      selectEl.disabled = false;
    }
  }

  function renderHeroImagePresets(selectedPath) {
    if (!heroImagePresetsEl) return;
    heroImagePresetsEl.innerHTML = HERO_PRESET_IMAGES.map(
      (preset) => `
        <button
          type="button"
          class="admin-preset-btn ${selectedPath === preset.path ? 'is-selected' : ''}"
          data-hero-preset="${escapeHtml(preset.path)}"
          aria-label="Choose ${escapeHtml(preset.label)}"
        >
          <img src="${escapeHtml(preset.path)}" alt="${escapeHtml(preset.label)}" width="80" height="106">
        </button>
      `
    ).join('');
  }

  function setHeroUploadedImage(dataUrl) {
    heroUploadedImage = dataUrl || '';
    if (heroUploadBadge) {
      heroUploadBadge.hidden = !heroUploadedImage;
    }
    if (heroUploadLabel && heroUploadedImage) {
      const approxKb = Math.max(1, Math.round((heroUploadedImage.length * 0.75) / 1024));
      heroUploadLabel.textContent = `Uploaded photo ready (~${approxKb} KB)`;
    }
  }

  async function handleHeroFileUpload(file) {
    if (!file) return;
    if (heroUploadBtn) heroUploadBtn.disabled = true;
    setStatus(heroFormStatus, 'Optimizing banner photo...');
    try {
      const dataUrl = await optimizeUploadedImageFile(file, {
        maxDimension: 1280,
        maxChars: MAX_HERO_IMAGE_CHARS,
        targetChars: 140000,
      });
      setHeroUploadedImage(dataUrl);
      if (heroImageInput) heroImageInput.value = '';
      syncHeroLivePreview();
      setStatus(heroFormStatus, '');
      showToast('Banner photo optimized and ready to save.');
    } catch (err) {
      setStatus(heroFormStatus, err?.message || 'Could not process uploaded banner.', true);
    } finally {
      if (heroUploadBtn) heroUploadBtn.disabled = false;
      if (heroImageFile) heroImageFile.value = '';
    }
  }

  function syncHeroLivePreview() {
    const imgUrl = heroUploadedImage || heroImageInput?.value.trim() || DEFAULT_HERO.image;
    const eyebrow = heroEyebrowInput?.value.trim() || '';
    const line1 = heroTitle1Input?.value.trim() || DEFAULT_HERO.titleLine1;
    const line2 = heroTitle2Input?.value.trim() || '';
    const subtitle = heroSubtitleInput?.value.trim() || '';
    const cta1 = heroCta1Label?.value.trim() || DEFAULT_HERO.primaryCtaLabel;
    const cta2 = heroCta2Label?.value.trim() || '';

    if (heroPreviewImg) heroPreviewImg.src = imgUrl;
    if (heroPreviewEyebrow) {
      heroPreviewEyebrow.textContent = eyebrow;
      heroPreviewEyebrow.hidden = eyebrow.length === 0;
    }
    if (heroPreviewLine1) heroPreviewLine1.textContent = line1;
    if (heroPreviewLine2) {
      heroPreviewLine2.textContent = line2;
      heroPreviewLine2.hidden = line2.length === 0;
    }
    if (heroPreviewSubtitle) {
      heroPreviewSubtitle.textContent = subtitle;
      heroPreviewSubtitle.hidden = subtitle.length === 0;
    }
    if (heroPreviewCta1) heroPreviewCta1.textContent = cta1;
    if (heroPreviewCta2) {
      heroPreviewCta2.textContent = cta2;
      heroPreviewCta2.hidden = cta2.length === 0;
    }
    renderHeroImagePresets(imgUrl);
  }

  function populateHeroForm(cloudHero) {
    const hero = cloudHero ? { ...DEFAULT_HERO, ...cloudHero } : DEFAULT_HERO;
    if (heroEyebrowInput) heroEyebrowInput.value = hero.eyebrow || '';
    if (heroTitle1Input) heroTitle1Input.value = hero.titleLine1 || '';
    if (heroTitle2Input) heroTitle2Input.value = hero.titleLine2 || '';
    if (heroSubtitleInput) heroSubtitleInput.value = hero.subtitle || '';
    if (heroCta1Label) heroCta1Label.value = hero.primaryCtaLabel || '';
    if (heroCta1Cat) heroCta1Cat.value = hero.primaryCtaCategory || 'jackets';
    if (heroCta2Label) heroCta2Label.value = hero.secondaryCtaLabel || '';
    if (heroCta2Cat) heroCta2Cat.value = hero.secondaryCtaCategory || 'watches';
    const rawImg = hero.image || DEFAULT_HERO.image;
    if (rawImg.startsWith('data:')) {
      setHeroUploadedImage(rawImg);
      if (heroImageInput) heroImageInput.value = '';
    } else {
      setHeroUploadedImage('');
      if (heroImageInput) heroImageInput.value = rawImg;
    }
    if (heroAltInput) heroAltInput.value = hero.imageAlt || '';
    syncHeroLivePreview();
  }

  function stopCatalogSubscription() {
    if (typeof unsubscribeProducts === 'function') {
      unsubscribeProducts();
      unsubscribeProducts = null;
    }
    if (typeof unsubscribeOrders === 'function') {
      unsubscribeOrders();
      unsubscribeOrders = null;
    }
    if (typeof unsubscribeHero === 'function') {
      unsubscribeHero();
      unsubscribeHero = null;
    }
  }

  function startCatalogSubscription() {
    const fb = window.JWFirebase;
    if (!fb) return;
    stopCatalogSubscription();

    unsubscribeProducts = fb.subscribeCatalogProducts(
      (products) => {
        allProducts = products;
        renderKpis();
        renderTable();
        syncArrangeOrderFromProducts();
      },
      (err) => {
        if (tableBody) {
          tableBody.innerHTML = `
            <tr>
              <td colspan="5" class="admin-table-empty">${escapeHtml(fb.formatError(err))}</td>
            </tr>
          `;
        }
      }
    );

    if (typeof fb.subscribeAllOrders === 'function') {
      unsubscribeOrders = fb.subscribeAllOrders(
        (orders) => {
          allOrders = orders;
          renderOrdersKpis();
          renderOrdersTable();
        },
        (err) => {
          if (ordersTableBody) {
            ordersTableBody.innerHTML = `
              <tr>
                <td colspan="6" class="admin-table-empty">${escapeHtml(fb.formatError(err))}</td>
              </tr>
            `;
          }
        }
      );
    }

    if (typeof fb.subscribeHeroContent === 'function') {
      unsubscribeHero = fb.subscribeHeroContent(
        (cloudHero) => populateHeroForm(cloudHero),
        (err) => setStatus(heroFormStatus, fb.formatError(err), true)
      );
    } else {
      populateHeroForm(null);
    }
  }

  async function evaluateAdminAccess(user) {
    const fb = window.JWFirebase;
    stopCatalogSubscription();

    if (window.location.protocol === 'file:' || !fb || !fb.isConfigured()) {
      showView('login');
      if (userPill) userPill.hidden = true;
      if (headerSignOutBtn) headerSignOutBtn.hidden = true;
      setStatus(
        loginStatus,
        window.location.protocol === 'file:'
          ? 'Open this page through a web server (like GitHub Pages or npx serve), not file://.'
          : 'Firebase is not configured yet.',
        true
      );
      return;
    }

    if (!user) {
      showView('login');
      if (userPill) userPill.hidden = true;
      if (headerSignOutBtn) headerSignOutBtn.hidden = true;
      return;
    }

    showView('loading');
    const access =
      typeof fb.getAdminAccessStatus === 'function'
        ? await fb.getAdminAccessStatus(user.uid)
        : { isAdmin: await fb.checkIsAdmin(user.uid), reason: 'missing-admin-doc' };

    if (userPill) {
      userPill.textContent = user.email || user.displayName || 'Signed in';
      userPill.hidden = false;
    }
    if (headerSignOutBtn) headerSignOutBtn.hidden = false;

    if (!access.isAdmin) {
      if (deniedEmailEl) deniedEmailEl.textContent = user.email || user.uid;
      if (deniedUidEl) deniedUidEl.textContent = user.uid;

      if (access.reason === 'rules-not-published') {
        setStatus(
          deniedStatus,
          'Firestore returned permission-denied: your updated firestore.rules have not been published in Firebase Console yet.',
          true
        );
      } else if (access.reason === 'error') {
        setStatus(deniedStatus, access.message || 'Could not reach Firestore.', true);
      } else {
        setStatus(
          deniedStatus,
          `No document found at admins/${user.uid}. Verify the collection is named "admins" and the Document ID matches your UID above.`,
          true
        );
      }

      showView('denied');
      return;
    }

    showView('dashboard');
    startCatalogSubscription();
  }

  function bindEvents() {
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!loginForm.reportValidity()) return;
        const fb = window.JWFirebase;
        if (!fb) return;

        loginSubmitBtn.disabled = true;
        googleSignInBtn.disabled = true;
        setStatus(loginStatus, 'Signing in...');
        try {
          await fb.signInEmail(loginEmail.value, loginPassword.value);
          loginPassword.value = '';
          setStatus(loginStatus, '');
        } catch (err) {
          setStatus(loginStatus, fb.formatError(err), true);
        } finally {
          loginSubmitBtn.disabled = false;
          googleSignInBtn.disabled = false;
        }
      });
    }

    if (googleSignInBtn) {
      googleSignInBtn.addEventListener('click', async () => {
        const fb = window.JWFirebase;
        if (!fb) return;
        loginSubmitBtn.disabled = true;
        googleSignInBtn.disabled = true;
        setStatus(loginStatus, 'Opening Google Sign-In...');
        try {
          await fb.signInGoogle();
          setStatus(loginStatus, '');
        } catch (err) {
          setStatus(loginStatus, fb.formatError(err), true);
        } finally {
          loginSubmitBtn.disabled = false;
          googleSignInBtn.disabled = false;
        }
      });
    }

    const doSignOut = async () => {
      if (window.JWFirebase) {
        await window.JWFirebase.logout();
      }
    };
    if (headerSignOutBtn) headerSignOutBtn.addEventListener('click', doSignOut);
    if (deniedSignOutBtn) deniedSignOutBtn.addEventListener('click', doSignOut);

    if (copyUidBtn) {
      copyUidBtn.addEventListener('click', async () => {
        const uid = deniedUidEl?.textContent?.trim();
        if (!uid) return;
        try {
          await navigator.clipboard.writeText(uid);
          showToast('Copied Firebase UID to clipboard');
        } catch {
          setStatus(deniedStatus, 'Copy the UID manually above.');
        }
      });
    }

    if (recheckAdminBtn) {
      recheckAdminBtn.addEventListener('click', async () => {
        const fb = window.JWFirebase;
        const user = fb?.getCurrentUser();
        if (!user) return;
        recheckAdminBtn.disabled = true;
        setStatus(deniedStatus, 'Checking admins collection...');
        await evaluateAdminAccess(user);
        recheckAdminBtn.disabled = false;
        if (!views.dashboard.hidden) {
          showToast('Admin access verified!');
        }
      });
    }

    if (addProductBtn) addProductBtn.addEventListener('click', openCreateDialog);
    if (seedCatalogBtn) {
      seedCatalogBtn.addEventListener('click', () => handleSeedCatalog(seedCatalogBtn));
    }
    if (seedBannerBtn) {
      seedBannerBtn.addEventListener('click', () => handleSeedCatalog(seedBannerBtn));
    }

    [searchInput, categoryFilter, stockFilter].forEach((ctrl) => {
      if (!ctrl) return;
      ctrl.addEventListener(ctrl.tagName === 'INPUT' ? 'input' : 'change', renderTable);
    });

    if (tabInventory && tabArrange && tabOrders && tabHero) {
      tabInventory.addEventListener('click', () => switchAdminTab('inventory'));
      tabArrange.addEventListener('click', () => switchAdminTab('arrange'));
      tabOrders.addEventListener('click', () => switchAdminTab('orders'));
      tabHero.addEventListener('click', () => switchAdminTab('hero'));

      const tabConfigs = [
        { key: 'inventory', el: tabInventory },
        { key: 'arrange', el: tabArrange },
        { key: 'orders', el: tabOrders },
        { key: 'hero', el: tabHero },
      ];
      tabConfigs.forEach((entry, idx) => {
        entry.el.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            const nextIdx =
              e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? tabConfigs.length - 1
                  : e.key === 'ArrowLeft'
                    ? (idx - 1 + tabConfigs.length) % tabConfigs.length
                    : (idx + 1) % tabConfigs.length;
            const next = tabConfigs[nextIdx];
            switchAdminTab(next.key);
            next.el.focus();
            next.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }
        });
      });
    }

    [
      heroEyebrowInput,
      heroTitle1Input,
      heroTitle2Input,
      heroSubtitleInput,
      heroCta1Label,
      heroCta2Label,
      heroImageInput,
    ].forEach((inputEl) => {
      if (inputEl) {
        inputEl.addEventListener('input', () => {
          if (inputEl === heroImageInput && heroUploadedImage && heroImageInput.value.trim()) {
            setHeroUploadedImage('');
          }
          syncHeroLivePreview();
        });
      }
    });

    if (heroUploadBtn && heroImageFile) {
      heroUploadBtn.addEventListener('click', () => heroImageFile.click());
      heroImageFile.addEventListener('change', () => {
        const file = heroImageFile.files?.[0];
        if (file) handleHeroFileUpload(file);
      });
    }

    if (heroUploadClear) {
      heroUploadClear.addEventListener('click', () => {
        setHeroUploadedImage('');
        if (heroImageInput && !heroImageInput.value.trim()) {
          heroImageInput.value = DEFAULT_HERO.image;
        }
        syncHeroLivePreview();
      });
    }

    if (heroImagePresetsEl) {
      heroImagePresetsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-hero-preset]');
        if (!btn || !heroImageInput) return;
        setHeroUploadedImage('');
        heroImageInput.value = btn.dataset.heroPreset;
        syncHeroLivePreview();
      });
    }

    if (heroForm) {
      heroForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!heroForm.reportValidity()) return;

        const resolvedHeroImage = heroUploadedImage || heroImageInput?.value.trim() || '';
        if (!resolvedHeroImage) {
          setStatus(heroFormStatus, 'Please upload a banner photo or enter an image URL.', true);
          heroImageInput?.focus();
          return;
        }

        const fb = window.JWFirebase;
        if (!fb || typeof fb.saveHeroContent !== 'function') return;

        const payload = {
          eyebrow: heroEyebrowInput?.value.trim() || '',
          titleLine1: heroTitle1Input?.value.trim() || DEFAULT_HERO.titleLine1,
          titleLine2: heroTitle2Input?.value.trim() || '',
          subtitle: heroSubtitleInput?.value.trim() || '',
          image: resolvedHeroImage,
          imageAlt: heroAltInput?.value.trim() || '',
          primaryCtaLabel: heroCta1Label?.value.trim() || DEFAULT_HERO.primaryCtaLabel,
          primaryCtaCategory: heroCta1Cat?.value || 'jackets',
          secondaryCtaLabel: heroCta2Label?.value.trim() || '',
          secondaryCtaCategory: heroCta2Cat?.value || 'watches',
        };

        if (heroSaveBtn) heroSaveBtn.disabled = true;
        setStatus(heroFormStatus, 'Saving Hero Section...');
        try {
          await fb.saveHeroContent(payload);
          setStatus(heroFormStatus, '');
          showToast('Hero section updated live!');
        } catch (err) {
          setStatus(heroFormStatus, fb.formatError(err), true);
        } finally {
          if (heroSaveBtn) heroSaveBtn.disabled = false;
        }
      });
    }

    if (heroResetBtn) {
      heroResetBtn.addEventListener('click', async () => {
        const fb = window.JWFirebase;
        if (!fb || typeof fb.resetHeroContent !== 'function') return;
        heroResetBtn.disabled = true;
        setStatus(heroFormStatus, 'Resetting to default...');
        try {
          await fb.resetHeroContent();
          populateHeroForm(null);
          setStatus(heroFormStatus, '');
          showToast('Hero section reset to default.');
        } catch (err) {
          setStatus(heroFormStatus, fb.formatError(err), true);
        } finally {
          heroResetBtn.disabled = false;
        }
      });
    }

    if (arrangeCategoryFilter) {
      arrangeCategoryFilter.addEventListener('change', renderArrangeList);
    }

    if (arrangeSaveBtn) {
      arrangeSaveBtn.addEventListener('click', saveArrangeOrder);
    }

    if (arrangeResetBtn) {
      arrangeResetBtn.addEventListener('click', () => {
        syncArrangeOrderFromProducts(true);
        showToast('Reverted unsaved display order changes.');
      });
    }

    if (arrangeList) {
      arrangeList.addEventListener('click', (e) => {
        const moveBtn = e.target.closest('[data-arrange-move]');
        if (!moveBtn) return;
        moveArrangeRelative(moveBtn.dataset.id, moveBtn.dataset.arrangeMove);
      });

      arrangeList.addEventListener('change', (e) => {
        const posInput = e.target.closest('[data-arrange-pos]');
        if (!posInput) return;
        const productId = posInput.dataset.arrangePos;
        const targetPos = Math.floor(Number(posInput.value));
        if (!Number.isFinite(targetPos) || targetPos < 1) {
          renderArrangeList();
          return;
        }
        moveArrangeItemTo(productId, targetPos - 1);
      });

      arrangeList.addEventListener('dragstart', (e) => {
        const row = e.target.closest('[data-arrange-id]');
        if (!row) return;
        dragSourceId = row.dataset.arrangeId;
        row.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', dragSourceId);
        }
      });

      arrangeList.addEventListener('dragover', (e) => {
        const row = e.target.closest('[data-arrange-id]');
        if (!row || !dragSourceId || row.dataset.arrangeId === dragSourceId) return;
        e.preventDefault();
        arrangeList.querySelectorAll('.is-drop-target').forEach((el) => {
          if (el !== row) el.classList.remove('is-drop-target');
        });
        row.classList.add('is-drop-target');
      });

      arrangeList.addEventListener('dragleave', (e) => {
        const row = e.target.closest('[data-arrange-id]');
        if (row && !row.contains(e.relatedTarget)) {
          row.classList.remove('is-drop-target');
        }
      });

      arrangeList.addEventListener('drop', (e) => {
        const targetRow = e.target.closest('[data-arrange-id]');
        e.preventDefault();
        arrangeList.querySelectorAll('.is-drop-target').forEach((el) => el.classList.remove('is-drop-target'));
        if (!targetRow || !dragSourceId) return;
        const targetId = targetRow.dataset.arrangeId;
        if (targetId === dragSourceId) return;
        const targetIdx = arrangeOrderIds.indexOf(targetId);
        if (targetIdx !== -1) {
          moveArrangeItemTo(dragSourceId, targetIdx);
        }
      });

      arrangeList.addEventListener('dragend', () => {
        dragSourceId = null;
        arrangeList.querySelectorAll('.is-dragging, .is-drop-target').forEach((el) => {
          el.classList.remove('is-dragging', 'is-drop-target');
        });
      });
    }

    if (prodPositionMode) {
      prodPositionMode.addEventListener('change', syncPositionControls);
    }

    [ordersSearchInput, ordersStatusFilter].forEach((ctrl) => {
      if (!ctrl) return;
      ctrl.addEventListener(ctrl.tagName === 'INPUT' ? 'input' : 'change', renderOrdersTable);
    });

    if (ordersTableBody) {
      ordersTableBody.addEventListener('change', (e) => {
        const selectEl = e.target.closest('[data-order-status]');
        if (selectEl) {
          handleOrderStatusChange(selectEl);
        }
      });

      ordersTableBody.addEventListener('click', (e) => {
        const viewBtn = e.target.closest('[data-order-action="view"]');
        if (viewBtn) {
          openOrderDetailsDialog(viewBtn.dataset.id);
        }
      });
    }

    if (tableBody) {
      tableBody.addEventListener('change', (e) => {
        const inlineTarget = e.target.closest('[data-inline-field]');
        if (inlineTarget) {
          handleInlineUpdate(inlineTarget);
        }
      });

      tableBody.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.matches('[data-inline-field]')) {
          e.preventDefault();
          e.target.blur();
        }
      });

      tableBody.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-admin-action]');
        if (!btn) return;
        const id = btn.dataset.id;
        if (btn.dataset.adminAction === 'edit') {
          openEditDialog(id);
        } else if (btn.dataset.adminAction === 'delete') {
          openDeleteDialog(id);
        }
      });
    }

    if (prodNameInput) {
      prodNameInput.addEventListener('input', () => {
        if (editModeInput.value === 'create' && !idTouchedManually) {
          prodIdInput.value = slugify(prodNameInput.value);
        }
      });
    }

    if (prodIdInput) {
      prodIdInput.addEventListener('input', () => {
        idTouchedManually = prodIdInput.value.trim().length > 0;
      });
    }

    if (prodVariantsInput) {
      prodVariantsInput.addEventListener('input', () => {
        variantsTouchedManually = true;
      });
    }

    if (prodCategoryInput) {
      prodCategoryInput.addEventListener('change', () => {
        if (editModeInput.value === 'create' && !variantsTouchedManually) {
          if (prodCategoryInput.value === 'watches') {
            prodVariantLabelInput.value = 'Select Strap';
            prodVariantsInput.value = 'Cognac Leather, Brushed Steel';
          } else {
            prodVariantLabelInput.value = 'Select Size';
            prodVariantsInput.value = 'S, M, L, XL';
          }
        }
      });
    }

    if (prodStockCountInput && prodStockStatusInput) {
      prodStockCountInput.addEventListener('change', () => {
        const qty = Number(prodStockCountInput.value);
        if (Number.isFinite(qty) && qty <= 0) {
          prodStockStatusInput.value = 'out_of_stock';
        }
      });
    }

    if (prodUploadBtn && prodImageFile) {
      prodUploadBtn.addEventListener('click', () => prodImageFile.click());
      prodImageFile.addEventListener('change', () => {
        if (prodImageFile.files?.length) {
          handleProductFilesUpload(prodImageFile.files);
        }
      });
    }

    if (prodUploadDropzone) {
      ['dragenter', 'dragover'].forEach((evtName) => {
        prodUploadDropzone.addEventListener(evtName, (e) => {
          e.preventDefault();
          prodUploadDropzone.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach((evtName) => {
        prodUploadDropzone.addEventListener(evtName, (e) => {
          e.preventDefault();
          prodUploadDropzone.classList.remove('is-dragover');
        });
      });
      prodUploadDropzone.addEventListener('drop', (e) => {
        const droppedFiles = e.dataTransfer?.files;
        if (droppedFiles?.length) {
          handleProductFilesUpload(droppedFiles);
        }
      });
    }

    if (prodAddImageBtn) {
      prodAddImageBtn.addEventListener('click', () => {
        if (addGalleryImage(prodImageInput?.value)) {
          prodImageInput.value = '';
        }
      });
    }

    if (prodImageInput) {
      prodImageInput.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (addGalleryImage(prodImageInput.value)) {
          prodImageInput.value = '';
        }
      });
    }

    if (imagePresetsEl) {
      imagePresetsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-preset-image]');
        if (!btn) return;
        addGalleryImage(btn.dataset.presetImage);
      });
    }

    if (prodGalleryList) {
      prodGalleryList.addEventListener('click', (e) => {
        const removeBtn = e.target.closest('[data-gallery-remove]');
        if (removeBtn) {
          removeGalleryImage(Number(removeBtn.dataset.galleryRemove));
          return;
        }
        const mainBtn = e.target.closest('[data-gallery-main]');
        if (mainBtn) {
          promoteGalleryImage(Number(mainBtn.dataset.galleryMain));
        }
      });
    }

    if (editorCancelBtn) {
      editorCancelBtn.addEventListener('click', () => editorDialog?.close());
    }

    if (editorForm) {
      editorForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!editorForm.reportValidity()) return;

        const fb = window.JWFirebase;
        if (!fb) return;

        const pendingImageUrl = prodImageInput?.value.trim() || '';
        if (pendingImageUrl) {
          addGalleryImage(pendingImageUrl);
          prodImageInput.value = '';
        }

        if (editingGalleryImages.length === 0) {
          setStatus(editorFormStatus, 'Please add at least 1 product image.', true);
          prodImageInput?.focus();
          return;
        }

        const isCreate = editModeInput.value === 'create';
        const cleanId = slugify(prodIdInput.value);
        if (!cleanId) {
          setStatus(editorFormStatus, 'Please provide a valid Product ID.', true);
          return;
        }
        if (isCreate && allProducts.some((p) => p.id === cleanId)) {
          setStatus(
            editorFormStatus,
            `An item with ID "${cleanId}" already exists. Choose a slightly different ID.`,
            true
          );
          return;
        }

        const otherIds = allProducts.map((p) => p.id).filter((id) => id !== cleanId);
        const posMode = prodPositionMode?.value || 'end';
        let targetIdx = otherIds.length;
        if (posMode === 'top') {
          targetIdx = 0;
        } else if (posMode === 'custom') {
          const parsedSlot = Math.floor(Number(prodPositionNum?.value || 1));
          targetIdx = Math.max(0, Math.min(otherIds.length, (Number.isFinite(parsedSlot) ? parsedSlot : 1) - 1));
        }

        const category = prodCategoryInput.value === 'watches' ? 'watches' : 'jackets';
        const payload = {
          id: cleanId,
          category,
          categoryLabel: category === 'watches' ? 'Watch' : 'Jacket',
          badge: prodBadgeInput.value.trim(),
          name: prodNameInput.value.trim(),
          subtitle: prodSubtitleInput.value.trim(),
          price: Number(prodPriceInput.value),
          stockStatus: prodStockStatusInput.value,
          stockCount: Number(prodStockCountInput.value),
          image: editingGalleryImages[0],
          images: [...editingGalleryImages],
          variantLabel: prodVariantLabelInput.value.trim(),
          variants: prodVariantsInput.value,
          description: prodDescriptionInput.value.trim(),
          highlights: prodHighlightsInput.value,
          sortOrder: targetIdx + 1,
        };

        editorSaveBtn.disabled = true;
        setStatus(editorFormStatus, isCreate ? 'Adding item...' : 'Saving changes...');

        try {
          await fb.upsertProduct(payload, isCreate);
          const nextIds = [...otherIds];
          nextIds.splice(targetIdx, 0, cleanId);
          if (typeof fb.saveProductOrder === 'function') {
            await fb.saveProductOrder(nextIds);
          }
          arrangeDirty = false;
          editorDialog?.close();
          showToast(isCreate ? `Added "${payload.name}" at #${targetIdx + 1}` : `Saved "${payload.name}"`);
        } catch (err) {
          setStatus(editorFormStatus, fb.formatError(err), true);
        } finally {
          editorSaveBtn.disabled = false;
        }
      });
    }

    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', async () => {
        const fb = window.JWFirebase;
        if (!fb || !pendingDeleteId) return;

        confirmDeleteBtn.disabled = true;
        setStatus(deleteStatusEl, 'Removing item...');
        try {
          await fb.deleteProduct(pendingDeleteId);
          pendingDeleteId = null;
          deleteDialog?.close();
          showToast('Item removed from store catalog.');
        } catch (err) {
          setStatus(deleteStatusEl, fb.formatError(err), true);
          confirmDeleteBtn.disabled = false;
        }
      });
    }
  }

  function initFirebase() {
    if (!window.JWFirebase) return;
    window.JWFirebase.onAuthChange((user) => {
      evaluateAdminAccess(user);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupDialogLightDismissFallback();
    bindEvents();

    if (window.JWFirebase) {
      initFirebase();
    } else {
      window.addEventListener('jw:firebase-ready', initFirebase, { once: true });
    }
  });
})();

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

  const searchInput = document.getElementById('admin-search-input');
  const categoryFilter = document.getElementById('admin-category-filter');
  const stockFilter = document.getElementById('admin-stock-filter');
  const tableBody = document.getElementById('admin-table-body');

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
  const prodSubtitleInput = document.getElementById('prod-subtitle');
  const prodVariantLabelInput = document.getElementById('prod-variant-label');
  const prodVariantsInput = document.getElementById('prod-variants');
  const prodImageInput = document.getElementById('prod-image');
  const prodImagePreview = document.getElementById('prod-image-preview');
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

  let allProducts = [];
  let unsubscribeProducts = null;
  let pendingDeleteId = null;
  let idTouchedManually = false;
  let variantsTouchedManually = false;
  let toastTimer = null;

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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
        const stockStatus = item.stockStatus || 'in_stock';
        const stockCount = typeof item.stockCount === 'number' ? item.stockCount : 12;

        return `
          <tr data-product-id="${safeId}">
            <th scope="row">
              <div class="admin-item-cell">
                <img class="admin-item-thumb" src="${safeImage}" alt="${safeName}" width="48" height="62" loading="lazy">
                <div>
                  <span class="admin-item-name">${safeName}</span>
                  <span class="admin-item-meta">${safeCategory}${badgeText}</span>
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

  function renderImagePresets(selectedPath) {
    if (!imagePresetsEl) return;
    imagePresetsEl.innerHTML = PRESET_IMAGES.map(
      (preset) => `
        <button
          type="button"
          class="admin-preset-btn ${selectedPath === preset.path ? 'is-selected' : ''}"
          data-preset-image="${escapeHtml(preset.path)}"
          aria-label="Choose ${escapeHtml(preset.label)}"
        >
          <img src="${escapeHtml(preset.path)}" alt="${escapeHtml(preset.label)}" width="80" height="106">
        </button>
      `
    ).join('');
  }

  function syncPreviewImage(url) {
    if (!prodImagePreview) return;
    prodImagePreview.src = url || 'images/jw-jacket-1.jpg';
    renderImagePresets(url);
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
    prodImageInput.value = 'images/jw-jacket-1.jpg';
    prodDescriptionInput.value = '';
    prodHighlightsInput.value = '';
    syncPreviewImage(prodImageInput.value);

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
    prodImageInput.value = product.image || 'images/jw-jacket-1.jpg';
    prodDescriptionInput.value = product.description || '';
    prodHighlightsInput.value = Array.isArray(product.highlights)
      ? product.highlights.join('\n')
      : '';
    syncPreviewImage(prodImageInput.value);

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

  function stopCatalogSubscription() {
    if (typeof unsubscribeProducts === 'function') {
      unsubscribeProducts();
      unsubscribeProducts = null;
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

    if (prodImageInput) {
      prodImageInput.addEventListener('input', () => {
        syncPreviewImage(prodImageInput.value.trim());
      });
    }

    if (imagePresetsEl) {
      imagePresetsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-preset-image]');
        if (!btn) return;
        prodImageInput.value = btn.dataset.presetImage;
        syncPreviewImage(prodImageInput.value);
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
          image: prodImageInput.value.trim(),
          variantLabel: prodVariantLabelInput.value.trim(),
          variants: prodVariantsInput.value,
          description: prodDescriptionInput.value.trim(),
          highlights: prodHighlightsInput.value,
          sortOrder: Number(editSortOrderInput.value || 0),
        };

        editorSaveBtn.disabled = true;
        setStatus(editorFormStatus, isCreate ? 'Adding item...' : 'Saving changes...');

        try {
          await fb.upsertProduct(payload, isCreate);
          editorDialog?.close();
          showToast(isCreate ? `Added "${payload.name}"` : `Saved "${payload.name}"`);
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

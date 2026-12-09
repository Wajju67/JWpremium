(() => {
  'use strict';

  let PRODUCTS = window.JW_PRODUCTS || [];
  const PAIRINGS = window.JW_PAIRINGS || [];
  const FREE_SHIPPING_THRESHOLD = 250;

  const STORAGE_KEYS = {
    cart: 'jw_store_cart_v1',
    wishlist: 'jw_store_wishlist_v1',
  };

  const state = {
    category: 'all',
    sort: 'featured',
    cart: loadJson(STORAGE_KEYS.cart, []),
    wishlist: loadJson(STORAGE_KEYS.wishlist, []),
    quickViewProductId: null,
    quickViewImages: [],
    quickViewImageIndex: 0,
    selectedVariant: null,
    toastTimer: null,
  };

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getStockInfo(product) {
    if (!product) {
      return { status: 'out_of_stock', isOutOfStock: true, isLowStock: false, label: 'Out of Stock' };
    }
    const rawStatus = product.stockStatus;
    const count = typeof product.stockCount === 'number' ? product.stockCount : null;
    const status =
      rawStatus === 'out_of_stock' || rawStatus === 'low_stock' || rawStatus === 'in_stock'
        ? rawStatus
        : count !== null && count <= 0
          ? 'out_of_stock'
          : 'in_stock';

    if (status === 'out_of_stock' || (count !== null && count <= 0 && status !== 'in_stock')) {
      return { status: 'out_of_stock', isOutOfStock: true, isLowStock: false, label: 'Out of Stock' };
    }
    if (status === 'low_stock') {
      const label = count !== null && count > 0 ? `Only ${count} left` : 'Low Stock';
      return { status: 'low_stock', isOutOfStock: false, isLowStock: true, label };
    }
    return { status: 'in_stock', isOutOfStock: false, isLowStock: false, label: 'In Stock' };
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Number(amount));
  }

  function getProductById(id) {
    return PRODUCTS.find((item) => item.id === id) || null;
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  /* --------------------------------------------------------------------------
     Dialog Helpers & Progressive Enhancement for closedby="any"
     -------------------------------------------------------------------------- */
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

  function openModal(id) {
    const dialog = document.getElementById(id);
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  function closeModal(id) {
    const dialog = document.getElementById(id);
    if (dialog && dialog.open) {
      dialog.close();
    }
  }

  /* --------------------------------------------------------------------------
     Catalog Rendering & Filtering
     -------------------------------------------------------------------------- */
  function getFilteredProducts() {
    let list =
      state.category === 'all'
        ? [...PRODUCTS]
        : PRODUCTS.filter((p) => p.category === state.category);

    if (state.sort === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (state.sort === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    }
    return list;
  }

  function renderCatalog() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    const items = getFilteredProducts();
    grid.innerHTML = '';

    for (const product of items) {
      const isSaved = state.wishlist.includes(product.id);
      const stock = getStockInfo(product);
      const card = document.createElement('article');
      card.className = `product-card ${stock.isOutOfStock ? 'is-out-of-stock' : ''}`;

      const badgeMarkup = stock.isOutOfStock
        ? '<span class="product-badge product-badge--soldout">Out of Stock</span>'
        : stock.isLowStock
          ? `<span class="product-badge product-badge--low">${escapeHtml(stock.label)}</span>`
          : product.badge
            ? `<span class="product-badge">${escapeHtml(product.badge)}</span>`
            : '';

      const safeId = escapeHtml(product.id);
      const safeName = escapeHtml(product.name);
      const primaryImage = escapeHtml(
        (Array.isArray(product.images) && product.images[0]) || product.image || 'images/jw-jacket-1.jpg'
      );
      const secondaryImage =
        Array.isArray(product.images) && product.images.length > 1 && product.images[1]
          ? `<img
            class="product-media-secondary"
            src="${escapeHtml(product.images[1])}"
            alt=""
            width="600"
            height="800"
            loading="lazy"
            aria-hidden="true"
          >`
          : '';

      card.innerHTML = `
        <div class="product-media">
          <img
            src="${primaryImage}"
            alt="${safeName}"
            width="600"
            height="800"
            loading="lazy"
          >
          ${secondaryImage}
          ${badgeMarkup}
          <button
            type="button"
            class="wishlist-toggle ${isSaved ? 'is-saved' : ''}"
            data-action="toggle-wishlist"
            data-id="${safeId}"
            aria-label="${isSaved ? 'Remove from wishlist' : 'Save to wishlist'}: ${safeName}"
            aria-pressed="${isSaved}"
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
          <div class="product-hover-actions">
            <button
              type="button"
              class="action-add"
              data-action="quick-add"
              data-id="${safeId}"
              ${stock.isOutOfStock ? 'disabled' : ''}
            >
              ${stock.isOutOfStock ? 'Out of Stock' : 'Add to Bag'}
            </button>
            <button type="button" class="action-view" data-action="quick-view" data-id="${safeId}">
              Quick View
            </button>
          </div>
        </div>
        <div class="product-meta">
          <span class="product-category">${escapeHtml(product.categoryLabel)}</span>
          <span class="product-price">${formatMoney(product.price)}</span>
        </div>
        <h3 class="product-title">
          <button type="button" data-action="quick-view" data-id="${safeId}">
            ${safeName}
          </button>
        </h3>
        <p class="product-spec">${escapeHtml(product.subtitle || '')}</p>
      `;

      grid.appendChild(card);
    }

    // Update filter tab active state and live counts
    const counts = {
      all: PRODUCTS.length,
      jackets: PRODUCTS.filter((p) => p.category === 'jackets').length,
      watches: PRODUCTS.filter((p) => p.category === 'watches').length,
    };
    const labels = {
      all: 'All Pieces',
      jackets: 'Jackets',
      watches: 'Watches',
    };
    document.querySelectorAll('.filter-tab[data-filter]').forEach((btn) => {
      const key = btn.dataset.filter;
      const active = key === state.category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      if (key in counts) {
        btn.textContent = `${labels[key]} (${counts[key]})`;
      }
    });
  }

  function renderPairings() {
    const container = document.getElementById('pairings-grid');
    if (!container) return;

    container.innerHTML = '';
    for (const pairing of PAIRINGS) {
      const items = pairing.productIds.map(getProductById).filter(Boolean);
      if (items.length < 2) continue;

      const card = document.createElement('article');
      card.className = 'pairing-card';
      card.innerHTML = `
        <div class="pairing-thumbs">
          ${items
            .map(
              (item) =>
                `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" width="300" height="400" loading="lazy">`
            )
            .join('')}
        </div>
        <div class="pairing-info">
          <span class="section-kicker">${escapeHtml(pairing.tag)}</span>
          <h3>${escapeHtml(pairing.title)}</h3>
          <p>${escapeHtml(pairing.description)}</p>
          <div class="pairing-price">
            <strong>${formatMoney(pairing.bundlePrice)}</strong>
            <s>${formatMoney(pairing.originalPrice)}</s>
          </div>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            data-action="add-pairing"
            data-pairing-id="${escapeHtml(pairing.id)}"
          >
            Add Pairing to Bag
          </button>
        </div>
      `;
      container.appendChild(card);
    }
  }

  /* --------------------------------------------------------------------------
     Cart & Wishlist State Actions
     -------------------------------------------------------------------------- */
  function addToCart(productId, variant) {
    const product = getProductById(productId);
    if (!product) return;

    if (getStockInfo(product).isOutOfStock) {
      showToast(`"${product.name}" is currently out of stock.`);
      return;
    }

    const variants = Array.isArray(product.variants) ? product.variants : [];
    const chosenVariant = variant || variants[0] || 'Standard';
    const existing = state.cart.find(
      (entry) => entry.id === productId && entry.variant === chosenVariant
    );

    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ id: productId, variant: chosenVariant, qty: 1 });
    }

    persistCart();
    updateBadges();
    renderCart();
    showToast(`Added "${product.name}" (${chosenVariant}) to your bag`);
  }

  function persistCart() {
    saveJson(STORAGE_KEYS.cart, state.cart);
    const fb = window.JWFirebase;
    const user = fb && fb.getCurrentUser();
    if (fb && fb.isConfigured() && user) {
      fb.saveUserCart(user.uid, state.cart).catch((err) => {
        console.warn('Could not sync bag to Firestore:', err);
      });
    }
  }

  function persistWishlist() {
    saveJson(STORAGE_KEYS.wishlist, state.wishlist);
    const fb = window.JWFirebase;
    const user = fb && fb.getCurrentUser();
    if (fb && fb.isConfigured() && user) {
      fb.saveUserWishlist(user.uid, state.wishlist).catch((err) => {
        console.warn('Could not sync wishlist to Firestore:', err);
      });
    }
  }

  function updateCartQty(index, delta) {
    const entry = state.cart[index];
    if (!entry) return;
    entry.qty += delta;
    if (entry.qty <= 0) {
      state.cart.splice(index, 1);
    }
    persistCart();
    updateBadges();
    renderCart();
  }

  function removeCartItem(index) {
    state.cart.splice(index, 1);
    persistCart();
    updateBadges();
    renderCart();
  }

  function toggleWishlist(productId) {
    const product = getProductById(productId);
    if (!product) return;

    const idx = state.wishlist.indexOf(productId);
    if (idx === -1) {
      state.wishlist.push(productId);
      showToast(`Saved "${product.name}" to wishlist`);
    } else {
      state.wishlist.splice(idx, 1);
      showToast(`Removed "${product.name}" from wishlist`);
    }

    persistWishlist();
    updateBadges();
    renderCatalog();
    renderWishlist();
  }

  function updateBadges() {
    const cartCount = state.cart.reduce((sum, item) => sum + item.qty, 0);
    const wishCount = state.wishlist.length;

    const cartBadge = document.getElementById('cart-count');
    const wishBadge = document.getElementById('wishlist-count');

    if (cartBadge) {
      cartBadge.textContent = String(cartCount);
      cartBadge.dataset.count = String(cartCount);
    }
    if (wishBadge) {
      wishBadge.textContent = String(wishCount);
      wishBadge.dataset.count = String(wishCount);
    }
  }

  /* --------------------------------------------------------------------------
     Cart Drawer Rendering
     -------------------------------------------------------------------------- */
  function renderCart() {
    const listEl = document.getElementById('cart-items');
    const footerEl = document.getElementById('cart-footer');
    const shippingText = document.getElementById('shipping-text');
    const shippingFill = document.getElementById('shipping-bar-fill');
    const subtotalEl = document.getElementById('cart-subtotal');

    if (!listEl || !footerEl) return;

    let subtotal = 0;
    for (const item of state.cart) {
      const product = getProductById(item.id);
      if (product) subtotal += product.price * item.qty;
    }

    // Free shipping meter
    const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
    const pct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
    if (shippingFill) shippingFill.style.width = `${pct}%`;
    if (shippingText) {
      shippingText.textContent =
        remaining === 0
          ? 'You unlocked complimentary express shipping!'
          : `Add ${formatMoney(remaining)} more for complimentary shipping.`;
    }

    if (state.cart.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>Your shopping bag is currently empty.</p>
          <button type="button" class="btn btn-outline btn-sm" data-action="close-cart-shop">
            Browse Jackets &amp; Watches
          </button>
        </div>
      `;
      footerEl.hidden = true;
      return;
    }

    footerEl.hidden = false;
    if (subtotalEl) subtotalEl.textContent = formatMoney(subtotal);

    listEl.innerHTML = '';
    state.cart.forEach((entry, index) => {
      const product = getProductById(entry.id);
      if (!product) return;

      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <img src="${product.image}" alt="${product.name}" width="76" height="98">
        <div>
          <div class="cart-item-head">
            <span class="cart-item-title">${product.name}</span>
            <span>${formatMoney(product.price * entry.qty)}</span>
          </div>
          <p class="cart-item-variant">${entry.variant}</p>
          <div class="cart-item-controls">
            <div class="qty-stepper">
              <button type="button" data-action="qty-dec" data-index="${index}" aria-label="Decrease quantity">−</button>
              <span>${entry.qty}</span>
              <button type="button" data-action="qty-inc" data-index="${index}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="remove-btn" data-action="remove-cart" data-index="${index}">
              Remove
            </button>
          </div>
        </div>
      `;
      listEl.appendChild(row);
    });
  }

  /* --------------------------------------------------------------------------
     Quick View Modal
     -------------------------------------------------------------------------- */
  function setQuickViewImage(index) {
    const images = state.quickViewImages || [];
    if (images.length === 0) return;
    const nextIndex = ((index % images.length) + images.length) % images.length;
    state.quickViewImageIndex = nextIndex;

    const mainImg = document.getElementById('qv-main-image');
    if (mainImg) {
      mainImg.src = images[nextIndex];
    }
    document.querySelectorAll('.qv-thumb-btn').forEach((btn) => {
      const isSelected = Number(btn.dataset.imgIndex) === nextIndex;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  }

  function openQuickView(productId) {
    const product = getProductById(productId);
    if (!product) return;

    const variants = Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants
      : ['Standard'];
    const highlights = Array.isArray(product.highlights) ? product.highlights : [];
    const images =
      Array.isArray(product.images) && product.images.length
        ? product.images.filter(Boolean)
        : [product.image || 'images/jw-jacket-1.jpg'];
    const stock = getStockInfo(product);

    state.quickViewProductId = product.id;
    state.quickViewImages = images;
    state.quickViewImageIndex = 0;
    state.selectedVariant = variants[0];

    const body = document.getElementById('quick-view-body');
    if (!body) return;

    const isSaved = state.wishlist.includes(product.id);
    const safeId = escapeHtml(product.id);
    const safeName = escapeHtml(product.name);
    const safeVariantLabel = escapeHtml(product.variantLabel || 'Select Option');
    const hasMultiImages = images.length > 1;

    body.innerHTML = `
      <div class="quick-view-grid">
        <div class="quick-view-media-wrap">
          <div class="quick-view-media">
            <img id="qv-main-image" src="${escapeHtml(images[0])}" alt="${safeName}" width="600" height="800">
            ${
              hasMultiImages
                ? `
                  <button type="button" class="qv-nav-btn qv-nav-btn--prev" data-action="qv-prev-img" aria-label="Previous photo">&lsaquo;</button>
                  <button type="button" class="qv-nav-btn qv-nav-btn--next" data-action="qv-next-img" aria-label="Next photo">&rsaquo;</button>
                `
                : ''
            }
          </div>
          ${
            hasMultiImages
              ? `
                <div class="qv-thumbs" role="group" aria-label="Product photos">
                  ${images
                    .map(
                      (imgUrl, idx) => `
                        <button
                          type="button"
                          class="qv-thumb-btn ${idx === 0 ? 'is-selected' : ''}"
                          data-action="qv-pick-img"
                          data-img-index="${idx}"
                          aria-label="View photo ${idx + 1} of ${images.length}"
                          aria-pressed="${idx === 0 ? 'true' : 'false'}"
                        >
                          <img src="${escapeHtml(imgUrl)}" alt="" width="80" height="106">
                        </button>
                      `
                    )
                    .join('')}
                </div>
              `
              : ''
          }
        </div>
        <div>
          <div class="qv-meta-row">
            <span class="product-category">${escapeHtml(product.categoryLabel)}</span>
            <span class="qv-stock-pill" data-stock="${escapeHtml(stock.status)}">${escapeHtml(stock.label)}</span>
          </div>
          <h2 class="qv-title">${safeName}</h2>
          <div class="qv-price">${formatMoney(product.price)}</div>
          <p class="qv-desc">${escapeHtml(product.description || '')}</p>

          <span class="variant-label">${safeVariantLabel}</span>
          <div class="variant-pills" role="group" aria-label="${safeVariantLabel}">
            ${variants
              .map(
                (v, i) => `
              <button
                type="button"
                class="variant-pill ${i === 0 ? 'is-selected' : ''}"
                data-action="select-variant"
                data-variant="${escapeHtml(v)}"
              >${escapeHtml(v)}</button>
            `
              )
              .join('')}
          </div>

          <div class="hero-cta-row">
            <button
              type="button"
              class="btn btn-primary"
              data-action="qv-add-to-bag"
              ${stock.isOutOfStock ? 'disabled' : ''}
            >
              ${stock.isOutOfStock ? 'Out of Stock' : `Add to Bag — ${formatMoney(product.price)}`}
            </button>
            <button type="button" class="btn btn-outline" data-action="toggle-wishlist" data-id="${safeId}">
              ${isSaved ? 'Saved' : 'Save'}
            </button>
          </div>

          ${
            highlights.length > 0
              ? `<ul class="qv-highlights">${highlights.map((h) => `<li>• ${escapeHtml(h)}</li>`).join('')}</ul>`
              : ''
          }
        </div>
      </div>
    `;

    openModal('quick-view-dialog');
  }

  /* --------------------------------------------------------------------------
     Wishlist Modal
     -------------------------------------------------------------------------- */
  function renderWishlist() {
    const container = document.getElementById('wishlist-items');
    if (!container) return;

    if (state.wishlist.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <p>No saved items yet. Tap the heart icon on any jacket or watch to save it here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = '';
    for (const id of state.wishlist) {
      const product = getProductById(id);
      if (!product) continue;

      const stock = getStockInfo(product);
      const safeId = escapeHtml(product.id);
      const safeName = escapeHtml(product.name);
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <img src="${escapeHtml(product.image)}" alt="${safeName}" width="76" height="98">
        <div>
          <div class="cart-item-head">
            <span class="cart-item-title">${safeName}</span>
            <span>${formatMoney(product.price)}</span>
          </div>
          <p class="cart-item-variant">${escapeHtml(product.subtitle || '')}</p>
          <div class="cart-item-controls">
            <button type="button" class="btn btn-primary btn-sm" data-action="move-to-bag" data-id="${safeId}" ${stock.isOutOfStock ? 'disabled' : ''}>
              ${stock.isOutOfStock ? 'Out of Stock' : 'Move to Bag'}
            </button>
            <button type="button" class="remove-btn" data-action="toggle-wishlist" data-id="${safeId}">
              Remove
            </button>
          </div>
        </div>
      `;
      container.appendChild(row);
    }
  }

  /* --------------------------------------------------------------------------
     Search Modal
     -------------------------------------------------------------------------- */
  function renderSearchResults(query) {
    const container = document.getElementById('search-results');
    if (!container) return;

    const term = query.trim().toLowerCase();
    const matches = term
      ? PRODUCTS.filter(
          (p) =>
            (p.name || '').toLowerCase().includes(term) ||
            (p.categoryLabel || '').toLowerCase().includes(term) ||
            (p.subtitle || '').toLowerCase().includes(term) ||
            (p.description || '').toLowerCase().includes(term)
        )
      : PRODUCTS.slice(0, 4);

    if (matches.length === 0) {
      container.innerHTML = `<p class="empty-state">No jackets or watches matched "${escapeHtml(query)}".</p>`;
      return;
    }

    container.innerHTML = matches
      .map((p) => {
        const stock = getStockInfo(p);
        const stockNote = stock.isOutOfStock ? ' · Out of Stock' : stock.isLowStock ? ` · ${stock.label}` : '';
        return `
      <button type="button" class="search-hit" data-action="search-pick" data-id="${escapeHtml(p.id)}">
        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" width="56" height="72">
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <div class="product-spec">${escapeHtml(p.categoryLabel)} · ${escapeHtml(p.subtitle || '')}${escapeHtml(stockNote)}</div>
        </div>
        <strong>${formatMoney(p.price)}</strong>
      </button>
    `;
      })
      .join('');
  }

  /* --------------------------------------------------------------------------
     Category Jump Helper
     -------------------------------------------------------------------------- */
  function jumpToCategory(category) {
    state.category = category;
    renderCatalog();
    const shopSection = document.getElementById('shop');
    if (shopSection) {
      shopSection.scrollIntoView({ behavior: 'smooth' });
    }
  }

  /* --------------------------------------------------------------------------
     Event Delegation & Initialization
     -------------------------------------------------------------------------- */
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action], [data-filter], [data-jump-category], [data-open-dialog]');
    if (!target) return;

    if (target.dataset.openDialog) {
      const dlgId = target.dataset.openDialog;
      if (dlgId === 'search-dialog') {
        renderSearchResults('');
      }
      openModal(dlgId);
      return;
    }

    if (target.dataset.filter) {
      state.category = target.dataset.filter;
      renderCatalog();
      return;
    }

    if (target.dataset.jumpCategory) {
      closeModal('mobile-menu-dialog');
      jumpToCategory(target.dataset.jumpCategory);
      return;
    }

    const action = target.dataset.action;
    const id = target.dataset.id;

    switch (action) {
      case 'quick-add':
        addToCart(id);
        break;
      case 'quick-view':
        openQuickView(id);
        break;
      case 'toggle-wishlist':
        toggleWishlist(id);
        if (state.quickViewProductId === id && document.getElementById('quick-view-dialog')?.open) {
          openQuickView(id);
        }
        break;
      case 'select-variant':
        state.selectedVariant = target.dataset.variant;
        document.querySelectorAll('.variant-pill').forEach((pill) => {
          pill.classList.toggle('is-selected', pill === target);
        });
        break;
      case 'qv-prev-img':
        setQuickViewImage(state.quickViewImageIndex - 1);
        break;
      case 'qv-next-img':
        setQuickViewImage(state.quickViewImageIndex + 1);
        break;
      case 'qv-pick-img':
        setQuickViewImage(Number(target.dataset.imgIndex || 0));
        break;
      case 'qv-add-to-bag':
        if (state.quickViewProductId) {
          addToCart(state.quickViewProductId, state.selectedVariant);
          closeModal('quick-view-dialog');
          openModal('cart-dialog');
        }
        break;
      case 'add-pairing': {
        const pairing = PAIRINGS.find((p) => p.id === target.dataset.pairingId);
        if (pairing) {
          pairing.productIds.forEach((pid) => addToCart(pid));
          openModal('cart-dialog');
        }
        break;
      }
      case 'qty-inc':
        updateCartQty(Number(target.dataset.index), 1);
        break;
      case 'qty-dec':
        updateCartQty(Number(target.dataset.index), -1);
        break;
      case 'remove-cart':
        removeCartItem(Number(target.dataset.index));
        break;
      case 'close-cart-shop':
        closeModal('cart-dialog');
        jumpToCategory('all');
        break;
      case 'move-to-bag':
        addToCart(id);
        closeModal('wishlist-dialog');
        openModal('cart-dialog');
        break;
      case 'search-pick':
        closeModal('search-dialog');
        openQuickView(id);
        break;
      case 'close-mobile-link':
        closeModal('mobile-menu-dialog');
        break;
      case 'open-checkout':
        closeModal('cart-dialog');
        openCheckoutModal();
        break;
    }
  });

  function updateHeaderAccountUI(user) {
    const label = document.getElementById('account-nav-label');
    const link = document.getElementById('account-nav-link');
    const mobileLink = document.getElementById('mobile-account-link');

    if (user) {
      const firstName = (user.displayName || user.email || 'Account').split(' ')[0];
      if (label) label.textContent = firstName;
      if (link) link.setAttribute('aria-label', `Account (${firstName})`);
      if (mobileLink) mobileLink.textContent = `Account (${firstName})`;
    } else {
      if (label) label.textContent = 'Sign in';
      if (link) link.setAttribute('aria-label', 'Sign in to your account');
      if (mobileLink) mobileLink.textContent = 'Sign in';
    }
  }

  function buildOrderPayload() {
    const items = [];
    let subtotal = 0;

    for (const entry of state.cart) {
      const product = getProductById(entry.id);
      if (!product) continue;
      const qty = Math.max(1, Math.floor(Number(entry.qty || 1)));
      subtotal += product.price * qty;
      items.push({
        id: product.id,
        name: product.name,
        variant: entry.variant || 'Standard',
        qty,
        unitPrice: product.price,
      });
    }

    return { items, subtotal };
  }

  function openCheckoutModal() {
    const body = document.getElementById('checkout-body');
    if (!body) return;

    const { items, subtotal } = buildOrderPayload();
    if (items.length === 0) {
      showToast('Your shopping bag is empty.');
      return;
    }

    const fb = window.JWFirebase;
    const isConfigured = fb && fb.isConfigured();
    const user = fb ? fb.getCurrentUser() : null;

    if (isConfigured && !user) {
      body.innerHTML = `
        <div class="checkout-auth-gate">
          <div class="checkout-summary">
            <div class="checkout-summary-row">
              <span>${items.reduce((sum, i) => sum + i.qty, 0)} item(s) in bag</span>
              <span>${formatMoney(subtotal)}</span>
            </div>
          </div>
          <p>
            Please sign in or create a free J&amp;W account to save your shipping address and track your order history. Your bag stays saved.
          </p>
          <a href="login.html" class="btn btn-primary btn-full">Sign in / Create Account</a>
        </div>
      `;
      openModal('checkout-dialog');
      return;
    }

    const defaultName = user?.displayName || '';
    body.innerHTML = `
      <div class="checkout-summary">
        <div class="checkout-summary-row">
          <span>${items.reduce((sum, i) => sum + i.qty, 0)} item(s)</span>
          <span>Total: ${formatMoney(subtotal)}</span>
        </div>
      </div>

      ${
        !isConfigured
          ? '<p class="product-spec" style="margin-bottom: 14px;">Preview mode: paste your Firebase config in <code>js/jw-firebase-config.js</code> to save orders to Cloud Firestore.</p>'
          : ''
      }

      <form id="checkout-form" class="checkout-form">
        <div class="checkout-field">
          <label for="co-fullname">Full Name</label>
          <input id="co-fullname" class="checkout-input" type="text" autocomplete="name" maxlength="120" value="${defaultName}" required>
        </div>

        <div class="checkout-row">
          <div class="checkout-field">
            <label for="co-phone">Phone Number</label>
            <input id="co-phone" class="checkout-input" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" placeholder="+91 98765 43210" required>
          </div>
          <div class="checkout-field">
            <label for="co-postal">PIN / Postal Code</label>
            <input id="co-postal" class="checkout-input" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="20" required>
          </div>
        </div>

        <div class="checkout-field">
          <label for="co-street">Street Address</label>
          <input id="co-street" class="checkout-input" type="text" autocomplete="street-address" maxlength="250" required>
        </div>

        <div class="checkout-row">
          <div class="checkout-field">
            <label for="co-city">City</label>
            <input id="co-city" class="checkout-input" type="text" autocomplete="address-level2" maxlength="100" required>
          </div>
          <div class="checkout-field">
            <label for="co-state">State</label>
            <input id="co-state" class="checkout-input" type="text" autocomplete="address-level1" maxlength="100" required>
          </div>
        </div>

        <p id="checkout-status" class="checkout-status" role="status" aria-live="polite"></p>

        <button type="submit" id="checkout-submit-btn" class="btn btn-primary btn-full">
          Place Order — ${formatMoney(subtotal)}
        </button>
      </form>
    `;

    const form = document.getElementById('checkout-form');
    const statusEl = document.getElementById('checkout-status');
    const submitBtn = document.getElementById('checkout-submit-btn');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const shippingAddress = {
        fullName: document.getElementById('co-fullname').value.trim(),
        phone: document.getElementById('co-phone').value.trim(),
        street: document.getElementById('co-street').value.trim(),
        city: document.getElementById('co-city').value.trim(),
        state: document.getElementById('co-state').value.trim(),
        postalCode: document.getElementById('co-postal').value.trim(),
      };

      if (!isConfigured || !user) {
        state.cart = [];
        persistCart();
        updateBadges();
        renderCart();
        closeModal('checkout-dialog');
        showToast('Preview order confirmed! Add Firebase keys to save real orders.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Placing order...';
      statusEl.textContent = '';

      try {
        const orderId = await fb.createOrder(user, { shippingAddress, items, subtotal });
        state.cart = [];
        saveJson(STORAGE_KEYS.cart, state.cart);
        updateBadges();
        renderCart();

        body.innerHTML = `
          <div class="checkout-auth-gate">
            <h2 class="qv-title" style="margin-top: 0;">Order Placed</h2>
            <p>
              Thank you, ${shippingAddress.fullName}! Your order <strong>#${orderId.slice(0, 8).toUpperCase()}</strong> has been saved to your J&amp;W account.
            </p>
            <div class="hero-cta-row" style="justify-content: center;">
              <a href="login.html" class="btn btn-primary">View Order History</a>
              <form method="dialog">
                <button type="submit" class="btn btn-outline">Continue Shopping</button>
              </form>
            </div>
          </div>
        `;
      } catch (err) {
        statusEl.textContent = fb.formatError(err);
        submitBtn.disabled = false;
        submitBtn.textContent = `Place Order — ${formatMoney(subtotal)}`;
      }
    });

    openModal('checkout-dialog');
  }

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

  function applyHeroContent(cloudHero) {
    const hero = cloudHero ? { ...DEFAULT_HERO, ...cloudHero } : DEFAULT_HERO;
    const imgEl = document.getElementById('hero-image');
    const eyebrowEl = document.getElementById('hero-eyebrow');
    const line1El = document.getElementById('hero-title-line1');
    const line2El = document.getElementById('hero-title-line2');
    const brEl = document.getElementById('hero-title-br');
    const subtitleEl = document.getElementById('hero-subtitle');
    const primaryBtn = document.getElementById('hero-cta-primary');
    const secondaryBtn = document.getElementById('hero-cta-secondary');

    if (imgEl && hero.image) {
      imgEl.src = hero.image;
      if (hero.imageAlt) imgEl.alt = hero.imageAlt;
    }
    if (eyebrowEl) {
      const text = (hero.eyebrow || '').trim();
      eyebrowEl.textContent = text;
      eyebrowEl.hidden = text.length === 0;
    }
    if (line1El) line1El.textContent = hero.titleLine1 || DEFAULT_HERO.titleLine1;
    if (line2El && brEl) {
      const t2 = (hero.titleLine2 || '').trim();
      line2El.textContent = t2;
      line2El.hidden = t2.length === 0;
      brEl.hidden = t2.length === 0;
    }
    if (subtitleEl) {
      const sub = (hero.subtitle || '').trim();
      subtitleEl.textContent = sub;
      subtitleEl.hidden = sub.length === 0;
    }
    if (primaryBtn) {
      primaryBtn.textContent = hero.primaryCtaLabel || DEFAULT_HERO.primaryCtaLabel;
      primaryBtn.dataset.jumpCategory = hero.primaryCtaCategory || 'jackets';
    }
    if (secondaryBtn) {
      const secLabel = (hero.secondaryCtaLabel || '').trim();
      secondaryBtn.textContent = secLabel;
      secondaryBtn.dataset.jumpCategory = hero.secondaryCtaCategory || 'watches';
      secondaryBtn.hidden = secLabel.length === 0;
    }
  }

  function bindFirebaseAuth() {
    const fb = window.JWFirebase;
    if (!fb) return;

    if (fb.isConfigured() && typeof fb.subscribeCatalogProducts === 'function') {
      fb.subscribeCatalogProducts(
        (cloudProducts) => {
          if (Array.isArray(cloudProducts) && cloudProducts.length > 0) {
            PRODUCTS = cloudProducts;
            renderCatalog();
            renderPairings();
            renderCart();
            renderWishlist();
            updateBadges();
          }
        },
        (err) => {
          console.warn('Could not load live catalog from Firestore:', err);
        }
      );
    }

    if (fb.isConfigured() && typeof fb.subscribeHeroContent === 'function') {
      fb.subscribeHeroContent(
        (cloudHero) => applyHeroContent(cloudHero),
        (err) => console.warn('Could not load live hero section from Firestore:', err)
      );
    }

    fb.onAuthChange(async (user) => {
      updateHeaderAccountUI(user);
      if (!user || !fb.isConfigured()) return;

      try {
        const userDoc = await fb.ensureUserDoc(user, state.cart, state.wishlist);
        if (Array.isArray(userDoc.cart)) {
          state.cart = userDoc.cart;
          saveJson(STORAGE_KEYS.cart, state.cart);
        }
        if (Array.isArray(userDoc.wishlist)) {
          state.wishlist = userDoc.wishlist;
          saveJson(STORAGE_KEYS.wishlist, state.wishlist);
        }
        updateBadges();
        renderCatalog();
        renderCart();
        renderWishlist();
      } catch (err) {
        console.warn('Could not load user profile from Firestore:', err);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupDialogLightDismissFallback();
    renderCatalog();
    renderPairings();
    renderCart();
    renderWishlist();
    updateBadges();

    if (window.JWFirebase) {
      bindFirebaseAuth();
    } else {
      window.addEventListener('jw:firebase-ready', bindFirebaseAuth, { once: true });
    }

    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        state.sort = e.target.value;
        renderCatalog();
      });
    }

    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        renderSearchResults(e.target.value);
      });
    }

    const newsletterForm = document.getElementById('newsletter-form');
    if (newsletterForm) {
      newsletterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('newsletter-email');
        const statusEl = document.getElementById('newsletter-status');
        if (!emailInput || !statusEl) return;

        if (!emailInput.checkValidity()) {
          statusEl.textContent = 'Please enter a valid email address.';
          return;
        }
        statusEl.textContent = `Welcome to J&W! We've registered ${emailInput.value} for early access drops.`;
        emailInput.value = '';
      });
    }
  });
})();

(() => {
  'use strict';

  const setupNotice = document.getElementById('firebase-setup-notice');
  const setupMessage = document.getElementById('firebase-setup-message');
  const authView = document.getElementById('auth-view');
  const accountView = document.getElementById('account-view');

  const asideHeading = document.getElementById('aside-heading');
  const asideCopy = document.getElementById('aside-copy');

  const tabSignIn = document.getElementById('tab-signin');
  const tabSignUp = document.getElementById('tab-signup');
  const loginTitle = document.getElementById('login-title');
  const loginIntro = document.getElementById('login-intro');
  const nameWrap = document.getElementById('name-field-wrap');
  const nameInput = document.getElementById('login-name');
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const passwordToggle = document.getElementById('password-toggle');
  const forgotPasswordBtn = document.getElementById('forgot-password-btn');
  const submitBtn = document.getElementById('auth-submit-btn');
  const googleBtn = document.getElementById('google-signin-btn');
  const loginForm = document.getElementById('login-form');
  const statusMessage = document.getElementById('login-status');

  const accountName = document.getElementById('account-name');
  const accountEmail = document.getElementById('account-email');
  const signOutBtn = document.getElementById('signout-btn');
  const ordersList = document.getElementById('orders-list');

  let authMode = 'signin';

  function setStatus(text, isError = false) {
    statusMessage.textContent = text;
    statusMessage.classList.toggle('is-error', isError);
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  }

  function setBusy(busy) {
    submitBtn.disabled = busy;
    googleBtn.disabled = busy;
    forgotPasswordBtn.disabled = busy;
  }

  function switchAuthMode(mode) {
    authMode = mode === 'signup' ? 'signup' : 'signin';
    const isSignup = authMode === 'signup';

    tabSignIn.classList.toggle('is-active', !isSignup);
    tabSignUp.classList.toggle('is-active', isSignup);
    tabSignIn.setAttribute('aria-selected', String(!isSignup));
    tabSignUp.setAttribute('aria-selected', String(isSignup));

    nameWrap.hidden = !isSignup;
    nameInput.required = isSignup;
    passwordInput.autocomplete = isSignup ? 'new-password' : 'current-password';
    forgotPasswordBtn.hidden = isSignup;

    loginTitle.textContent = isSignup ? 'Create account' : 'Sign in';
    loginIntro.textContent = isSignup
      ? 'Create a J&W account to save your wishlist, bag, and orders across devices.'
      : 'Enter your email and password, or continue with Google.';
    submitBtn.textContent = isSignup ? 'Create account' : 'Sign in';
    setStatus('');
  }

  function checkEnvironmentNotice() {
    if (window.location.protocol === 'file:') {
      setupNotice.hidden = false;
      setupMessage.innerHTML =
        'Firebase sign-in requires running on a web server (like GitHub Pages or <code>npx serve</code>), not <code>file://</code>.';
      return false;
    }

    const configured =
      typeof window.isJWFirebaseConfigured === 'function' &&
      window.isJWFirebaseConfigured();

    setupNotice.hidden = configured;
    return configured;
  }

  async function renderOrderHistory(user) {
    const fb = window.JWFirebase;
    if (!fb || !fb.isConfigured()) return;

    ordersList.innerHTML = '<p class="orders-empty">Loading orders...</p>';
    try {
      const orders = await fb.getUserOrders(user.uid);
      if (orders.length === 0) {
        ordersList.innerHTML =
          '<p class="orders-empty">No orders placed yet. Items you check out will appear here.</p>';
        return;
      }

      ordersList.innerHTML = orders
        .map((order) => {
          const dateLabel = order.createdMillis
            ? new Date(order.createdMillis).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : 'Just now';
          const itemsSummary = (order.items || [])
            .map((item) => `${item.qty}× ${item.name} (${item.variant})`)
            .join(', ');
          const cityLine = order.shippingAddress
            ? `${order.shippingAddress.city}, ${order.shippingAddress.postalCode}`
            : '';

          return `
            <article class="order-card">
              <div class="order-card-top">
                <span class="order-id">Order #${order.id.slice(0, 8).toUpperCase()}</span>
                <span class="order-status-pill">${order.status || 'placed'}</span>
              </div>
              <div class="order-meta">${dateLabel}${cityLine ? ` · ${cityLine}` : ''}</div>
              <p class="order-items-text">${itemsSummary}</p>
              <div class="order-total">${formatMoney(order.subtotal)}</div>
            </article>
          `;
        })
        .join('');
    } catch (err) {
      ordersList.innerHTML = `<p class="orders-empty">${fb.formatError(err)}</p>`;
    }
  }

  async function updateAdminLinkVisibility(user) {
    const adminLink = document.getElementById('admin-dashboard-link');
    if (!adminLink) return;
    adminLink.hidden = true;
    const fb = window.JWFirebase;
    if (!user || !fb || typeof fb.checkIsAdmin !== 'function') return;
    const isAdmin = await fb.checkIsAdmin(user.uid);
    if (fb.getCurrentUser()?.uid === user.uid) {
      adminLink.hidden = !isAdmin;
    }
  }

  function renderAuthState(user) {
    if (user) {
      authView.hidden = true;
      accountView.hidden = false;
      asideHeading.textContent = 'Your Atelier.';
      asideCopy.textContent =
        'Your bag and wishlist stay synced automatically. Track every order below.';
      accountName.textContent = user.displayName || 'J&W Member';
      accountEmail.textContent = user.email || '';
      updateAdminLinkVisibility(user);
      renderOrderHistory(user);
    } else {
      authView.hidden = false;
      accountView.hidden = true;
      updateAdminLinkVisibility(null);
      asideHeading.textContent = 'Welcome back.';
      asideCopy.textContent =
        'Sync your shopping bag and wishlist across devices, and track your jacket and timepiece orders.';
    }
  }

  tabSignIn.addEventListener('click', () => switchAuthMode('signin'));
  tabSignUp.addEventListener('click', () => switchAuthMode('signup'));

  passwordToggle.addEventListener('click', () => {
    const showPassword = passwordInput.type === 'password';
    passwordInput.type = showPassword ? 'text' : 'password';
    passwordToggle.textContent = showPassword ? 'Hide' : 'Show';
    passwordToggle.setAttribute('aria-label', `${showPassword ? 'Hide' : 'Show'} password`);
    passwordToggle.setAttribute('aria-pressed', String(showPassword));
  });

  [nameInput, emailInput, passwordInput].forEach((input) => {
    input.addEventListener('input', () => {
      if (statusMessage.classList.contains('is-error')) {
        setStatus('');
      }
    });
  });

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!loginForm.reportValidity()) {
      setStatus('');
      return;
    }

    if (!checkEnvironmentNotice() || !window.JWFirebase) {
      setStatus(
        'Firebase keys are not added yet. Add your project config in js/jw-firebase-config.js first.',
        true
      );
      return;
    }

    setBusy(true);
    setStatus(authMode === 'signup' ? 'Creating your account...' : 'Signing you in...');
    try {
      if (authMode === 'signup') {
        await window.JWFirebase.signUpEmail(
          nameInput.value,
          emailInput.value,
          passwordInput.value
        );
      } else {
        await window.JWFirebase.signInEmail(emailInput.value, passwordInput.value);
      }
      passwordInput.value = '';
      setStatus('');
    } catch (err) {
      setStatus(window.JWFirebase.formatError(err), true);
    } finally {
      setBusy(false);
    }
  });

  googleBtn.addEventListener('click', async () => {
    if (!checkEnvironmentNotice() || !window.JWFirebase) {
      setStatus(
        'Firebase keys are not added yet. Add your project config in js/jw-firebase-config.js first.',
        true
      );
      return;
    }

    setBusy(true);
    setStatus('Opening Google Sign-In...');
    try {
      await window.JWFirebase.signInGoogle();
      setStatus('');
    } catch (err) {
      setStatus(window.JWFirebase.formatError(err), true);
    } finally {
      setBusy(false);
    }
  });

  forgotPasswordBtn.addEventListener('click', async () => {
    if (!emailInput.reportValidity()) {
      setStatus('Enter your email address above first to receive a reset link.', true);
      return;
    }

    if (!checkEnvironmentNotice() || !window.JWFirebase) {
      setStatus(
        'Firebase keys are not added yet. Add your project config in js/jw-firebase-config.js first.',
        true
      );
      return;
    }

    setBusy(true);
    try {
      await window.JWFirebase.resetPassword(emailInput.value);
      setStatus(`Password reset link sent to ${emailInput.value.trim()}. Check your inbox.`);
    } catch (err) {
      setStatus(window.JWFirebase.formatError(err), true);
    } finally {
      setBusy(false);
    }
  });

  signOutBtn.addEventListener('click', async () => {
    if (!window.JWFirebase) return;
    await window.JWFirebase.logout();
  });

  function bindFirebaseAuth() {
    if (!window.JWFirebase) return;
    window.JWFirebase.onAuthChange((user) => {
      renderAuthState(user);
    });
  }

  checkEnvironmentNotice();
  if (window.JWFirebase) {
    bindFirebaseAuth();
  } else {
    window.addEventListener('jw:firebase-ready', bindFirebaseAuth, { once: true });
  }
})();

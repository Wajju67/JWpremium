(() => {
  'use strict';

  const STORAGE_KEY = 'color-scheme';
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function getMetaEl() {
    return document.querySelector('meta[name="color-scheme"]');
  }

  function getStoredScheme() {
    try {
      const val = localStorage.getItem(STORAGE_KEY);
      return val === 'light' || val === 'dark' ? val : null;
    } catch {
      return null;
    }
  }

  function applyMeta(value) {
    const meta = getMetaEl();
    if (meta) {
      meta.content = value === 'light' || value === 'dark' ? value : 'light dark';
    }
  }

  function getSystemScheme() {
    return mediaQuery.matches ? 'dark' : 'light';
  }

  function getRenderedScheme() {
    return getStoredScheme() || getSystemScheme();
  }

  function toggleTheme() {
    const current = getRenderedScheme();
    const target = current === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();

    if (target === system) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      applyMeta('light dark');
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, target);
      } catch {
        // Ignore storage errors
      }
      applyMeta(target);
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-theme-toggle]');
    if (btn) {
      toggleTheme();
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      applyMeta(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark');
    }
  });
})();

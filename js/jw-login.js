(() => {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const emailInput = document.getElementById('login-email');
    const passwordInput = document.getElementById('login-password');
    const passwordToggle = document.getElementById('password-toggle');
    const signInButton = document.getElementById('login-preview-button');
    const status = document.getElementById('login-status');

    if (!emailInput || !passwordInput || !passwordToggle || !signInButton || !status) return;

    const showPreviewStatus = () => {
      if (!emailInput.reportValidity() || !passwordInput.reportValidity()) {
        status.textContent = '';
        return;
      }
      status.textContent =
        'This is a UI-only preview. Authentication is not connected, and your details were not sent.';
    };

    passwordToggle.addEventListener('click', () => {
      const showPassword = passwordInput.type === 'password';
      passwordInput.type = showPassword ? 'text' : 'password';
      passwordToggle.textContent = showPassword ? 'Hide' : 'Show';
      passwordToggle.setAttribute('aria-label', `${showPassword ? 'Hide' : 'Show'} password`);
      passwordToggle.setAttribute('aria-pressed', String(showPassword));
    });

    signInButton.addEventListener('click', showPreviewStatus);

    [emailInput, passwordInput].forEach((input) => {
      input.addEventListener('input', () => {
        status.textContent = '';
      });
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          showPreviewStatus();
        }
      });
    });
  });
})();

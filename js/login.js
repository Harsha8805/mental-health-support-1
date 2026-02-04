document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('login-form');
  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const toggle = document.getElementById('togglePassword');
  const errorBox = document.getElementById('login-error');

  toggle?.addEventListener('click', function () {
    const type = password.getAttribute('type') === 'password' ? 'text' : 'password';
    password.setAttribute('type', type);
    // update icon (eye / eye-off)
    const icon = toggle.querySelector('.icon');
    const sr = toggle.querySelector('.sr-only');
    const eyeSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
    const eyeOffSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0112 20c-7 0-11-8-11-8a20 20 0 015.64-6.36"></path><path d="M1 1l22 22"></path><path d="M9.88 9.88A3 3 0 1014.12 14.12"></path></svg>';
    if (icon) icon.innerHTML = type === 'password' ? eyeSvg : eyeOffSvg;
    const label = type === 'password' ? 'Show password' : 'Hide password';
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('aria-pressed', String(type === 'text'));
    if (sr) sr.textContent = label;
    // return focus to the password field so keyboard users keep context
    password.focus();
  });

  // Clear errors as user types
  function clearErrorFor(el) {
    errorBox.textContent = '';
    el && el.removeAttribute('aria-invalid');
  }
  [email, password].forEach(el => el?.addEventListener('input', () => clearErrorFor(el)));

  form?.addEventListener('submit', function (e) {
    e.preventDefault();
    errorBox.textContent = '';
    email.removeAttribute('aria-invalid'); password.removeAttribute('aria-invalid');

    if (!email.value || !validateEmail(email.value)) {
      errorBox.textContent = 'Please enter a valid email address.';
      email.setAttribute('aria-invalid', 'true');
      email.focus();
      return;
    }

    if (!password.value || password.value.length < 6) {
      errorBox.textContent = 'Please enter your password (min 6 characters).';
      password.setAttribute('aria-invalid', 'true');
      password.focus();
      return;
    }

    // Demo login: set a simple flag and store user email, then redirect to homepage
    try {
      localStorage.setItem('mh_logged_in', '1');
      if (email && email.value) localStorage.setItem('mh_user_email', String(email.value).trim().toLowerCase());
    } catch (err) { /* ignore */ }
    window.location.href = 'index.html';
  });

  function validateEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }
});

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.menu-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const nav = document.getElementById('site-nav');
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('open');
    });
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 700) {
      document.getElementById('site-nav')?.classList.remove('open');
      document.querySelectorAll('.menu-toggle').forEach(b => b.setAttribute('aria-expanded', 'false'));
    }
  });

  // Resource details toggle
  document.querySelectorAll('.toggle-details').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('aria-controls');
      const details = document.getElementById(id);
      const open = details.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Hide' : 'Wanna see?';
      details.hidden = !open;
      details.setAttribute('aria-hidden', String(!open));
      if (open) details.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    });
  });

  // Simple auth guard: block access to pages unless logged in
  try {
    const isLoginPage = location.pathname.endsWith('login.html') || location.href.includes('login.html');
    const loggedIn = localStorage.getItem('mh_logged_in') === '1';

    // If not on login page and not logged in, redirect to login
    if (!isLoginPage && !loggedIn) {
      location.href = 'login.html';
      return;
    }

    // If on login page and already logged in, send them to homepage
    if (isLoginPage && loggedIn) {
      location.href = 'index.html';
      return;
    }

    // Turn login link into logout when logged in
    document.querySelectorAll('a[href="login.html"]').forEach(a => {
      if (loggedIn) {
        a.textContent = 'Logout';
        a.href = '#';
        a.id = 'logout-link';
        a.addEventListener('click', (ev) => {
          ev.preventDefault();
          try { localStorage.removeItem('mh_logged_in'); } catch (e) {}
          location.href = 'login.html';
        });
      }
    });
  } catch (err) { /* ignore errors accessing localStorage in restricted contexts */ }
});
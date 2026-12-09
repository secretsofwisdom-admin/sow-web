
// Loader: wait for all resources
window.addEventListener('load', () => {
  const loader = document.getElementById('loader');
  if(loader){
    loader.style.opacity = '0';
    setTimeout(()=> loader.style.display='none', 1000);
  }
});

// Expandable card handler (posts + services)
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.post-card-header, .svc-card-header').forEach(header => {
    header.addEventListener('click', (e) => {
      // Don't toggle if clicking a CTA link inside the expanded body
      if (e.target.closest('.svc-card-body a.btn-cta, .post-card-body a')) return;
      const card = header.closest('.post-card, .svc-card');
      const wasExpanded = card.classList.contains('expanded');
      card.classList.toggle('expanded');
      header.setAttribute('aria-expanded', !wasExpanded);
      if (wasExpanded) {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    header.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        header.click();
      }
    });
  });
});

// The current page's menu link (2026-11-09). Marked here rather than in the
// markup because the eleven menus must stay byte-identical
// (scripts/check_theme_invariants.py, check 1). Cloudflare serves pages
// without ".html" too, and "/" is the home page, so both are normalised.
document.addEventListener('DOMContentLoaded', () => {
  const page = (p) => {
    let name = p.split('/').pop() || 'index';
    name = name.replace(/\.html$/, '');
    return name === '' ? 'index' : name;
  };
  const here = page(location.pathname);
  document.querySelectorAll('nav a[href]:not(.nav-logo)').forEach(link => {
    if (link.closest('.acct-menu')) return; // the account list's own links
    const href = link.getAttribute('href');
    if (/^[a-z]+:/i.test(href)) return; // external links (YouTube)
    if (page(href.split(/[?#]/)[0]) === here) link.setAttribute('aria-current', 'page');
  });
});

// Sign in / account item in the menu (2026-12-08, the owner: one button).
// Signed out it reads "Sign in" and opens the account page, which sends the
// visitor back here after a password sign-in (?next=, an allowlist on that
// page). Signed in it reads "Account ▾" and opens a small list: My charts,
// Sign out. The state comes from /api/account/me — the session cookie is
// HttpOnly, so the page cannot read it — and the item stays invisible
// (holding its place) until the answer arrives.
document.addEventListener('DOMContentLoaded', () => {
  const item = document.querySelector('.nav-acct');
  if (!item) return;
  const link = item.querySelector('.nav-auth');
  const menu = item.querySelector('.acct-menu');
  const signOut = item.querySelector('.acct-signout');

  // This page as the account page's ?next= expects it: "calculator.html",
  // "ru/calculator.html", "index.html", "ru/index.html".
  const here = () => {
    let p = location.pathname.replace(/^\/+/, '');
    if (p === '' || p.endsWith('/')) p += 'index';
    if (!/\.html$/.test(p)) p += '.html';
    return p;
  };
  const onAccountPage = () => /(^|\/)account\.html$/.test(here());

  const setOpen = (open) => {
    menu.hidden = !open;
    link.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  const setState = (signedIn) => {
    item.classList.toggle('is-in', signedIn);
    item.classList.toggle('is-out', !signedIn);
    setOpen(false);
    if (signedIn) {
      link.setAttribute('href', 'account.html');
      link.setAttribute('role', 'button');
    } else {
      link.removeAttribute('role');
      link.removeAttribute('aria-expanded');
      link.setAttribute('href', onAccountPage()
        ? 'account.html'
        : 'account.html?next=' + encodeURIComponent(here()));
    }
  };

  fetch('/api/account/me', { credentials: 'same-origin', cache: 'no-store' })
    .then(r => r.json())
    .then(d => setState(!!(d && d.authenticated)))
    .catch(() => setState(false));

  const items = () => [...menu.querySelectorAll('a, button')];

  link.addEventListener('click', (e) => {
    if (!item.classList.contains('is-in')) return; // a plain link
    e.preventDefault();
    setOpen(menu.hidden);
  });
  link.addEventListener('keydown', (e) => {
    if (!item.classList.contains('is-in')) return;
    if (e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      if (e.key === 'ArrowDown') items()[0].focus();
    }
  });
  menu.addEventListener('keydown', (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = list.length;
      list[(i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n].focus();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      link.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !item.contains(e.target)) setOpen(false);
  });

  signOut.addEventListener('click', () => {
    signOut.disabled = true;
    fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
      .catch(() => {})
      .then(() => {
        // The account page and the BaZi calculator show the account's data
        // (the BaZi app restores its chart after a reload); elsewhere the
        // item just turns back into "Sign in" — the astrology app would lose
        // its chart on a reload.
        if (/(^|\/)(account|calculator)\.html$/.test(here())) {
          location.reload();
          return;
        }
        signOut.disabled = false;
        setState(false);
        link.focus();
      });
  });
});

// Mobile hamburger navigation
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    // Close the menu after tapping any link (not the account item while it
    // opens its own list).
    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        if (link.classList.contains('nav-auth') &&
            link.closest('.nav-acct').classList.contains('is-in')) return;
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
});

// Fade-up: init as soon as DOM is ready (don't wait for images)
document.addEventListener('DOMContentLoaded', () => {
  const observers = document.querySelectorAll('.fade-up');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){ entry.target.classList.add('visible'); }
    });
  }, {threshold: 0.1});
  observers.forEach(el => observer.observe(el));
});

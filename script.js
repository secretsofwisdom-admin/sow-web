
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
    .then(d => {
      setState(!!(d && d.authenticated));
      try { startAudience(d, menu, signOut); } catch { /* optional */ }
    })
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

function startAudience(config,menu,signOut) {
  if (!config || window.top!==window || location.hostname!=='secretsofwisdom.org') return;
  const key='sow-audience-v1';
  const ru=document.documentElement.lang==='ru'||location.pathname.startsWith('/ru/');
  let storage;
  try { storage=window.localStorage; } catch {}
  const frame=document.getElementById('calc-frame');
  if (config.audienceOwner) {
    const link=document.createElement('a');
    link.href='/audience';
    link.textContent=ru?'Статистика':'Statistics';
    menu.insertBefore(link,signOut);
    storage?.setItem(key,'no');
    return;
  }
  if (!storage || !config.audienceEnabled || navigator.globalPrivacyControl || navigator.doNotTrack==='1' ||
      navigator.webdriver || document.prerendering) return;
  try { storage.getItem(key); } catch { return; }
  let source='direct';
  if (document.referrer) {
    const host=new URL(document.referrer).hostname;
    const matches=d=>host===d||host.endsWith('.'+d);
    source=host===location.hostname?'internal':
      matches('t.me')||matches('telegram.org')?'telegram':
      matches('youtu.be')?'youtube':
      /^([a-z0-9-]+\.)?google\.[a-z.]{2,6}$/.test(host)?'google':
      matches('yandex.ru')?'yandex':
      ['facebook','instagram','youtube','yandex'].find(x=>matches(x+'.com'))||'other';
  }
  const tag=new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
  if (['google','telegram','facebook','instagram','youtube','yandex'].includes(tag)) source=tag;
  function allowed(){
    const saved=storage.getItem(key)||'';
    const [value,until]=saved.split('.');
    return /^[a-f0-9]{32}$/.test(value)&&Number(until)>Date.now()?value:null;
  }
  function send(event){
    let id;
    try { id=allowed(); } catch { return; }
    if (!id) return;
    fetch('/api/audience',{method:'POST',headers:{'Content-Type':'application/json'},
      credentials:'same-origin',referrerPolicy:'origin',keepalive:true,
      body:JSON.stringify({event,id,source})}).catch(()=>{});
  }
  const view=()=>send(frame?'calculator':'site');
  function ask(){
    if (document.querySelector('#audience-choice')) return;
    const box=document.createElement('aside');
    box.id='audience-choice';
    box.style.cssText='position:fixed;z-index:99999;bottom:max(12px,env(safe-area-inset-bottom));right:12px;width:min(425px,calc(100% - 24px));box-sizing:border-box;padding:16px 18px;background:#0c1929;color:#f8edd8;border:1px solid #c9a66a;font:16px/1.42 system-ui;max-height:55dvh;overflow:auto';
    if(document.documentElement.dataset?.theme==='light'){
      box.style.background='#fffaf0'; box.style.color='#242b33';
    }
    box.textContent=ru?'Разрешить дополнительную статистику на 90 дней? Случайный код браузера помогает считать повторные посещения. Учитываем страну, источник перехода, разделы и число расчётов без данных карты. Изменить выбор можно на странице входа в кабинет.':'Allow optional statistics for 90 days? A random browser code helps count repeat visits. We count country, referral source, sections and calculations without chart data. Change this on the account page.';
    const row=document.createElement('div');
    const policy=document.createElement('a');
    policy.textContent=ru?'Как используются данные':'How data is used';
    policy.href=ru?'/ru/privacy':'/privacy';
    policy.target='_blank';
    policy.rel='noopener noreferrer';
    policy.style.cssText='display:block;color:inherit;text-decoration:underline;margin-top:8px';
    box.append(row);
    for(const yes of [false,true]){
      const btn=document.createElement('button');
      btn.textContent=yes?(ru?'Разрешить':'Allow'):(ru?'Отказаться':'Decline');
      btn.style.cssText='font:inherit;color:inherit;background:none;border:1px solid #cea967;padding:9px 12px;margin:12px 10px 0 0;cursor:pointer';
      btn.onclick=()=>{
        const was=allowed();
        const value=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
        try { storage.setItem(key,yes?(was?storage.getItem(key):value+'.'+(Date.now()+90*86400000)):'no'); } catch { box.remove(); return; }
        box.remove();
        if (yes&&!was) view();
      };
      row.append(btn);
    }
    box.append(policy);
    document.body.append(box);
  }
  const choice=document.createElement('button');
  choice.type='button';
  choice.textContent=ru?'Настройки статистики':'Analytics preferences';
  choice.style.cssText='font:inherit;color:inherit;background:none;border:none;text-decoration:underline;cursor:pointer;padding:8px';
  choice.onclick=ask;
  document.querySelector('main.acct-page')?.append(choice);
  if (allowed()) view();
  else if (storage.getItem(key)!=='no') ask();
  window.addEventListener('storage',e=>{
    if (e.key===key) document.querySelector('#audience-choice')?.remove();
  });
  if (frame) window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==frame.contentWindow||typeof e.data!=='string') return;
    const action=/^sow:audience:(cast|calendar|palaces|elements)$/.exec(e.data)?.[1];
    if(action) send(action);
  });
}

/* CONCORD — интерактивность сайта (без зависимостей) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  // Конфигурация берется из data-атрибутов <html> (без inline-скриптов — строгая CSP).
  const CFG = { root: root.dataset.root || '', wa: (root.dataset.wa || '').replace(/\D/g, ''), api: root.dataset.api === '/api' ? '/api' : '' };
  const clampInt = (v, lo, hi) => { const n = Number(v); return Number.isInteger(n) ? Math.min(hi, Math.max(lo, n)) : lo; };

  /* ---------- задержки анимаций из data-d (вместо style="--d:…") ---------- */
  $$('[data-d]').forEach((el) => el.style.setProperty('--d', `${clampInt(el.dataset.d, 0, 2000)}ms`));

  /* ---------- sticky header ---------- */
  const header = $('[data-header]');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- мобильное меню ---------- */
  const menu = $('[data-menu]');
  const burger = $('[data-menu-toggle]');
  const setMenu = (open) => {
    if (!menu) return;
    menu.hidden = !open;
    root.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    header.classList.toggle('is-scrolled', open || window.scrollY > 24);
  };
  burger && burger.addEventListener('click', () => setMenu(menu.hidden));
  menu && $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  /* ---------- плавное появление ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('is-in'));

  /* ---------- счетчики ---------- */
  const counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1400;
        const tick = (t) => {
          const k = Math.min(1, (t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
          el.textContent = v;
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.5 });
    counters.forEach((c) => co.observe(c));
  }

  /* ---------- технологии: вкладки ---------- */
  $$('[data-tabs]').forEach((box) => {
    const tabs = $$('[data-tab]', box);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $(`[data-panel="${t.dataset.tab}"]`, box).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.tabIndex = i ? -1 : 0;
      t.addEventListener('click', () => select(t));
      t.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) select(t); });
      t.addEventListener('keydown', (e) => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  });

  /* ---------- модальное окно расчета ---------- */
  const modal = $('[data-quote-modal]');
  const openModal = (product) => {
    if (!modal) return;
    const form = $('form', modal);
    resetForm(form);
    const req = $('[name="request"]', form);
    if (product && req && !req.value) req.value = product;
    setMenu(false);
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('input:not([type=hidden])', modal)?.focus(), 50);
  };
  const closeModal = () => { modal.close ? modal.close() : modal.removeAttribute('open'); };
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-quote-open]');
    if (btn) { e.preventDefault(); openModal(btn.dataset.quoteProduct); }
  });
  if (modal) {
    $('[data-quote-close]', modal).addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    modal.addEventListener('close', () => { document.body.style.overflow = ''; });
  }

  /* ---------- формы ---------- */
  const MAX_FILE = 10 * 1024 * 1024;
  const FILE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
  const resetForm = (form) => {
    if (!form || !form.classList.contains('is-sent')) return;
    form.classList.remove('is-sent');
    form.reset();
    delete form.dataset.idem;
    form._upload = null;
    $$('.file', form).forEach((f) => { f.classList.remove('has-file'); $('[data-file-name]', f).textContent = 'Загрузить файл'; });
  };
  $$('[data-file]').forEach((input) => {
    input.addEventListener('change', () => {
      const f = input.files[0], wrap = input.closest('.file');
      // Проверка только для удобства: реальная проверка типа и размера — на сервере.
      if (f && (f.size > MAX_FILE || !FILE_TYPES.includes(f.type))) {
        alert('Подходят PNG, JPG, WebP или PDF до 10 МБ. Другие форматы отправьте, пожалуйста, в WhatsApp.');
        input.value = '';
      }
      const ok = input.files[0];
      wrap.classList.toggle('has-file', !!ok);
      $('[data-file-name]', wrap).textContent = ok ? ok.name : 'Загрузить файл';
    });
  });

  const labels = { name: 'Имя', company: 'Компания', phone: 'Телефон', whatsapp: 'WhatsApp', product: 'Продукт', method: 'Нанесение', quantity: 'Тираж', request: 'Задача' };
  const toMessage = (form) => {
    const fd = new FormData(form), lines = ['Заявка с сайта CONCORD'];
    for (const [k, v] of fd.entries()) {
      if (typeof v !== 'string' || !v.trim() || !labels[k]) continue;
      const el = form.elements[k];
      const text = el && el.tagName === 'SELECT' ? el.selectedOptions[0].textContent : v.trim();
      lines.push(`${labels[k]}: ${text}`);
    }
    const file = fd.get('logo');
    if (file && file.name) lines.push('Логотип: отправлю следующим сообщением');
    return lines.join('\n');
  };
  const waUrl = (text) => `https://wa.me/${CFG.wa}?text=${encodeURIComponent(text)}`;

  // --- API заявок: анонимная сессия + CSRF-токен, ключ идемпотентности, загрузка файла ---
  let session = null;
  const getSession = async (force) => {
    if (!force && session && Date.now() - session.t < 50 * 60 * 1000) return session;
    const res = await fetch(`${CFG.api}/session`, { method: 'GET', credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('session');
    const data = await res.json();
    if (typeof data.csrf !== 'string' || !/^[A-Za-z0-9_-]{20,200}$/.test(data.csrf)) throw new Error('session');
    session = { csrf: data.csrf, t: Date.now() };
    return session;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const readError = async (res) => { try { const j = await res.json(); return j && j.error ? j.error : {}; } catch (_) { return {}; } };

  const apiPost = async (path, body, headers, attempt = 0) => {
    const s = await getSession(attempt > 0);
    const res = await fetch(`${CFG.api}${path}`, { method: 'POST', credentials: 'same-origin', cache: 'no-store', body, headers: { Accept: 'application/json', 'X-CSRF-Token': s.csrf, ...headers } });
    if (attempt < 2) {
      if (res.status === 403) { const e = await readError(res); if (e.code === 'csrf') return apiPost(path, body, headers, attempt + 1); return { res, error: e }; }
      if (res.status === 425) { await sleep(clampInt(res.headers.get('Retry-After'), 1, 5) * 1000); return apiPost(path, body, headers, attempt + 1); }
    }
    return { res, error: res.ok ? null : await readError(res) };
  };

  const buildPayload = (form) => {
    const fd = new FormData(form), out = {};
    for (const k of ['source', 'product', 'method', 'name', 'company', 'phone', 'whatsapp', 'request', 'website']) {
      const v = fd.get(k);
      if (typeof v === 'string' && (v.trim() || k === 'website')) out[k] = v.trim();
    }
    const q = fd.get('quantity');
    if (typeof q === 'string' && q.trim()) out.quantity = Number(q);
    return out;
  };

  const sendToApi = async (form) => {
    const file = form.elements.logo && form.elements.logo.files[0];
    const payload = buildPayload(form);
    if (file) {
      if (!form._upload || form._upload.file !== file) {
        const { res, error } = await apiPost('/uploads', file, { 'Content-Type': file.type || 'application/octet-stream' });
        if (!res.ok) return { ok: false, error };
        const data = await res.json();
        form._upload = { file, id: data.uploadId };
      }
      payload.uploadId = form._upload.id;
    }
    form.dataset.idem = form.dataset.idem || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
    const { res, error } = await apiPost('/quotes', JSON.stringify(payload), { 'Content-Type': 'application/json', 'Idempotency-Key': form.dataset.idem });
    return { ok: res.ok, error };
  };

  const showError = (form, message) => {
    const box = $('[data-form-error]', form);
    if (!box) return;
    box.textContent = `${message || 'Не удалось отправить заявку.'} `;
    if (CFG.wa) {
      const a = document.createElement('a');
      a.href = waUrl(toMessage(form)); a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = 'Отправить в WhatsApp';
      box.append(a);
    }
    box.hidden = false;
  };

  $$('form[data-quote]').forEach((form) => {
    if (CFG.api) form.addEventListener('focusin', () => { getSession().catch(() => {}); }, { once: true });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('[data-form-error]', form);
      if (err) err.hidden = true;
      let valid = true;
      $$('input:not([type=hidden]):not([type=file]):not([name=website]), textarea, select', form).forEach((f) => {
        const v = f.value.trim();
        let bad = f.required && !v;
        if (!bad && v && f.type === 'number') { const n = Number(v); bad = !Number.isInteger(n) || n < +(f.min || 1) || n > +(f.max || 1000000); }
        if (!bad && v && f.type === 'tel') { const d = v.replace(/\D/g, '').length; bad = d < 10 || d > 15; }
        f.closest('.field')?.classList.toggle('is-invalid', bad);
        if (bad && valid) { f.focus(); valid = false; }
      });
      if (!valid) return;
      const btn = $('[type=submit]', form);
      btn.disabled = true;
      try {
        if (CFG.api) {
          let result;
          try { result = await sendToApi(form); } catch (_) { result = { ok: false, error: {} }; }
          if (!result.ok) {
            const field = result.error && result.error.field && form.elements[result.error.field];
            if (field && field.closest) field.closest('.field')?.classList.add('is-invalid');
            showError(form, result.error && result.error.message);
            return;
          }
        } else {
          // Статическое превью без сервера: заявка уходит менеджеру в WhatsApp
          window.open(waUrl(toMessage(form)), '_blank', 'noopener,noreferrer');
        }
        delete form.dataset.idem;
        form._upload = null;
        form.classList.add('is-sent');
        $('.form-success', form).hidden = false;
      } finally {
        btn.disabled = false;
      }
    });
    form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-invalid'));
  });

  /* ---------- карточка товара: форма расчета ---------- */
  const calcBtn = $('[data-calc-toggle]');
  const calc = $('[data-calc]');
  if (calcBtn && calc) {
    calcBtn.addEventListener('click', () => {
      const open = calc.hidden;
      resetForm(calc);
      calc.hidden = !open;
      calcBtn.setAttribute('aria-expanded', String(open));
      if (open) { calc.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => $('input[name=quantity]', calc).focus({ preventScroll: true }), 400); }
    });
    if (location.hash === '#calc') calcBtn.click();
  }

  /* ---------- галерея ---------- */
  $$('[data-gallery]').forEach((g) => {
    const main = $('[data-gallery-main]', g), wrap = main.parentElement;
    $$('.gallery__thumb', g).forEach((t) => t.addEventListener('click', () => {
      $$('.gallery__thumb', g).forEach((x) => x.removeAttribute('aria-current'));
      t.setAttribute('aria-current', 'true');
      main.style.opacity = 0;
      setTimeout(() => { if (/^[\w./-]+$/.test(t.dataset.src)) main.src = t.dataset.src; main.alt = t.dataset.alt || ''; main.style.opacity = 1; }, 150);
      wrap.classList.remove('is-zoom');
    }));
    wrap.addEventListener('click', () => wrap.classList.toggle('is-zoom'));
    wrap.addEventListener('mousemove', (e) => {
      if (!wrap.classList.contains('is-zoom')) return;
      const r = wrap.getBoundingClientRect();
      main.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    });
  });

  /* ---------- постраничный показ карточек ---------- */
  const PAGE = 24;
  const pager = (items, wrap) => {
    const btn = wrap && $('[data-more]', wrap);
    let limit = PAGE, matched = items;
    const render = () => {
      items.forEach((el) => (el.hidden = true));
      matched.forEach((el, i) => { if (i < limit) { el.hidden = false; el.classList.add('is-in'); } });
      if (wrap) wrap.hidden = matched.length <= limit;
    };
    if (btn) btn.addEventListener('click', () => { limit += PAGE; render(); });
    return { set(list) { matched = list; limit = PAGE; render(); } };
  };

  $$('[data-pager]').forEach((box) => {
    const items = $$('[data-product]', box);
    const pg = pager(items, $('[data-more-wrap]', box));
    const chips = $$('[data-sub]', box).filter((b) => b.tagName === 'BUTTON');
    chips.forEach((b) => b.addEventListener('click', () => {
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const v = b.dataset.sub;
      pg.set(v ? items.filter((el) => el.dataset.sub === v) : items);
    }));
    pg.set(items);
  });

  /* ---------- каталог: фильтры и поиск ---------- */
  const catalog = $('[data-catalog]');
  if (catalog) {
    const items = $$('[data-product]', catalog);
    const search = $('[data-catalog-search]', catalog);
    const count = $('[data-catalog-count]', catalog);
    const empty = $('[data-catalog-empty]', catalog);
    const filters = $('[data-filters]', catalog);
    const pg = pager(items, $('[data-more-wrap]', catalog));
    const params = new URLSearchParams(location.search);
    if (params.get('q')) search.value = params.get('q');
    const wanted = (params.get('cat') || '').split(',').filter(Boolean);
    $$('input[name=cat]', filters).forEach((cb) => { if (wanted.includes(cb.value)) cb.checked = true; });

    const apply = () => {
      const q = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const cats = $$('input[name=cat]:checked', filters).map((i) => i.value);
      const ms = $$('input[name=method]:checked', filters).map((i) => i.value);
      const min = +($('input[name=min]:checked', filters)?.value || 0);
      const shown = items.filter((el) => {
        const okQ = q.every((w) => el.dataset.search.includes(w));
        const okC = !cats.length || cats.includes(el.dataset.cat);
        const okM = !ms.length || ms.some((m) => el.dataset.methods.split(' ').includes(m));
        const okMin = !min || +el.dataset.min <= min;
        return okQ && okC && okM && okMin;
      });
      const n = shown.length;
      pg.set(shown);
      count.textContent = n;
      empty.hidden = n > 0;
      const p = new URLSearchParams();
      if (search.value.trim()) p.set('q', search.value.trim());
      if (cats.length) p.set('cat', cats.join(','));
      history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname);
    };
    let t;
    search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(apply, 120); });
    filters.addEventListener('change', apply);
    $('[data-filters-reset]', filters).addEventListener('click', () => {
      $$('input[type=checkbox]', filters).forEach((i) => (i.checked = false));
      $('input[name=min][value="0"]', filters).checked = true;
      search.value = '';
      apply();
    });
    const openF = (o) => { filters.classList.toggle('is-open', o); document.body.style.overflow = o ? 'hidden' : ''; };
    $('[data-filters-open]', catalog).addEventListener('click', () => openF(true));
    $('[data-filters-close]', catalog).addEventListener('click', () => openF(false));
    document.addEventListener('click', (e) => { if (filters.classList.contains('is-open') && !filters.contains(e.target) && !e.target.closest('[data-filters-open]')) openF(false); });
    apply();
    if (params.get('q')) document.getElementById('all')?.scrollIntoView();
  }

  /* ---------- поиск в шапке ---------- */
  const so = $('[data-search]');
  if (so) {
    const input = $('[data-search-input]', so), out = $('[data-search-results]', so);
    let index = null;
    const load = () => index || (index = fetch(`${CFG.root}assets/js/search-index.json`).then((r) => r.json()).catch(() => []));
    const openS = (o) => {
      so.hidden = !o;
      if (o) { load(); setMenu(false); setTimeout(() => input.focus(), 30); }
    };
    $$('[data-search-open]').forEach((b) => b.addEventListener('click', () => openS(true)));
    $('[data-search-close]', so).addEventListener('click', () => openS(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !so.hidden) openS(false);
      if (e.key === '/' && so.hidden && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openS(true); }
    });
    const safePath = (p) => (typeof p === 'string' && /^[\w./-]+$/.test(p) && !p.includes('..') ? `${CFG.root}${p}` : null);
    input.addEventListener('input', async () => {
      const q = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (!q.length) { out.replaceChildren(); return; }
      const data = await load();
      const hits = (Array.isArray(data) ? data : []).filter((d) => typeof d.s === 'string' && q.every((w) => d.s.includes(w))).slice(0, 6);
      // Только DOM API и textContent — никакого innerHTML (защита от XSS, совместимо с Trusted Types).
      const nodes = hits.map((h) => {
        const href = safePath(h.u), src = safePath(h.i);
        if (!href) return null;
        const a = document.createElement('a'); a.href = href;
        if (src) { const img = document.createElement('img'); img.src = src; img.alt = ''; img.width = 52; img.height = 52; a.append(img); }
        const span = document.createElement('span'); span.textContent = String(h.n || '');
        const small = document.createElement('small'); small.textContent = String(h.c || '');
        span.append(small); a.append(span);
        return a;
      }).filter(Boolean);
      if (nodes.length) { out.replaceChildren(...nodes); return; }
      const p = document.createElement('p'); p.className = 'search-overlay__hint';
      p.append('Ничего не найдено — нажмите Enter, чтобы искать в каталоге, или ');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'link-arrow link-arrow--light'; b.dataset.quoteOpen = ''; b.textContent = 'запросите подбор';
      p.append(b, '.');
      out.replaceChildren(p);
    });
  }

  /* ---------- карта (ленивая загрузка) ---------- */
  $$('[data-map]').forEach((m) => {
    const load = () => {
      if (m.querySelector('iframe')) return;
      let url;
      try { url = new URL(m.dataset.map); } catch (_) { return; }
      if (url.protocol !== 'https:' || !['yandex.kz', 'yandex.ru'].includes(url.hostname)) return;
      const f = document.createElement('iframe');
      f.src = url.href; f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.sandbox = 'allow-scripts allow-same-origin allow-popups'; f.title = 'Карта: CONCORD, Усть-Каменогорск'; f.loading = 'lazy'; f.allowFullscreen = true;
      m.appendChild(f);
      $('[data-map-load]', m)?.remove();
    };
    $('[data-map-load]', m)?.addEventListener('click', load);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); setTimeout(load, 600); } }, { rootMargin: '200px' });
      io.observe(m);
    }
  });
})();

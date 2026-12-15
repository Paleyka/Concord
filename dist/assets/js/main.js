/* CONCORD — интерактивность сайта (без зависимостей) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const CFG = window.CONCORD || {};
  const root = document.documentElement;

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
    $('[data-quote-product]', modal).value = product || '';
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
  const resetForm = (form) => {
    if (!form || !form.classList.contains('is-sent')) return;
    form.classList.remove('is-sent');
    form.reset();
    $$('.file', form).forEach((f) => { f.classList.remove('has-file'); $('[data-file-name]', f).textContent = 'Загрузить файл'; });
  };
  $$('[data-file]').forEach((input) => {
    input.addEventListener('change', () => {
      const f = input.files[0], wrap = input.closest('.file');
      if (f && f.size > 20 * 1024 * 1024) { alert('Файл больше 20 МБ. Отправьте его, пожалуйста, в WhatsApp или на e-mail.'); input.value = ''; }
      const ok = input.files[0];
      wrap.classList.toggle('has-file', !!ok);
      $('[data-file-name]', wrap).textContent = ok ? ok.name : 'Загрузить файл';
    });
  });

  const labels = { source: 'Источник', product: 'Продукт', name: 'Имя', company: 'Компания', phone: 'Телефон', whatsapp: 'WhatsApp', request: 'Задача', qty: 'Тираж', method: 'Нанесение' };
  const toMessage = (fd) => {
    const lines = ['Заявка с сайта CONCORD'];
    for (const [k, v] of fd.entries()) if (typeof v === 'string' && v.trim() && labels[k]) lines.push(`${labels[k]}: ${v.trim()}`);
    const file = fd.get('logo');
    if (file && file.name) lines.push(`Логотип: ${file.name} (отправлю следующим сообщением)`);
    return lines.join('\n');
  };

  $$('form[data-quote]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let valid = true;
      $$('[required]', form).forEach((f) => {
        const bad = !f.value.trim() || (f.type === 'number' && f.min && +f.value < +f.min) || (f.type === 'tel' && f.value.replace(/\D/g, '').length < 10);
        f.closest('.field').classList.toggle('is-invalid', bad);
        if (bad && valid) { f.focus(); valid = false; }
      });
      if (!valid) return;
      const btn = $('[type=submit]', form);
      btn.disabled = true;
      const fd = new FormData(form);
      let sent = false;
      if (CFG.endpoint) {
        try {
          const res = await fetch(CFG.endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
          sent = res.ok;
        } catch (_) { sent = false; }
      }
      if (!sent) {
        // Резервный канал: заявка уходит менеджеру в WhatsApp
        window.open(`https://wa.me/${CFG.wa}?text=${encodeURIComponent(toMessage(fd))}`, '_blank', 'noopener');
      }
      btn.disabled = false;
      form.classList.add('is-sent');
      $('.form-success', form).hidden = false;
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
      if (open) { calc.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => $('input[name=qty]', calc).focus({ preventScroll: true }), 400); }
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
      setTimeout(() => { main.src = t.dataset.src; main.alt = t.dataset.alt; main.style.opacity = 1; }, 150);
      wrap.classList.remove('is-zoom');
    }));
    wrap.addEventListener('click', () => wrap.classList.toggle('is-zoom'));
    wrap.addEventListener('mousemove', (e) => {
      if (!wrap.classList.contains('is-zoom')) return;
      const r = wrap.getBoundingClientRect();
      main.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    });
  });

  /* ---------- каталог: фильтры и поиск ---------- */
  const catalog = $('[data-catalog]');
  if (catalog) {
    const items = $$('[data-product]', catalog);
    const search = $('[data-catalog-search]', catalog);
    const count = $('[data-catalog-count]', catalog);
    const empty = $('[data-catalog-empty]', catalog);
    const filters = $('[data-filters]', catalog);
    const params = new URLSearchParams(location.search);
    if (params.get('q')) search.value = params.get('q');
    (params.get('cat') || '').split(',').filter(Boolean).forEach((c) => { const cb = $(`input[name=cat][value="${c}"]`, filters); if (cb) cb.checked = true; });

    const apply = () => {
      const q = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const cats = $$('input[name=cat]:checked', filters).map((i) => i.value);
      const ms = $$('input[name=method]:checked', filters).map((i) => i.value);
      const min = +($('input[name=min]:checked', filters)?.value || 0);
      let n = 0;
      items.forEach((el) => {
        const okQ = q.every((w) => el.dataset.search.includes(w));
        const okC = !cats.length || cats.includes(el.dataset.cat);
        const okM = !ms.length || ms.some((m) => el.dataset.methods.split(' ').includes(m));
        const okMin = !min || +el.dataset.min <= min;
        const show = okQ && okC && okM && okMin;
        el.hidden = !show;
        if (show) { n++; el.classList.add('is-in'); }
      });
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
    if (params.toString()) { apply(); if (params.get('q')) document.getElementById('all')?.scrollIntoView(); }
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
    input.addEventListener('input', async () => {
      const q = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (!q.length) { out.innerHTML = ''; return; }
      const data = await load();
      const hits = data.filter((d) => q.every((w) => d.s.includes(w))).slice(0, 6);
      out.innerHTML = hits.length
        ? hits.map((h) => `<a href="${CFG.root}${h.u}"><img src="${CFG.root}${h.i}" alt="" width="52" height="52"><span>${h.n}<small>${h.c}</small></span></a>`).join('')
        : '<p class="search-overlay__hint">Ничего не найдено — нажмите Enter, чтобы искать в каталоге, или <button type="button" class="link-arrow link-arrow--light" data-quote-open>запросите подбор</button>.</p>';
    });
  }

  /* ---------- карта (ленивая загрузка) ---------- */
  $$('[data-map]').forEach((m) => {
    const load = () => {
      if (m.querySelector('iframe')) return;
      const f = document.createElement('iframe');
      f.src = m.dataset.map; f.title = 'Карта: CONCORD, Усть-Каменогорск'; f.loading = 'lazy'; f.allowFullscreen = true;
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

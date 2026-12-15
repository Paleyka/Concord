// Сборка статического сайта CONCORD: node build/build.mjs → dist/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as S from './svg.mjs';
import { site, placeholders, methods, categories, products, cases, advantages, steps } from './data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');

/* ---------- утилиты ---------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const write = (rel, content) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
};
const copyDir = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    e.isDirectory() ? copyDir(a, b) : fs.copyFileSync(a, b);
  }
};
const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
const plural = (n, [one, few, many]) => {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};
const waLink = (text) => `https://wa.me/${site.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

/* ---------- иконки (тонкие линейные) ---------- */
const I = {
  arrow: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  arrowUR: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  wa: '<svg class="i i-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2A9.7 9.7 0 0 0 3.6 16.8L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.3 11.3 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.2Z"/></svg>',
  phone: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/></svg>',
  mail: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/></svg>',
  ig: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/></svg>',
  pin: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  clock: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  search: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  upload: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
  close: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
  filter: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
};

/* ---------- изображения ---------- */
function buildImages() {
  const dir = 'assets/img';
  for (const name of Object.keys(S.items)) {
    write(`${dir}/p/${name}-light.svg`, S.productImage(name, 'light'));
    write(`${dir}/p/${name}-dark.svg`, S.productImage(name, 'dark'));
  }
  write(`${dir}/p/giftset-dark.svg`, S.giftSet(true));
  write(`${dir}/p/giftset-light.svg`, S.giftSet(false));
  for (const [k, f] of Object.entries(S.techniques)) write(`${dir}/t/${k}.svg`, f());
  for (const [k, f] of Object.entries(S.scenes)) write(`${dir}/s/${k}.svg`, f());
  for (const [k, f] of Object.entries(S.covers)) write(`${dir}/c/${k}.svg`, f());
  for (const [k, f] of Object.entries(S.caseImages)) write(`${dir}/case/${k}.svg`, f());
  write(`${dir}/hero.svg`, S.hero());
  write(`${dir}/logo-white.svg`, S.logo('#FFFFFF'));
  write(`${dir}/logo-navy.svg`, S.logo('#0B1F3F', '#1E50D6'));
  write('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0B1F3F"/>${S.mark(32, 32, 20, '#fff', 5.6)}<circle cx="32" cy="32" r="3" fill="#4A78F0"/></svg>`);
}
const pimg = (p, v) => `assets/img/p/${p.img}-${v || p.bg}.svg`;

/* ---------- общий layout ---------- */
const NAV = [
  ['catalog.html', 'Продукция', 'catalog'],
  ['services.html', 'Услуги', 'services'],
  ['production.html', 'Производство', 'production'],
  ['cases.html', 'Кейсы', 'cases'],
  ['about.html', 'О компании', 'about'],
  ['contacts.html', 'Контакты', 'contacts'],
];

function logoInline() {
  return `<svg class="logo-svg" viewBox="0 0 236 44" aria-hidden="true">${S.mark(22, 22, 18, 'currentColor', 4.6)}<circle cx="22" cy="22" r="2.6" fill="#4A78F0"/><text x="52" y="27" fill="currentColor" font-weight="700" font-size="19" letter-spacing="4.6">CONCORD</text><text x="53" y="40" fill="currentColor" opacity=".55" font-weight="600" font-size="7.4" letter-spacing="5.4">GIFTS</text></svg>`;
}

function header(r, active) {
  return `<header class="header" data-header>
  <div class="container header__inner">
    <a class="logo" href="${r}index.html" aria-label="CONCORD — на главную">${logoInline()}</a>
    <nav class="nav" aria-label="Основное меню">
      ${NAV.map(([h, t, k]) => `<a href="${r}${h}"${k === active ? ' aria-current="page"' : ''}>${t}</a>`).join('\n      ')}
    </nav>
    <div class="header__actions">
      <button class="icon-btn" type="button" data-search-open aria-label="Поиск по каталогу">${I.search}</button>
      <a class="icon-btn hide-sm" href="${waLink('Здравствуйте! Хочу обсудить заказ.')}" target="_blank" rel="noopener" aria-label="Написать в WhatsApp">${I.wa}</a>
      <button class="btn btn--primary btn--sm header__cta" type="button" data-quote-open>Рассчитать заказ</button>
      <button class="burger" type="button" data-menu-toggle aria-label="Открыть меню" aria-expanded="false"><span></span><span></span></button>
    </div>
  </div>
</header>
<div class="mobile-menu" data-menu hidden>
  <nav class="mobile-menu__nav" aria-label="Мобильное меню">
    ${NAV.map(([h, t], i) => `<a href="${r}${h}"><span>0${i + 1}</span>${t}</a>`).join('\n    ')}
  </nav>
  <div class="mobile-menu__foot">
    <button class="btn btn--primary btn--block" type="button" data-quote-open>Рассчитать заказ</button>
    <a class="btn btn--ghost btn--block" href="${waLink()}" target="_blank" rel="noopener">${I.wa} WhatsApp</a>
    <a class="mobile-menu__phone" href="tel:${site.phoneHref}">${site.phone}</a>
  </div>
</div>
<div class="search-overlay" data-search hidden>
  <div class="container">
    <form class="search-overlay__form" action="${r}catalog.html" role="search">
      ${I.search}
      <input type="search" name="q" placeholder="Поиск: термокружка, худи, ежедневник…" aria-label="Поиск по каталогу" autocomplete="off" data-search-input>
      <button class="icon-btn" type="button" data-search-close aria-label="Закрыть поиск">${I.close}</button>
    </form>
    <div class="search-overlay__results" data-search-results></div>
    <p class="search-overlay__hint">Популярное: <a href="${r}catalog.html?q=термокружка">термокружка</a> · <a href="${r}catalog.html?q=худи">худи</a> · <a href="${r}catalog.html?q=набор">подарочный набор</a> · <a href="${r}catalog.html?q=power">power bank</a></p>
  </div>
</div>`;
}

function footer(r) {
  return `<footer class="footer">
  <div class="container">
    <div class="footer__top">
      <div class="footer__brand">
        <a class="logo" href="${r}index.html" aria-label="CONCORD">${logoInline()}</a>
        <p>Рекламно-производственная компания. Сувенирная, рекламная и корпоративная продукция для бизнеса. 20 лет опыта.</p>
        <button class="btn btn--primary" type="button" data-quote-open>Рассчитать заказ</button>
      </div>
      <div class="footer__col">
        <h4>Продукция</h4>
        ${categories.map((c) => `<a href="${r}catalog/${c.slug}.html">${c.name}</a>`).join('')}
      </div>
      <div class="footer__col">
        <h4>Компания</h4>
        ${NAV.slice(1).map(([h, t]) => `<a href="${r}${h}">${t}</a>`).join('')}
        <a href="${r}catalog.html">Каталог</a>
      </div>
      <div class="footer__col">
        <h4>Контакты</h4>
        <a href="tel:${site.phoneHref}">${site.phone}</a>
        <a href="${waLink()}" target="_blank" rel="noopener">WhatsApp ${site.whatsappLabel}</a>
        <a href="mailto:${site.email}">${site.email}</a>
        <a href="https://instagram.com/${site.instagram}" target="_blank" rel="noopener">@${site.instagram}</a>
        <span>${site.address}</span>
        <span>${site.hours}</span>
      </div>
    </div>
    <div class="footer__bottom">
      <span>© ${new Date().getFullYear()} CONCORD. Усть-Каменогорск · Работаем по Казахстану</span>
      <span>Цены рассчитываются индивидуально и не являются публичной офертой</span>
    </div>
  </div>
</footer>`;
}

function quoteFields({ product = '', compact = false } = {}) {
  return `
  <div class="form-grid">
    <label class="field"><span>Имя</span><input name="name" required autocomplete="name"></label>
    <label class="field"><span>Компания</span><input name="company" autocomplete="organization"></label>
    <label class="field"><span>Телефон</span><input name="phone" type="tel" required autocomplete="tel" inputmode="tel" placeholder="+7"></label>
    <label class="field"><span>WhatsApp</span><input name="whatsapp" type="tel" inputmode="tel" placeholder="Если отличается от телефона"></label>
    <label class="field field--wide"><span>Что необходимо изготовить?</span><textarea name="request" rows="${compact ? 2 : 3}" placeholder="Например: худи с вышивкой и термокружки с гравировкой">${esc(product)}</textarea></label>
    <label class="field"><span>Примерный тираж</span><input name="qty" inputmode="numeric" placeholder="Например, 500 шт."></label>
    ${fileField()}
  </div>`;
}
function fileField() {
  return `<label class="field file">
      <span>Логотип или макет</span>
      <input type="file" name="logo" accept=".svg,.pdf,.ai,.eps,.cdr,.png,.jpg,.jpeg" data-file>
      <span class="file__ui">${I.upload}<em data-file-name>Загрузить файл</em></span>
    </label>`;
}
const formFoot = (label) => `
  <div class="form-foot">
    <button class="btn btn--primary btn--lg" type="submit">${label} ${I.arrow}</button>
    <p class="form-note">Нажимая кнопку, вы соглашаетесь на обработку контактных данных. Ответим в течение рабочего дня.</p>
  </div>
  <div class="form-success" hidden>
    <div class="form-success__icon">${I.check}</div>
    <h3>Заявка принята</h3>
    <p>Менеджер свяжется с вами в рабочее время и предложит варианты реализации.</p>
  </div>`;

function quoteModal() {
  return `<dialog class="modal" data-quote-modal aria-labelledby="quote-title">
  <div class="modal__box">
    <button class="icon-btn modal__close" type="button" data-quote-close aria-label="Закрыть">${I.close}</button>
    <p class="eyebrow">Индивидуальный расчет</p>
    <h2 id="quote-title" class="h3">Рассчитать заказ</h2>
    <p class="muted">Опишите задачу — подготовим подборку продукции и расчет стоимости тиража.</p>
    <form class="quote-form" data-quote novalidate>
      <input type="hidden" name="source" value="Модальное окно «Рассчитать заказ»">
      <input type="hidden" name="product" value="" data-quote-product>
      ${quoteFields({ compact: true })}
      ${formFoot('Получить предложение')}
    </form>
  </div>
</dialog>`;
}

function layout({ r = '', title, desc, active = '', body, bodyClass = '', canonical = '' }) {
  const fullTitle = title ? `${title} — CONCORD` : 'CONCORD — сувенирная и корпоративная продукция для бизнеса, Усть-Каменогорск';
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="claude:search" content="Многостраничный корпоративный сайт рекламно-производственной компании CONCORD: брендированная, сувенирная и корпоративная продукция для бизнеса. Темно-синий премиальный дизайн с крупными иллюстрациями продукции, каталог с фильтрами и поиском, карточки товаров с формой расчета тиража, услуги нанесения, кейсы и контакты. B2B-сайт производственной компании, лендинг и каталог мерча.">
<meta name="description" content="${esc(desc || 'CONCORD — рекламно-производственная компания из Усть-Каменогорска. 20 лет опыта. Брендированная, сувенирная и корпоративная продукция для бизнеса под ключ.')}">
<meta name="theme-color" content="#07152B">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc || 'Брендируем идеи. Создаем то, что запоминают.')}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ru_KZ">
${canonical ? `<link rel="canonical" href="${site.url}/${canonical}">` : ''}
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${r}assets/fonts/manrope-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/css/style.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Перейти к содержимому</a>
${header(r, active)}
<main id="main">
${body}
</main>
${footer(r)}
${quoteModal()}
<a class="wa-float" href="${waLink('Здравствуйте! Хочу рассчитать заказ.')}" target="_blank" rel="noopener" aria-label="Написать в WhatsApp">${I.wa}<span>WhatsApp</span></a>
<script>window.CONCORD=${JSON.stringify({ wa: site.whatsapp, endpoint: site.formEndpoint, root: r })}</script>
<script src="${r}assets/js/main.js" defer></script>
</body>
</html>`;
}

/* ---------- переиспользуемые блоки ---------- */
const breadcrumb = (r, trail) => `<nav class="breadcrumb" aria-label="Хлебные крошки">
  <a href="${r}index.html">Главная</a>${trail.map(([h, t]) => h ? `<span>/</span><a href="${r}${h}">${esc(t)}</a>` : `<span>/</span><span aria-current="page">${esc(t)}</span>`).join('')}
</nav>`;

const pageHero = (r, { trail, eyebrow, title, lead, aside = '' }) => `<section class="page-hero">
  <div class="container">
    ${breadcrumb(r, trail)}
    <div class="page-hero__grid">
      <div>
        ${eyebrow ? `<p class="eyebrow eyebrow--light">${eyebrow}</p>` : ''}
        <h1 class="h1 reveal">${title}</h1>
        ${lead ? `<p class="page-hero__lead reveal">${lead}</p>` : ''}
      </div>
      ${aside}
    </div>
  </div>
</section>`;

const sectionHead = ({ eyebrow, title, text = '', link = '', light = false }) => `<div class="section-head${light ? ' section-head--light' : ''}">
  <div>
    ${eyebrow ? `<p class="eyebrow${light ? ' eyebrow--light' : ''}">${eyebrow}</p>` : ''}
    <h2 class="h2 reveal">${title}</h2>
  </div>
  ${text || link ? `<div class="section-head__side reveal">${text ? `<p>${text}</p>` : ''}${link}</div>` : ''}
</div>`;

function productCard(r, p) {
  const c = catBySlug[p.cat];
  const search = [p.name, c.name, p.desc, ...p.materials, ...p.methods.map((m) => methods[m].name), ...(p.tags || [])].join(' ').toLowerCase();
  return `<article class="pcard reveal" data-product data-cat="${p.cat}" data-methods="${p.methods.join(' ')}" data-min="${p.min}" data-search="${esc(search)}">
  <a class="pcard__media" href="${r}product/${p.slug}.html">
    <img src="${r}${pimg(p)}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="800" height="800">
    ${p.tags?.length ? `<span class="pcard__tag">${p.tags[0]}</span>` : ''}
  </a>
  <div class="pcard__body">
    <p class="pcard__cat">${c.name}</p>
    <h3 class="pcard__title"><a href="${r}product/${p.slug}.html">${esc(p.name)}</a></h3>
    <dl class="pcard__meta">
      <div><dt>Тираж</dt><dd>от ${p.min} шт.</dd></div>
      <div><dt>Срок</dt><dd>${p.lead.replace(' рабочих дней', ' р.д.')}</dd></div>
    </dl>
    <p class="pcard__methods">${p.methods.map((m) => methods[m].name).join(' · ')}</p>
  </div>
  <a class="pcard__cta" href="${r}product/${p.slug}.html" aria-label="Рассчитать: ${esc(p.name)}">Рассчитать тираж ${I.arrow}</a>
</article>`;
}

function categoryTiles(r, list = categories) {
  // Редакционная сетка: крупные блоки разного размера
  const layoutCls = ['t-7', 't-5', 't-5', 't-7', 't-4', 't-4', 't-4', 't-12'];
  return `<div class="cat-grid">${list.map((c, i) => {
    const count = products.filter((p) => p.cat === c.slug).length;
    return `<a class="cat-tile ${layoutCls[i] || 't-4'}${c.slug === 'custom' ? ' cat-tile--wide' : ''} reveal" href="${r}catalog/${c.slug}.html">
    <div class="cat-tile__media"><img src="${r}assets/img/c/${c.slug}.svg" alt="" loading="lazy" decoding="async" width="1200" height="900"></div>
    <div class="cat-tile__body">
      <span class="cat-tile__num">${String(i + 1).padStart(2, '0')}${count ? ` · ${count} ${plural(count, ['позиция', 'позиции', 'позиций'])} в каталоге` : ' · под ваш проект'}</span>
      <h3>${c.name}</h3>
      <p>${c.lead}</p>
      <span class="cat-tile__arrow">${I.arrowUR}</span>
    </div>
  </a>`;
  }).join('')}</div>`;
}

function techShowcase(r) {
  const keys = Object.keys(methods);
  return `<div class="tech" data-tabs>
  <ol class="tech__list" role="tablist" aria-label="Технологии нанесения">
    ${keys.map((k, i) => `<li><button role="tab" type="button" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${i === 0}" data-tab="${k}">
      <span class="tech__num">${String(i + 1).padStart(2, '0')}</span>
      <span class="tech__name">${methods[k].name}</span>
      <span class="tech__short">${methods[k].short}</span>
    </button></li>`).join('')}
  </ol>
  <div class="tech__stage">
    ${keys.map((k, i) => `<figure class="tech__panel" role="tabpanel" id="panel-${k}" aria-labelledby="tab-${k}" data-panel="${k}"${i ? ' hidden' : ''}>
      <img src="${r}assets/img/t/${methods[k].img}.svg" alt="${methods[k].name}: пример нанесения" loading="lazy" decoding="async" width="1000" height="750">
      <figcaption><strong>${methods[k].name}</strong><span>${methods[k].fits}</span></figcaption>
    </figure>`).join('')}
  </div>
</div>`;
}

const processBlock = (light = false) => `<ol class="process${light ? ' process--light' : ''}">
  ${steps.map(([t, d], i) => `<li class="process__step reveal" style="--d:${i * 80}ms">
    <span class="process__num">${String(i + 1).padStart(2, '0')}</span>
    <h3>${t}</h3>
    <p>${d}</p>
  </li>`).join('')}
</ol>`;

function caseCard(r, c, i, big = true) {
  return `<article class="case${i % 2 ? ' case--flip' : ''} reveal" id="${c.slug}">
  <div class="case__media">
    <img src="${r}assets/img/case/${c.img}.svg" alt="${esc(c.title)}" loading="lazy" decoding="async" width="1200" height="900">
    ${c.demo && site.demoBadges ? '<span class="case__demo" title="Демонстрационный пример: замените реальным проектом">Пример оформления кейса</span>' : ''}
  </div>
  <div class="case__body">
    <p class="case__client">${esc(c.client)} · ${esc(c.industry)}</p>
    <h3 class="h3">${esc(c.title)}</h3>
    <p class="case__task"><span>Задача</span>${esc(c.task)}</p>
    <div class="case__produced"><span>Произведено</span><ul>${c.produced.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <dl class="case__meta">
      <div><dt>Тираж</dt><dd>${esc(c.qty)}</dd></div>
      <div><dt>Срок</dt><dd>${esc(c.term)}</dd></div>
      <div class="case__meta-wide"><dt>Технологии</dt><dd>${c.methods.map((m) => methods[m].name).join(', ')}</dd></div>
    </dl>
    ${big ? '' : ''}
  </div>
</article>`;
}

const clientsGrid = () => `<div class="clients">
  ${Array.from({ length: 12 }, (_, i) => `<div class="clients__cell reveal" style="--d:${(i % 6) * 50}ms"><span>Логотип клиента</span></div>`).join('')}
</div>
<p class="clients__note">Логотипы заказчиков публикуются после их согласования.</p>`;

const advantagesBlock = () => `<div class="adv">
  ${advantages.map(([t, d], i) => `<div class="adv__item reveal" style="--d:${(i % 3) * 80}ms">
    <span class="adv__num">${String(i + 1).padStart(2, '0')}</span>
    <h3>${t}</h3>
    <p>${d}</p>
  </div>`).join('')}
</div>`;

function ctaSection(r, { title = 'Есть задача? Давайте обсудим.', text = 'Расскажите, какая продукция вам нужна, примерный тираж и сроки. Мы предложим несколько вариантов реализации.', id = 'request' } = {}) {
  return `<section class="cta" id="${id}">
  <div class="container cta__grid">
    <div class="cta__intro">
      <p class="eyebrow eyebrow--light">Индивидуальный расчет</p>
      <h2 class="h1 reveal">${title}</h2>
      <p class="cta__lead reveal">${text}</p>
      <a class="cta__wa" href="${waLink('Здравствуйте! Хочу обсудить заказ.')}" target="_blank" rel="noopener">${I.wa}<span><small>Или напишите нам</small>в WhatsApp</span>${I.arrow}</a>
      <ul class="cta__points">
        <li>${I.check} Ответ в течение рабочего дня</li>
        <li>${I.check} Несколько вариантов под бюджет</li>
        <li>${I.check} Визуализация до запуска тиража</li>
      </ul>
    </div>
    <form class="quote-form quote-form--dark reveal" data-quote novalidate>
      <input type="hidden" name="source" value="Форма «Есть задача?»">
      ${quoteFields()}
      ${formFoot('Получить предложение')}
    </form>
  </div>
</section>`;
}

const contactsList = () => `<ul class="contacts-list">
  <li>${I.phone}<div><span>Телефон</span><a href="tel:${site.phoneHref}">${site.phone}</a></div></li>
  <li>${I.wa}<div><span>WhatsApp</span><a href="${waLink()}" target="_blank" rel="noopener">${site.whatsappLabel}</a></div></li>
  <li>${I.ig}<div><span>Instagram</span><a href="https://instagram.com/${site.instagram}" target="_blank" rel="noopener">@${site.instagram}</a></div></li>
  <li>${I.mail}<div><span>E-mail</span><a href="mailto:${site.email}">${site.email}</a></div></li>
  <li>${I.pin}<div><span>Адрес</span><p>${site.address}</p></div></li>
  <li>${I.clock}<div><span>Режим работы</span><p>${site.hours}</p></div></li>
</ul>`;

const mapFrame = () => `<div class="map" data-map="${esc(site.mapEmbed)}">
  <button class="map__load" type="button" data-map-load>${I.pin}<span>Показать на карте</span><small>${site.address}</small></button>
</div>`;

/* ================================================================
   СТРАНИЦЫ
================================================================ */
function home() {
  const r = '';
  const body = `
<section class="hero">
  <div class="hero__grid-lines" aria-hidden="true"></div>
  <div class="container hero__inner">
    <div class="hero__text">
      <p class="eyebrow eyebrow--light hero__eyebrow"><span class="dot"></span>Рекламно-производственная компания · с 2006 года</p>
      <h1 class="hero__title">Брендируем идеи.<br><span>Создаем то, что запоминают.</span></h1>
      <p class="hero__lead">Сувенирная, рекламная и корпоративная продукция для бизнеса. 20 лет опыта. От идеи до готового тиража.</p>
      <div class="hero__actions">
        <button class="btn btn--primary btn--lg" type="button" data-quote-open>Рассчитать заказ ${I.arrow}</button>
        <a class="btn btn--ghost btn--lg" href="catalog.html">Смотреть продукцию</a>
      </div>
      <p class="hero__geo">${I.pin} Усть-Каменогорск · Работаем по Казахстану</p>
    </div>
    <div class="hero__visual">
      <img src="assets/img/hero.svg" alt="Брендированная коллекция CONCORD: ежедневник, ручка, термокружка, пакет, коробка, футболка, power bank, бутылка и подарочная коробка" width="960" height="820" fetchpriority="high" decoding="async">
    </div>
  </div>
</section>

<section class="stats" aria-label="CONCORD в цифрах">
  <div class="container stats__grid">
    <div class="stat reveal"><strong data-count="20">20</strong><span>лет<br>на рынке</span></div>
    <div class="stat reveal" style="--d:80ms"><strong><span data-count="1000">1000</span>+</strong><span>реализованных<br>проектов</span></div>
    <div class="stat reveal" style="--d:160ms"><strong>B2B</strong><span>работаем с корпоративными<br>клиентами</span></div>
    <div class="stat reveal" style="--d:240ms"><strong>Под ключ</strong><span>от концепции<br>до производства</span></div>
  </div>
</section>

<section class="section about-home">
  <div class="container about-home__grid">
    <div class="about-home__text">
      <p class="eyebrow">Кто мы</p>
      <h2 class="h2 reveal">20 лет превращаем бренды в материальные вещи</h2>
      <p class="lead reveal">CONCORD — рекламно-производственная компания из Усть-Каменогорска. Мы создаем брендированную продукцию для компаний, мероприятий, сотрудников, клиентов и партнеров.</p>
      <p class="reveal">От нескольких десятков премиальных подарочных наборов до крупных корпоративных тиражей — берем на себя подбор продукции, дизайн, нанесение логотипа, производство, упаковку и подготовку заказа к выдаче.</p>
      <ul class="checklist reveal">
        <li>${I.check}<span><strong>Знаем, как сделать большой тираж вовремя.</strong> Планируем производство под дату вашего события.</span></li>
        <li>${I.check}<span><strong>Собственные производственные участки.</strong> Печать, вышивка, гравировка и упаковка под одним контролем.</span></li>
        <li>${I.check}<span><strong>Ответственность за результат.</strong> Один менеджер ведет проект от заявки до выдачи.</span></li>
      </ul>
      <a class="link-arrow" href="about.html">О компании ${I.arrow}</a>
    </div>
    <div class="mosaic">
      <figure class="mosaic__a reveal"><img src="assets/img/s/production.svg" alt="Производство тиража" loading="lazy" width="1000" height="750"><figcaption>Производство</figcaption></figure>
      <figure class="mosaic__b reveal"><img src="assets/img/s/printing.svg" alt="Печать" loading="lazy" width="1000" height="750"><figcaption>Печать</figcaption></figure>
      <figure class="mosaic__c reveal"><img src="assets/img/s/embroidery.svg" alt="Вышивка" loading="lazy" width="1000" height="750"><figcaption>Вышивка</figcaption></figure>
      <figure class="mosaic__d reveal"><img src="assets/img/s/logo.svg" alt="Нанесение логотипов" loading="lazy" width="1000" height="750"><figcaption>Нанесение логотипов</figcaption></figure>
      <figure class="mosaic__e reveal"><img src="assets/img/s/packing.svg" alt="Упаковка готовых заказов" loading="lazy" width="1000" height="750"><figcaption>Упаковка заказов</figcaption></figure>
    </div>
  </div>
</section>

<section class="section section--gray" id="products">
  <div class="container">
    ${sectionHead({ eyebrow: 'Продукция', title: 'Направления, с которыми мы работаем', text: 'Продукция, которой хочется пользоваться. Подбираем изделия под задачу, аудиторию и бюджет.', link: `<a class="btn btn--dark" href="catalog.html">Смотреть весь каталог ${I.arrow}</a>` })}
    ${categoryTiles(r)}
  </div>
</section>

<section class="section section--dark" id="technologies">
  <div class="container">
    ${sectionHead({ eyebrow: 'Производство и технологии', title: 'Ваш бренд — на любой поверхности', text: 'Подбираем технологию нанесения под материал, тираж, бюджет и условия эксплуатации продукции.', link: `<a class="link-arrow link-arrow--light" href="services.html">Все услуги нанесения ${I.arrow}</a>`, light: true })}
    ${techShowcase(r)}
  </div>
</section>

<section class="section" id="process">
  <div class="container">
    ${sectionHead({ eyebrow: 'Как проходит работа', title: 'Один подрядчик на весь проект', text: 'Вам не нужно искать отдельно поставщика, дизайнера, типографию и упаковку. Весь цикл — в одних руках.' })}
    ${processBlock()}
  </div>
</section>

<section class="section section--gray" id="cases">
  <div class="container">
    ${sectionHead({ eyebrow: 'Кейсы', title: 'Проекты, которыми мы гордимся', link: `<a class="btn btn--dark" href="cases.html">Все кейсы ${I.arrow}</a>` })}
    <div class="cases">${cases.slice(0, 2).map((c, i) => caseCard(r, c, i)).join('')}</div>
  </div>
</section>

<section class="section" id="clients">
  <div class="container">
    ${sectionHead({ eyebrow: 'Клиенты', title: 'Нам доверяют компании', text: 'За 20 лет CONCORD реализовал сотни корпоративных проектов для бизнеса разных отраслей.' })}
    ${clientsGrid()}
  </div>
</section>

<section class="section section--gray">
  <div class="container">
    ${sectionHead({ eyebrow: 'Почему CONCORD', title: 'От одной идеи до тысяч готовых изделий' })}
    ${advantagesBlock()}
  </div>
</section>

<section class="giftsets">
  <div class="container giftsets__grid">
    <div class="giftsets__visual reveal"><img src="assets/img/p/giftset-dark.svg" alt="Премиальный подарочный набор CONCORD" loading="lazy" width="1000" height="750"></div>
    <div class="giftsets__text">
      <p class="eyebrow eyebrow--light">Подарочные наборы</p>
      <h2 class="h2 reveal">Корпоративный подарок, который хочется оставить себе</h2>
      <p class="reveal">Собираем наборы под задачу: для руководителей, партнеров, новых сотрудников и юбилеев компании. Все предметы — в единой стилистике, с фирменной коробкой и ложементом.</p>
      <ul class="giftsets__list reveal">
        <li>Ежедневник</li><li>Металлическая ручка</li><li>Термокружка</li><li>Power bank</li><li>Сладости</li><li>Брендированная коробка</li>
      </ul>
      <button class="btn btn--primary btn--lg" type="button" data-quote-open data-quote-product="Подарочный набор">Собрать подарочный набор ${I.arrow}</button>
    </div>
  </div>
</section>

<section class="section custom">
  <div class="container custom__grid">
    <div class="custom__text">
      <p class="eyebrow">Индивидуальное производство</p>
      <h2 class="h2 reveal">Не нашли готового решения? Создадим свое.</h2>
      <p class="lead reveal">CONCORD работает не только с готовыми каталогами. Мы можем разработать индивидуальную продукцию под фирменный стиль компании, мероприятие или маркетинговую кампанию.</p>
      <p class="reveal">От идеи и дизайна до упаковки готового тиража.</p>
      <a class="link-arrow" href="catalog/custom.html">Индивидуальные проекты ${I.arrow}</a>
    </div>
    <div class="custom__media">
      <figure class="reveal"><img src="assets/img/c/custom.svg" alt="Разработка нестандартного изделия" loading="lazy" width="1200" height="900"><figcaption>Разработка конструкции</figcaption></figure>
      <figure class="reveal"><img src="assets/img/p/award-dark.svg" alt="Награда по индивидуальному дизайну" loading="lazy" width="800" height="800"><figcaption>Награды</figcaption></figure>
      <figure class="reveal"><img src="assets/img/t/fullcolor.svg" alt="Фирменная упаковка" loading="lazy" width="1000" height="750"><figcaption>Фирменная упаковка</figcaption></figure>
    </div>
  </div>
</section>

${ctaSection(r)}

<section class="section contacts-home" id="contacts">
  <div class="container contacts-home__grid">
    <div>
      <p class="eyebrow">Контакты</p>
      <h2 class="h2">CONCORD</h2>
      <p class="lead">Усть-Каменогорск, Казахстан</p>
      ${contactsList()}
    </div>
    ${mapFrame()}
  </div>
</section>`;
  write('index.html', layout({ r, body, canonical: '', bodyClass: 'page-home' }));
}

function catalogPage() {
  const r = '';
  const body = `
${pageHero(r, { trail: [[null, 'Каталог']], eyebrow: `${products.length} позиций · 8 направлений`, title: 'Каталог продукции',
    lead: 'Цены рассчитываются под тираж, технологию нанесения и сроки. Выберите продукцию — подготовим предложение с визуализацией.' })}
<section class="section section--tight">
  <div class="container">
    <div class="cat-strip">
      ${categories.map((c) => `<a class="cat-strip__item" href="catalog/${c.slug}.html"><img src="assets/img/c/${c.slug}.svg" alt="" loading="lazy" width="1200" height="900"><span>${c.name}</span></a>`).join('')}
    </div>
  </div>
</section>
<section class="section section--gray section--tight" id="all">
  <div class="container catalog" data-catalog>
    <aside class="filters" data-filters>
      <div class="filters__head"><h2 class="h4">Фильтры</h2><button class="icon-btn filters__close" type="button" data-filters-close aria-label="Закрыть фильтры">${I.close}</button></div>
      <fieldset><legend>Категория</legend>
        ${categories.filter((c) => products.some((p) => p.cat === c.slug)).map((c) => `<label class="check"><input type="checkbox" name="cat" value="${c.slug}"><span>${c.name}</span><em>${products.filter((p) => p.cat === c.slug).length}</em></label>`).join('')}
      </fieldset>
      <fieldset><legend>Способ нанесения</legend>
        ${Object.entries(methods).map(([k, m]) => `<label class="check"><input type="checkbox" name="method" value="${k}"><span>${m.name}</span></label>`).join('')}
      </fieldset>
      <fieldset><legend>Минимальный тираж</legend>
        <label class="radio"><input type="radio" name="min" value="0" checked><span>Любой</span></label>
        <label class="radio"><input type="radio" name="min" value="20"><span>до 20 шт.</span></label>
        <label class="radio"><input type="radio" name="min" value="50"><span>до 50 шт.</span></label>
        <label class="radio"><input type="radio" name="min" value="100"><span>до 100 шт.</span></label>
      </fieldset>
      <button class="btn btn--ghost-dark btn--block" type="button" data-filters-reset>Сбросить фильтры</button>
    </aside>
    <div class="catalog__main">
      <div class="catalog__bar">
        <label class="catalog__search">${I.search}<input type="search" placeholder="Поиск по каталогу" aria-label="Поиск по каталогу" data-catalog-search></label>
        <button class="btn btn--ghost-dark catalog__filter-btn" type="button" data-filters-open>${I.filter} Фильтры</button>
        <p class="catalog__count" aria-live="polite"><span data-catalog-count>${products.length}</span> позиций</p>
      </div>
      <div class="pgrid" data-catalog-grid>
        ${products.map((p) => productCard(r, p)).join('')}
      </div>
      <div class="catalog__empty" data-catalog-empty hidden>
        <h3 class="h4">Ничего не найдено</h3>
        <p>Мы работаем с тысячами позиций от поставщиков и можем изготовить изделие индивидуально. Опишите задачу — подберем решение.</p>
        <button class="btn btn--primary" type="button" data-quote-open>Запросить подбор</button>
      </div>
    </div>
  </div>
</section>
${ctaSection(r, { title: 'Не нашли нужную позицию?', text: 'В каталоге — основные позиции. Под ваш запрос подберем продукцию из тысяч вариантов поставщиков или изготовим индивидуально.' })}`;
  write('catalog.html', layout({ r, title: 'Каталог продукции', active: 'catalog', body, canonical: 'catalog.html', desc: 'Каталог сувенирной и корпоративной продукции CONCORD: подарки, одежда, посуда, канцелярия, техника, упаковка. Расчет тиража под ваш бренд.' }));
}

function categoryPage(c) {
  const r = '../';
  const list = products.filter((p) => p.cat === c.slug);
  const usedMethods = [...new Set(list.flatMap((p) => p.methods))];
  const isCustom = c.slug === 'custom';
  const body = `
${pageHero(r, { trail: [['catalog.html', 'Каталог'], [null, c.name]], eyebrow: 'Каталог', title: c.name, lead: c.intro,
    aside: `<div class="page-hero__media"><img src="${r}assets/img/c/${c.slug}.svg" alt="${esc(c.name)}" width="1200" height="900" fetchpriority="high"></div>` })}
${isCustom ? `
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Как мы работаем', title: 'От эскиза до готового тиража', text: 'Нестандартные изделия, фирменные награды, упаковка особой конструкции, продукция в цветах бренда по Pantone.' })}
    <div class="steps-cards">
      ${[['Бриф', 'Фиксируем задачу, аудиторию, бюджет, тираж и дату.'], ['Концепция', 'Предлагаем идеи, материалы и технологии изготовления.'], ['Дизайн и 3D', 'Готовим макеты и визуализации изделия и упаковки.'], ['Образец', 'Изготавливаем пробный экземпляр для утверждения.'], ['Тираж', 'Производим, контролируем качество и упаковываем.']].map(([t, d], i) => `<div class="steps-cards__item reveal"><span>${String(i + 1).padStart(2, '0')}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
  </div>
</section>
<section class="section section--gray">
  <div class="container">
    ${sectionHead({ eyebrow: 'Что можно сделать', title: 'Примеры индивидуальных решений' })}
    <div class="feature-list">
      ${[['Награды и статуэтки', 'Стекло, металл, дерево, акрил. Форма по эскизу заказчика.', 'p/award-dark'], ['Фирменная упаковка', 'Коробки особой конструкции, ложементы, фирменные ленты и вкладыши.', 'p/box-dark'], ['Мерч в цветах бренда', 'Текстиль и аксессуары с подбором цвета по брендбуку.', 'p/hoodie-light'], ['Сувениры для мероприятий', 'Тематические изделия для форумов, юбилеев и спортивных событий.', 'p/badge-dark']].map(([t, d, img]) => `<article class="feature reveal"><img src="${r}assets/img/${img}.svg" alt="" loading="lazy" width="800" height="800"><div><h3>${t}</h3><p>${d}</p></div></article>`).join('')}
    </div>
  </div>
</section>` : `
<section class="section section--gray">
  <div class="container">
    <div class="catalog__bar catalog__bar--simple">
      <p class="catalog__count">${list.length} ${plural(list.length, ['позиция', 'позиции', 'позиций'])} · доступны дополнительные модели под запрос</p>
      <a class="link-arrow" href="${r}catalog.html">Весь каталог ${I.arrow}</a>
    </div>
    <div class="pgrid">${list.map((p) => productCard(r, p)).join('')}</div>
  </div>
</section>
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Нанесение', title: 'Технологии для этой категории', link: `<a class="link-arrow" href="${r}services.html">Подробнее об услугах ${I.arrow}</a>` })}
    <div class="method-chips">
      ${usedMethods.map((m) => `<a class="method-chip reveal" href="${r}services.html#${m}"><img src="${r}assets/img/t/${methods[m].img}.svg" alt="" loading="lazy" width="1000" height="750"><span><strong>${methods[m].name}</strong>${methods[m].short}</span></a>`).join('')}
    </div>
  </div>
</section>`}
${ctaSection(r, { title: isCustom ? 'Расскажите об идее' : 'Рассчитаем ваш тираж', text: isCustom ? 'Опишите задачу в свободной форме и приложите референсы — предложим концепцию и варианты исполнения.' : 'Укажите продукцию, количество и сроки. Подготовим несколько вариантов с визуализацией нанесения.' })}`;
  write(`catalog/${c.slug}.html`, layout({ r, title: c.name, active: 'catalog', body, canonical: `catalog/${c.slug}.html`, desc: `${c.name}: ${c.lead} Производство и нанесение логотипа — CONCORD, Усть-Каменогорск.` }));
}

function productPage(p) {
  const r = '../';
  const c = catBySlug[p.cat];
  const alt = p.bg === 'dark' ? 'light' : 'dark';
  const gallery = [
    [`${r}${pimg(p)}`, p.name],
    [`${r}${pimg(p, alt)}`, `${p.name} — второй ракурс`],
    ...p.methods.slice(0, 2).map((m) => [`${r}assets/img/t/${methods[m].img}.svg`, `Пример нанесения: ${methods[m].name}`]),
  ];
  const related = products.filter((x) => x.cat === p.cat && x.slug !== p.slug).concat(products.filter((x) => x.cat !== p.cat)).slice(0, 4);
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.desc, category: c.name, brand: { '@type': 'Brand', name: 'CONCORD' } };
  const body = `
<section class="product">
  <div class="container">
    ${breadcrumb(r, [['catalog.html', 'Каталог'], [`catalog/${c.slug}.html`, c.name], [null, p.name]])}
    <div class="product__grid">
      <div class="gallery" data-gallery>
        <div class="gallery__main"><img src="${gallery[0][0]}" alt="${esc(gallery[0][1])}" width="800" height="800" data-gallery-main fetchpriority="high"></div>
        <div class="gallery__thumbs">
          ${gallery.map(([src, a], i) => `<button type="button" class="gallery__thumb"${i === 0 ? ' aria-current="true"' : ''} data-src="${src}" data-alt="${esc(a)}" aria-label="${esc(a)}"><img src="${src}" alt="" loading="lazy" width="160" height="160"></button>`).join('')}
        </div>
      </div>
      <div class="product__info">
        <p class="eyebrow">${c.name}</p>
        <h1 class="h2">${esc(p.name)}</h1>
        <p class="product__desc">${esc(p.desc)}</p>
        <dl class="specs">
          <div><dt>Минимальный тираж</dt><dd>от ${p.min} шт.</dd></div>
          <div><dt>Срок производства</dt><dd>${p.lead}</dd></div>
          <div class="specs__wide"><dt>Материалы</dt><dd>${p.materials.join(', ')}</dd></div>
        </dl>
        <div class="product__block">
          <h2 class="label">Доступные цвета</h2>
          <ul class="swatches">${p.colors.map((x) => `<li><span style="--c:${x.hex}"></span>${x.name}</li>`).join('')}</ul>
          <p class="hint">Возможен подбор цвета изделия и нанесения по Pantone — уточняйте под тираж.</p>
        </div>
        <div class="product__block">
          <h2 class="label">Способы нанесения</h2>
          <ul class="tags">${p.methods.map((m) => `<li><a href="${r}services.html#${m}">${methods[m].name}</a></li>`).join('')}</ul>
        </div>
        <div class="product__actions">
          <button class="btn btn--primary btn--lg" type="button" data-calc-toggle aria-expanded="false" aria-controls="calc">Рассчитать тираж ${I.arrow}</button>
          <a class="btn btn--ghost-dark btn--lg" href="${waLink(`Здравствуйте! Интересует «${p.name}». Хочу рассчитать тираж.`)}" target="_blank" rel="noopener">${I.wa} WhatsApp</a>
        </div>
        <p class="hint">Стоимость зависит от тиража, технологии и количества цветов нанесения. Расчет — в течение рабочего дня.</p>
        <form class="calc quote-form" id="calc" data-quote data-calc hidden novalidate>
          <input type="hidden" name="source" value="Карточка товара">
          <input type="hidden" name="product" value="${esc(p.name)}">
          <h2 class="h4">Расчет тиража: ${esc(p.name)}</h2>
          <div class="form-grid">
            <label class="field"><span>Количество</span><input name="qty" type="number" min="${p.min}" step="1" required inputmode="numeric" placeholder="от ${p.min} шт."></label>
            <label class="field"><span>Способ нанесения</span><select name="method">${p.methods.map((m) => `<option>${methods[m].name}</option>`).join('')}<option>Нужна консультация</option></select></label>
            <label class="field field--wide"><span>Комментарий</span><textarea name="request" rows="3" placeholder="Цвет изделия, место нанесения, сроки, упаковка"></textarea></label>
            ${fileField()}
            <label class="field"><span>Имя</span><input name="name" required autocomplete="name"></label>
            <label class="field"><span>Телефон / WhatsApp</span><input name="phone" type="tel" required autocomplete="tel" inputmode="tel" placeholder="+7"></label>
            <label class="field"><span>Компания</span><input name="company" autocomplete="organization"></label>
          </div>
          ${formFoot('Отправить на расчет')}
        </form>
      </div>
    </div>
  </div>
</section>
<section class="section section--gray">
  <div class="container">
    ${sectionHead({ eyebrow: 'Нанесение', title: 'Как будет выглядеть ваш логотип' })}
    <div class="method-chips">
      ${p.methods.map((m) => `<a class="method-chip reveal" href="${r}services.html#${m}"><img src="${r}assets/img/t/${methods[m].img}.svg" alt="" loading="lazy" width="1000" height="750"><span><strong>${methods[m].name}</strong>${methods[m].short}</span></a>`).join('')}
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Еще в каталоге', title: 'Похожая продукция', link: `<a class="link-arrow" href="${r}catalog/${c.slug}.html">${c.name} ${I.arrow}</a>` })}
    <div class="pgrid pgrid--4">${related.map((x) => productCard(r, x)).join('')}</div>
  </div>
</section>
<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
  write(`product/${p.slug}.html`, layout({ r, title: p.name, active: 'catalog', body, bodyClass: 'page-product', canonical: `product/${p.slug}.html`, desc: `${p.name} с логотипом. Минимальный тираж от ${p.min} шт., срок ${p.lead}. ${p.methods.map((m) => methods[m].name).join(', ')}.` }));
}

function servicesPage() {
  const r = '';
  const body = `
${pageHero(r, { trail: [[null, 'Услуги']], eyebrow: 'Услуги', title: 'Нанесение логотипа и полный цикл работ', lead: 'Подбираем технологию нанесения под материал, тираж, бюджет и условия эксплуатации продукции. Девять технологий — под одной крышей.' })}
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Полный цикл', title: 'Берем на себя весь проект', text: 'Можно заказать отдельную услугу или доверить нам проект целиком.' })}
    <div class="services-grid">
      ${[['Подбор продукции', 'Предложим изделия под задачу, аудиторию, сроки и бюджет. Тысячи вариантов от проверенных поставщиков.'], ['Дизайн и визуализация', 'Адаптируем логотип, подготовим макет нанесения и визуализацию продукции до запуска тиража.'], ['Нанесение логотипа', 'Девять технологий нанесения — от вышивки и гравировки до полноцветной UV-печати.'], ['Индивидуальное производство', 'Разработаем и изготовим нестандартное изделие или упаковку по вашему дизайну.'], ['Упаковка и комплектация', 'Соберем наборы, вложим открытки, упакуем в фирменные коробки и пакеты.'], ['Подготовка к выдаче', 'Промаркируем, распределим по получателям и подготовим заказ к передаче.']].map(([t, d], i) => `<div class="service reveal" style="--d:${(i % 3) * 80}ms"><span>${String(i + 1).padStart(2, '0')}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
  </div>
</section>
<section class="section section--gray">
  <div class="container">
    ${sectionHead({ eyebrow: 'Технологии нанесения', title: 'Ваш бренд — на любой поверхности' })}
    <div class="methods">
      ${Object.entries(methods).map(([k, m], i) => `<article class="method reveal${i % 2 ? ' method--flip' : ''}" id="${k}">
        <div class="method__media"><img src="assets/img/t/${m.img}.svg" alt="${m.name}: пример результата" loading="lazy" width="1000" height="750"></div>
        <div class="method__body">
          <span class="method__num">${String(i + 1).padStart(2, '0')} / 09</span>
          <h3 class="h3">${m.name}</h3>
          <p>${m.text}</p>
          <dl><div><dt>Подходит для</dt><dd>${m.fits}</dd></div><div><dt>Тираж</dt><dd>${m.min}</dd></div></dl>
          <button class="link-arrow" type="button" data-quote-open data-quote-product="Нанесение: ${m.name}">Рассчитать нанесение ${I.arrow}</button>
        </div>
      </article>`).join('')}
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Как проходит работа', title: 'Один подрядчик на весь проект' })}
    ${processBlock()}
  </div>
</section>
${ctaSection(r)}`;
  write('services.html', layout({ r, title: 'Услуги нанесения', active: 'services', body, canonical: 'services.html', desc: 'Шелкография, тампопечать, UV-печать, DTF, термотрансфер, вышивка, лазерная гравировка, тиснение и полноцветная печать. CONCORD, Усть-Каменогорск.' }));
}

function productionPage() {
  const r = '';
  const areas = [
    ['Участок печати', 'Шелкография, DTF, термотрансфер и UV-печать. Нанесение на текстиль, сумки, твердые поверхности.', 's/printing'],
    ['Участок вышивки', 'Вышивка логотипов на корпоративной одежде, кепках и аксессуарах.', 's/embroidery'],
    ['Гравировка и тиснение', 'Лазерная гравировка металла, стекла и дерева, тиснение на коже и бумаге.', 't/laser'],
    ['Комплектация и упаковка', 'Сборка наборов, упаковка в фирменные коробки, маркировка и подготовка к выдаче.', 's/packing'],
  ];
  const body = `
${pageHero(r, { trail: [[null, 'Производство']], eyebrow: 'Производство', title: 'Знаем, как сделать большой тираж вовремя', lead: 'Собственные производственные участки и отлаженные процессы позволяют контролировать качество и сроки на каждом этапе.',
    aside: `<div class="page-hero__media"><img src="assets/img/s/production.svg" alt="Производство тиража" width="1000" height="750" fetchpriority="high"></div>` })}
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Производственные участки', title: 'Все ключевые операции — под одним контролем' })}
    <div class="areas">
      ${areas.map(([t, d, img], i) => `<article class="area reveal"><figure><img src="assets/img/${img}.svg" alt="${t}" loading="lazy" width="1000" height="750"></figure><div><span>${String(i + 1).padStart(2, '0')}</span><h3 class="h4">${t}</h3><p>${d}</p></div></article>`).join('')}
    </div>
  </div>
</section>
<section class="section section--dark">
  <div class="container">
    ${sectionHead({ eyebrow: 'Контроль качества', title: 'Проверяем каждую партию до выдачи', light: true, text: 'Качество закладывается до запуска тиража: согласованный макет, тестовое нанесение, контроль на выходе.' })}
    <ol class="qc">
      ${[['Проверка макета', 'Готовим макет нанесения с размерами и цветами, согласовываем с заказчиком.'], ['Тестовый образец', 'При необходимости делаем пробное нанесение до запуска тиража.'], ['Контроль в процессе', 'Сверяем цвет, позиционирование и стойкость нанесения по ходу производства.'], ['Выходной контроль', 'Проверяем готовую продукцию, отбраковываем дефекты, пересчитываем тираж.']].map(([t, d], i) => `<li class="reveal"><span>${String(i + 1).padStart(2, '0')}</span><h3>${t}</h3><p>${d}</p></li>`).join('')}
    </ol>
  </div>
</section>
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Технологии', title: 'Девять технологий нанесения', link: `<a class="btn btn--dark" href="services.html">Подробнее об услугах ${I.arrow}</a>` })}
    ${techShowcase(r).replace('class="tech"', 'class="tech tech--light"')}
  </div>
</section>
${ctaSection(r, { title: 'Планируете крупный тираж?', text: 'Сообщите количество и дату события — рассчитаем производственный график и предложим оптимальные технологии.' })}`;
  write('production.html', layout({ r, title: 'Производство', active: 'production', body, canonical: 'production.html', desc: 'Производство брендированной продукции в Усть-Каменогорске: печать, вышивка, гравировка, тиснение, упаковка. Контроль качества каждой партии.' }));
}

function casesPage() {
  const r = '';
  const body = `
${pageHero(r, { trail: [[null, 'Кейсы']], eyebrow: 'Кейсы', title: 'Проекты, которыми мы гордимся', lead: 'Задача, решение, тираж и сроки — так выглядит работа с CONCORD на практике.' })}
<section class="section">
  <div class="container">
    <div class="cases">${cases.map((c, i) => caseCard(r, c, i)).join('')}</div>
  </div>
</section>
<section class="section section--gray">
  <div class="container">
    ${sectionHead({ eyebrow: 'Клиенты', title: 'Нам доверяют компании', text: 'За 20 лет CONCORD реализовал сотни корпоративных проектов для бизнеса разных отраслей.' })}
    ${clientsGrid()}
  </div>
</section>
${ctaSection(r, { title: 'Обсудим ваш проект?' })}`;
  write('cases.html', layout({ r, title: 'Кейсы', active: 'cases', body, canonical: 'cases.html', desc: 'Кейсы CONCORD: корпоративный мерч, подарочные наборы, продукция для мероприятий под ключ.' }));
}

function aboutPage() {
  const r = '';
  const body = `
${pageHero(r, { trail: [[null, 'О компании']], eyebrow: 'О компании', title: '20 лет превращаем бренды в материальные вещи', lead: 'CONCORD — рекламно-производственная компания из Усть-Каменогорска. Мы не магазин сувениров. Мы производственный партнер для брендов.' })}
<section class="stats stats--flat" aria-label="CONCORD в цифрах">
  <div class="container stats__grid">
    <div class="stat reveal"><strong>20</strong><span>лет<br>на рынке</span></div>
    <div class="stat reveal"><strong>1000+</strong><span>реализованных<br>проектов</span></div>
    <div class="stat reveal"><strong>9</strong><span>технологий<br>нанесения</span></div>
    <div class="stat reveal"><strong>KZ</strong><span>работаем<br>по всему Казахстану</span></div>
  </div>
</section>
<section class="section">
  <div class="container about-split">
    <div>
      <p class="eyebrow">Кто мы</p>
      <h2 class="h2 reveal">Ваш бренд — в каждой детали</h2>
    </div>
    <div class="about-split__text">
      <p class="lead reveal">Мы создаем брендированную продукцию для компаний, мероприятий, сотрудников, клиентов и партнеров.</p>
      <p class="reveal">От нескольких десятков премиальных подарочных наборов до крупных корпоративных тиражей — берем на себя подбор продукции, дизайн, нанесение логотипа, производство, упаковку и подготовку заказа к выдаче.</p>
      <p class="reveal">За 20 лет работы мы выстроили производственные процессы, отношения с надежными поставщиками и команду, которая понимает требования корпоративных заказчиков: сроки, документы, согласования и стабильное качество на любом тираже.</p>
    </div>
  </div>
</section>
<section class="section section--gray">
  <div class="container">
    <div class="mosaic mosaic--wide">
      <figure class="mosaic__a reveal"><img src="assets/img/s/production.svg" alt="Производство" loading="lazy" width="1000" height="750"><figcaption>Производство</figcaption></figure>
      <figure class="mosaic__b reveal"><img src="assets/img/s/printing.svg" alt="Печать" loading="lazy" width="1000" height="750"><figcaption>Печать</figcaption></figure>
      <figure class="mosaic__c reveal"><img src="assets/img/s/embroidery.svg" alt="Вышивка" loading="lazy" width="1000" height="750"><figcaption>Вышивка</figcaption></figure>
      <figure class="mosaic__d reveal"><img src="assets/img/s/logo.svg" alt="Нанесение логотипов" loading="lazy" width="1000" height="750"><figcaption>Нанесение логотипов</figcaption></figure>
      <figure class="mosaic__e reveal"><img src="assets/img/s/packing.svg" alt="Упаковка" loading="lazy" width="1000" height="750"><figcaption>Упаковка заказов</figcaption></figure>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Почему CONCORD', title: 'Надежный подрядчик для корпоративных задач' })}
    ${advantagesBlock()}
  </div>
</section>
<section class="section section--dark">
  <div class="container">
    ${sectionHead({ eyebrow: 'Принципы работы', title: 'Как мы ведем проекты', light: true })}
    <div class="principles">
      ${[['Сроки — это обязательство', 'Планируем производство от даты вашего события и предупреждаем о рисках заранее.'], ['Согласуем до запуска', 'Ни один тираж не запускается без утвержденного макета и визуализации.'], ['Прозрачный расчет', 'Предлагаем несколько вариантов под бюджет и объясняем, из чего складывается стоимость.'], ['Один ответственный', 'Персональный менеджер на связи на всех этапах — от заявки до выдачи.']].map(([t, d]) => `<div class="reveal"><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Клиенты', title: 'Нам доверяют компании', text: 'За 20 лет CONCORD реализовал сотни корпоративных проектов для бизнеса разных отраслей.' })}
    ${clientsGrid()}
  </div>
</section>
${ctaSection(r)}`;
  write('about.html', layout({ r, title: 'О компании', active: 'about', body, canonical: 'about.html', desc: 'CONCORD — рекламно-производственная компания из Усть-Каменогорска с 20-летним опытом. Брендированная продукция для бизнеса под ключ.' }));
}

function contactsPage() {
  const r = '';
  const body = `
${pageHero(r, { trail: [[null, 'Контакты']], eyebrow: 'Контакты', title: 'Свяжитесь с нами', lead: 'Работаем с компаниями Усть-Каменогорска и всего Казахстана. Ответим на запрос в течение рабочего дня.' })}
<section class="section">
  <div class="container contacts-home__grid">
    <div>
      <h2 class="h3">CONCORD</h2>
      <p class="lead">${site.address}</p>
      ${contactsList()}
      <div class="contacts-actions">
        <a class="btn btn--primary" href="${waLink('Здравствуйте! Хочу обсудить заказ.')}" target="_blank" rel="noopener">${I.wa} Написать в WhatsApp</a>
        <a class="btn btn--ghost-dark" href="tel:${site.phoneHref}">${I.phone} Позвонить</a>
      </div>
    </div>
    ${mapFrame()}
  </div>
</section>
${ctaSection(r)}`;
  write('contacts.html', layout({ r, title: 'Контакты', active: 'contacts', body, canonical: 'contacts.html', desc: `Контакты CONCORD: ${site.address}. Телефон, WhatsApp, Instagram @${site.instagram}.` }));
}

function notFound() {
  const body = `<section class="page-hero page-hero--full"><div class="container"><p class="eyebrow eyebrow--light">Ошибка 404</p><h1 class="h1">Страница не найдена</h1><p class="page-hero__lead">Возможно, она была перемещена. Перейдите в каталог или на главную.</p><div class="hero__actions"><a class="btn btn--primary btn--lg" href="/catalog.html">Каталог</a><a class="btn btn--ghost btn--lg" href="/index.html">На главную</a></div></div></section>`;
  write('404.html', layout({ r: '/', title: 'Страница не найдена', body }));
}

function searchIndex() {
  write('assets/js/search-index.json', JSON.stringify(products.map((p) => ({
    n: p.name, u: `product/${p.slug}.html`, c: catBySlug[p.cat].name, i: pimg(p),
    s: [p.name, catBySlug[p.cat].name, p.desc, ...p.materials, ...p.methods.map((m) => methods[m].name), ...(p.tags || [])].join(' ').toLowerCase(),
  }))));
}

function sitemap() {
  const urls = ['', 'catalog.html', 'services.html', 'production.html', 'cases.html', 'about.html', 'contacts.html',
    ...categories.map((c) => `catalog/${c.slug}.html`), ...products.map((p) => `product/${p.slug}.html`)];
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${site.url}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
}

/* ---------- запуск ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(SRC, 'assets'), path.join(OUT, 'assets'));
buildImages();
home(); catalogPage(); categories.forEach(categoryPage); products.forEach(productPage);
servicesPage(); productionPage(); casesPage(); aboutPage(); contactsPage(); notFound();
searchIndex(); sitemap();
write('.nojekyll', '');

const count = fs.readdirSync(OUT, { recursive: true }).filter((f) => String(f).endsWith('.html')).length;
console.log(`✓ Собрано: ${count} HTML-страниц → dist/`);
console.warn(`! Заглушки контактов (замените в build/data.mjs): ${placeholders.join(', ')}`);

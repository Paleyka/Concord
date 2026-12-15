// Сборка статического сайта CONCORD: node build/build.mjs → dist/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as S from './svg.mjs';
import { site, placeholders, methods, categories, products as allProducts, cases, advantages, steps } from './data.mjs';
import { BOOT_SCRIPT, cspString } from './csp.mjs';

// Снятые с продажи позиции (active: false) не попадают на сайт; сервер их тоже отклоняет.
const products = allProducts.filter((p) => p.active !== false);
// Адрес API заявок: '/api' — для сборки под собственный сервер (Docker), пусто — статическое превью
// (заявка уходит в WhatsApp). Любое другое значение — ошибка сборки (fail closed).
const API = process.env.CONCORD_API ?? '';
if (API !== '' && API !== '/api') throw new Error(`CONCORD_API должен быть '' или '/api', получено: ${API}`);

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
  write('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0F1B2D"/><g transform="translate(-6 2) scale(1) rotate(-12 38 30)"><path fill="#D5DAE1" fill-rule="evenodd" d="M38 13c19.3 0 35 7.6 35 17s-15.7 17-35 17S3 39.4 3 30s15.7-17 35-17Zm4 5.5c-15.5 0-28 5.4-28 11.5 0 5.2 9 9.4 21 10.4-9-2-15-5.6-15-9.4 0-5.6 12-10.5 27-10.5 7.4 0 14 1.2 18.6 3.1C64.8 20.4 54 18.5 42 18.5Z"/></g></svg>`);
}
const ph = (name) => `assets/img/photo/${name}.webp`;
const gimg = (name) => `assets/img/g/${name}.webp`;
const pimg = (p, v) => (!v && p.photos?.length ? gimg(p.photos[0]) : !v && p.photo ? ph(p.photo) : `assets/img/p/${p.img}-${v || p.bg}.svg`);
const catImg = (c) => (c.photo ? ph(c.photo) : `assets/img/c/${c.slug}.svg`);
const methodImg = (k) => (methods[k].photo ? ph(methods[k].photo) : `assets/img/t/${methods[k].img}.svg`);
const caseImg = (c) => (c.photo ? ph(c.photo) : `assets/img/case/${c.img}.svg`);

/* ---------- линейные иконки преимуществ ---------- */
const ICON = {
  years: '<svg class="i i-lg" viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="7" width="22" height="20" rx="1"/><path d="M5 12h22M11 4v5M21 4v5"/><text x="16" y="23.5" text-anchor="middle" font-size="8" font-weight="600" fill="currentColor" stroke="none" font-family="Montserrat, sans-serif">20</text></svg>',
  layers: '<svg class="i i-lg" viewBox="0 0 32 32" aria-hidden="true"><path d="m16 5 12 6-12 6-12-6zM4 16l12 6 12-6M4 21l12 6 12-6"/></svg>',
  diamond: '<svg class="i i-lg" viewBox="0 0 32 32" aria-hidden="true"><path d="M9 6h14l5 7-12 14L4 13zM4 13h24M12 6l4 21 4-21M9 6l3 7M23 6l-3 7"/></svg>',
  scale: '<svg class="i i-lg" viewBox="0 0 32 32" aria-hidden="true"><path d="M9.5 16c-3.6-4.6-8-4.6-8 0s4.4 4.6 8 0 8.4-4.6 12.9 0c4.6 4.6 8.1 4.6 8.1 0s-3.5-4.6-8.1 0-9.3 4.6-12.9 0Z"/></svg>',
  box: '<svg class="i i-lg" viewBox="0 0 32 32" aria-hidden="true"><path d="m16 4 11 5.5v13L16 28 5 22.5v-13zM5 9.5 16 15l11-5.5M16 15v13M10.5 6.8l11 5.5"/></svg>',
  person: '<svg class="i i-lg" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="10" r="5"/><path d="M6 28c0-6 4.5-10 10-10s10 4 10 10"/></svg>',
  gear: '<svg class="i i-lg" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="4.5"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8"/></svg>',
  hand: '<svg class="i i-lg" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 14l6-5 6 3 4-2 10 5M3 14l9 9c1 1 2.5 1 3.5 0l9-8M12 17l3 3M15 15l4 4M18 13.5l4 4"/></svg>',
};
const ADV_ICONS = ['years', 'layers', 'diamond', 'scale', 'box', 'person'];

/* ---------- общий layout ---------- */
const NAV = [
  ['catalog.html', 'Продукция', 'catalog'],
  ['services.html', 'Услуги', 'services'],
  ['production.html', 'Производство', 'production'],
  ['cases.html', 'Кейсы', 'cases'],
  ['about.html', 'О компании', 'about'],
  ['contacts.html', 'Контакты', 'contacts'],
];

// Логотип CONCORD GIFTS: стремительный эллипс-«свуш» и курсивная надпись (векторная версия фирменного знака)
function logoInline(id = 'lg') {
  return `<svg class="logo-svg" viewBox="0 0 250 60" aria-hidden="true">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F6F9"/><stop offset=".45" stop-color="#9AA3AF"/><stop offset=".6" stop-color="#E6EAEF"/><stop offset="1" stop-color="#6F7887"/></linearGradient></defs>
  <g transform="rotate(-12 38 30)">
    <path fill="url(#${id})" fill-rule="evenodd" d="M38 13c19.3 0 35 7.6 35 17s-15.7 17-35 17S3 39.4 3 30s15.7-17 35-17Zm4 5.5c-15.5 0-28 5.4-28 11.5 0 5.2 9 9.4 21 10.4-9-2-15-5.6-15-9.4 0-5.6 12-10.5 27-10.5 7.4 0 14 1.2 18.6 3.1C64.8 20.4 54 18.5 42 18.5Z"/>
    <path fill="none" stroke="url(#${id})" stroke-width="3.2" stroke-linecap="round" d="M27 31c3-4.5 12-7.5 21-7 5.6.3 9.6 1.8 11.6 3.8"/>
  </g>
  <text x="78" y="36" fill="currentColor" font-family="Montserrat, Arial, sans-serif" font-style="italic" font-weight="700" font-size="27" letter-spacing="-.6">CONCORD</text>
  <text x="114" y="53" fill="currentColor" font-family="Montserrat, Arial, sans-serif" font-weight="600" font-size="9.4" letter-spacing="7.2">GIFTS</text>
</svg>`;
}

function header(r, active) {
  return `<header class="header" data-header>
  <div class="container header__inner">
    <a class="logo" href="${r}index.html" aria-label="CONCORD GIFTS — на главную">${logoInline('lg-h')}</a>
    <span class="header__tag">Корпоративные подарки<br>и брендированный мерч</span>
    <nav class="nav" aria-label="Основное меню">
      ${NAV.map(([h, t, k]) => `<a href="${r}${h}"${k === active ? ' aria-current="page"' : ''}>${t}</a>`).join('\n      ')}
    </nav>
    <div class="header__actions">
      <button class="icon-btn" type="button" data-search-open aria-label="Поиск по каталогу">${I.search}</button>
      <a class="icon-btn hide-sm" href="${waLink('Здравствуйте! Хочу обсудить заказ.')}" target="_blank" rel="noopener" aria-label="Написать в WhatsApp">${I.wa}</a>
      <button class="btn btn--line btn--sm header__cta" type="button" data-quote-open>Рассчитать заказ ${I.arrowUR}</button>
      <button class="burger" type="button" data-menu-toggle aria-label="Открыть меню" aria-expanded="false"><span></span><span></span></button>
    </div>
  </div>
</header>
<div class="mobile-menu" data-menu hidden>
  <nav class="mobile-menu__nav" aria-label="Мобильное меню">
    ${NAV.map(([h, t], i) => `<a href="${r}${h}"><span>0${i + 1}</span>${t}</a>`).join('\n    ')}
  </nav>
  <div class="mobile-menu__foot">
    <button class="btn btn--light btn--block" type="button" data-quote-open>Рассчитать заказ ${I.arrow}</button>
    <a class="btn btn--ghost btn--block" href="${waLink()}" target="_blank" rel="noopener">${I.wa} WhatsApp</a>
    <a class="mobile-menu__phone" href="tel:${site.phoneHref}">${site.phone}</a>
    <p class="mobile-menu__geo">${I.pin} Усть-Каменогорск · Работаем по Казахстану</p>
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
        <a class="logo" href="${r}index.html" aria-label="CONCORD GIFTS">${logoInline('lg-f')}</a>
        <p>Рекламно-производственная компания. Сувенирная, рекламная и корпоративная продукция для бизнеса. 20 лет опыта.</p>
        <button class="btn btn--light" type="button" data-quote-open>Рассчитать заказ ${I.arrow}</button>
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
      <img class="footer__badge" src="${r}assets/img/logo-badge.png" alt="Знак CONCORD GIFTS" width="56" height="50" loading="lazy">
      <span>© ${new Date().getFullYear()} CONCORD GIFTS · Усть-Каменогорск · Работаем по Казахстану</span>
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
    <label class="field"><span>Примерный тираж, шт.</span><input name="quantity" type="number" min="1" max="1000000" step="1" inputmode="numeric" placeholder="Например, 500"></label>
    ${fileField()}
  </div>`;
}
function fileField() {
  return `<label class="field file">
      <span>Логотип или макет</span>
      <input type="file" name="logo" accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf" data-file>
      <span class="file__ui">${I.upload}<em data-file-name>Загрузить файл</em></span>
      <small class="file__hint">PNG, JPG, WebP или PDF до 10 МБ. AI, EPS, CDR и SVG пришлите в WhatsApp.</small>
    </label>`;
}
const formFoot = (label) => `
  <div class="form-foot">
    <button class="btn btn--primary btn--lg" type="submit">${label} ${I.arrow}</button>
    <p class="form-note">Нажимая кнопку, вы соглашаетесь на обработку контактных данных. Ответим в течение рабочего дня.</p>
  </div>
  <p class="form-error" role="alert" hidden data-form-error></p>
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
      <input type="hidden" name="source" value="modal">
      <label class="hp" aria-hidden="true">Оставьте поле пустым<input name="website" tabindex="-1" autocomplete="off"></label>
      ${quoteFields({ compact: true })}
      ${formFoot('Получить предложение')}
    </form>
  </div>
</dialog>`;
}

function layout({ r = '', title, desc, active = '', body, bodyClass = '', canonical = '' }) {
  const fullTitle = title ? `${title} — CONCORD GIFTS` : 'CONCORD GIFTS — корпоративные подарки и брендированная продукция, Усть-Каменогорск';
  return `<!DOCTYPE html>
<html lang="ru" data-root="${r}" data-wa="${esc(site.whatsapp)}" data-api="${esc(API)}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${cspString({ forMeta: true })}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="claude:search" content="Многостраничный корпоративный сайт рекламно-производственной компании CONCORD GIFTS: брендированная, сувенирная и корпоративная продукция для бизнеса. Премиальный дизайн в темно-синих, белых и серебристых тонах: архитектурные кадры, крупная типографика, предметная съемка продукции, каталог с фильтрами, карточки товаров с расчетом тиража, технологии нанесения, кейсы и контакты.">
<meta name="description" content="${esc(desc || 'CONCORD — рекламно-производственная компания из Усть-Каменогорска. 20 лет опыта. Брендированная, сувенирная и корпоративная продукция для бизнеса под ключ.')}">
<meta name="theme-color" content="#0F1B2D">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc || 'Брендируем идеи. Создаем то, что запоминают.')}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ru_KZ">
${canonical ? `<link rel="canonical" href="${site.url}/${canonical}">` : ''}
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${r}assets/fonts/montserrat-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${r}assets/fonts/manrope-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/css/style.css">
<script>${BOOT_SCRIPT}</script>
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
      ${aside || `<div class="page-hero__dots" aria-hidden="true"><img src="${r}${ph('dots')}" alt="" width="740" height="250"></div>`}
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
  const search = [p.name, c.name, p.sub || '', p.sub ? '' : p.desc, ...p.materials, ...p.methods.map((m) => methods[m].name), ...(p.tags || [])].join(' ').toLowerCase();
  return `<article class="pcard reveal" data-product data-cat="${p.cat}" data-sub="${esc(p.sub || '')}" data-methods="${p.methods.join(' ')}" data-min="${p.min}" data-search="${esc(search)}">
  <a class="pcard__media" href="${r}product/${p.slug}.html">
    <img src="${r}${pimg(p)}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="800" height="800"${p.photos?.length ? ' class="is-photo"' : ''}>
    ${p.tags?.length ? `<span class="pcard__tag">${esc(p.tags[0])}</span>` : ''}
  </a>
  <div class="pcard__body">
    <p class="pcard__cat">${esc(p.sub || c.name)}</p>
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

function categoryTiles(r) {
  const main = categories.slice(0, 6), extra = categories.slice(6);
  const tile = (c, i, wide) => `<a class="cat-tile${wide ? ' cat-tile--wide' : ''} reveal" data-d="${(i % 3) * 70}" href="${r}catalog/${c.slug}.html">
    <img src="${r}${catImg(c)}" alt="" loading="lazy" decoding="async">
    <span class="cat-tile__head"><span class="cat-tile__title">${c.name}</span>${I.arrow}</span>
    <span class="cat-tile__foot"><span class="cat-tile__num">${String(i + 1).padStart(2, '0')}</span>${c.lead}</span>
  </a>`;
  return `<div class="cat-grid">${main.map((c, i) => tile(c, i)).join('')}</div>
<div class="cat-grid cat-grid--wide">${extra.map((c, i) => tile(c, i + 6, true)).join('')}</div>`;
}

// Вкладки технологий (страница «Производство»)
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
      <img src="${r}${methodImg(k)}" alt="${methods[k].name}: пример нанесения" loading="lazy" decoding="async">
      <figcaption><strong>${methods[k].name}</strong><span>${methods[k].fits}</span></figcaption>
    </figure>`).join('')}
  </div>
</div>`;
}

// Технологии на главной: пять макро-кадров + остальные методы строкой
function techColumns(r) {
  const withPhoto = Object.keys(methods).filter((k) => methods[k].photo);
  const rest = Object.keys(methods).filter((k) => !methods[k].photo);
  return `<div class="techcols">
  ${withPhoto.map((k, i) => `<a class="techcol reveal" data-d="${i * 70}" href="${r}services.html#${k}">
    <span class="techcol__num">${String(i + 1).padStart(2, '0')} /</span>
    <span class="techcol__name">${methods[k].name}</span>
    <span class="techcol__short">${methods[k].short}</span>
    <span class="techcol__img"><img src="${r}${methodImg(k)}" alt="${methods[k].name}: результат нанесения" loading="lazy" decoding="async"></span>
  </a>`).join('')}
</div>
<div class="techmore">
  <span>Также:</span>
  ${rest.map((k) => `<a href="${r}services.html#${k}">${methods[k].name}</a>`).join('')}
</div>`;
}

const processBlock = () => `<ol class="process">
  ${steps.map(([t, d], i) => `<li class="process__step reveal" data-d="${i * 80}">
    <span class="process__num">${String(i + 1).padStart(2, '0')}</span>
    <h3>${t}</h3>
    <p>${d}</p>
  </li>`).join('')}
</ol>`;

function caseCard(r, c, i) {
  return `<article class="case${i % 2 ? ' case--flip' : ''} reveal" id="${c.slug}">
  <div class="case__media">
    <img src="${r}${caseImg(c)}" alt="${esc(c.title)}" loading="lazy" decoding="async">
    ${c.demo && site.demoBadges ? '<span class="case__demo" title="Демонстрационный пример: замените реальным проектом">Пример оформления кейса</span>' : ''}
  </div>
  <div class="case__body">
    <span class="case__big" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
    <p class="case__client">Кейс · ${esc(c.client)}</p>
    <h3 class="h3">${esc(c.title)}</h3>
    <p class="case__task"><span>Задача</span>${esc(c.task)}</p>
    <div class="case__produced"><span>Произведено</span><ul>${c.produced.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <dl class="case__meta">
      <div><dt>Тираж</dt><dd>${esc(c.qty)}</dd></div>
      <div><dt>Срок</dt><dd>${esc(c.term)}</dd></div>
      <div class="case__meta-wide"><dt>Технологии</dt><dd>${c.methods.map((m) => methods[m].name).join(', ')}</dd></div>
    </dl>
  </div>
</article>`;
}

const clientsGrid = () => `<div class="clients">
  ${Array.from({ length: 12 }, (_, i) => `<div class="clients__cell reveal" data-d="${(i % 6) * 50}"><span>Логотип клиента</span></div>`).join('')}
</div>
<p class="clients__note">Логотипы заказчиков публикуются после их согласования.</p>`;

const advantagesBlock = () => `<div class="adv">
  ${advantages.map(([t, d], i) => `<div class="adv__item reveal" data-d="${(i % 3) * 80}">
    <span class="adv__icon">${ICON[ADV_ICONS[i]]}</span>
    <h3>${t}</h3>
    <p>${d}</p>
  </div>`).join('')}
</div>`;

const featureRow = (items) => `<ul class="featrow">${items.map(([ic, t]) => `<li>${ICON[ic]}<span>${t}</span></li>`).join('')}</ul>`;

function ctaSection(r, { title = 'Есть задача? Давайте обсудим.', text = 'Расскажите, какая продукция вам нужна, примерный тираж и сроки. Мы предложим несколько вариантов реализации.', id = 'request' } = {}) {
  return `<section class="cta" id="${id}">
  <img class="cta__dots" src="${r}${ph('dots')}" alt="" aria-hidden="true" loading="lazy">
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
      <input type="hidden" name="source" value="cta">
      <label class="hp" aria-hidden="true">Оставьте поле пустым<input name="website" tabindex="-1" autocomplete="off"></label>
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

const mosaic = (r, wide = false) => `<div class="mosaic${wide ? ' mosaic--wide' : ''}">
  <figure class="mosaic__a reveal"><img src="${r}${ph('production')}" alt="Производство" loading="lazy"><figcaption>Производство</figcaption></figure>
  <figure class="mosaic__b reveal"><img src="${r}${ph('t-silkscreen')}" alt="Печать" loading="lazy"><figcaption>Печать</figcaption></figure>
  <figure class="mosaic__c reveal"><img src="${r}${ph('t-embroidery')}" alt="Вышивка" loading="lazy"><figcaption>Вышивка</figcaption></figure>
  <figure class="mosaic__d reveal"><img src="${r}${ph('t-laser')}" alt="Нанесение логотипов" loading="lazy"><figcaption>Нанесение логотипов</figcaption></figure>
  <figure class="mosaic__e reveal"><img src="${r}${ph('p-box')}" alt="Упаковка готовых заказов" loading="lazy"><figcaption>Упаковка заказов</figcaption></figure>
</div>`;

/* ================================================================
   СТРАНИЦЫ
================================================================ */
function home() {
  const r = '';
  const body = `
<section class="hero">
  <div class="container">
    <div class="hero__inner">
      <h1 class="hero__title">
        <span class="hero__l">Брендируем</span>
        <span class="hero__l">идеи.</span>
        <span class="hero__l silver">Создаем то, что</span>
        <span class="hero__l silver">запоминают.</span>
      </h1>
      <div class="hero__side">
        <p class="hero__lead">Сувенирная, рекламная и корпоративная продукция для бизнеса. 20 лет опыта. От идеи до готового тиража.</p>
        <div class="hero__actions">
          <button class="btn btn--primary btn--lg" type="button" data-quote-open>Рассчитать заказ ${I.arrow}</button>
          <a class="link-arrow" href="catalog.html">Смотреть продукцию ${I.arrow}</a>
        </div>
      </div>
    </div>
    <ul class="ticker" aria-label="Направления">
      <li>Мерч и одежда</li><li>Бизнес-подарки</li><li>Мероприятия</li><li>Индивидуальный брендинг</li><li>B2B-поставки</li>
    </ul>
  </div>
</section>

<section class="hero-photo" aria-label="CONCORD — Усть-Каменогорск">
  <img src="${ph('hall')}" alt="Деловое пространство Усть-Каменогорска" width="1122" height="430" fetchpriority="high">
  <p class="hero-photo__geo">${I.pin} Усть-Каменогорск · Работаем по Казахстану</p>
</section>

<section class="split">
  <div class="split__panel">
    <span class="split__rule"></span>
    <p class="split__text">Брендированная продукция для бизнеса, который движется вперед</p>
    <p class="split__sign"><strong>CONCORD</strong><span></span>с 2006 года</p>
  </div>
  <div class="split__media"><img src="${ph('hero-products')}" alt="Брендированная коллекция CONCORD GIFTS: термобутылка, кепка, кружка, коробка, ежедневник, ручка и флешка" width="741" height="469" loading="lazy"></div>
</section>

<section class="stats" aria-label="CONCORD в цифрах">
  <div class="container stats__grid">
    <div class="stat reveal"><strong class="silver" data-count="20">20</strong><span>лет<br>на рынке</span></div>
    <div class="stat reveal" data-d="80"><strong class="silver"><span data-count="1000">1000</span>+</strong><span>реализованных<br>проектов</span></div>
    <div class="stat reveal" data-d="160"><strong class="silver">B2B</strong><span>работаем с корпоративными<br>клиентами</span></div>
    <div class="stat reveal" data-d="240"><strong class="silver">Под ключ</strong><span>от концепции<br>до производства</span></div>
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
    ${mosaic(r)}
  </div>
</section>

<section class="section section--gray" id="products">
  <div class="container">
    <div class="catalog-head">
      <p class="caps">CONCORD<br>каталог продукции</p>
      <h2 class="h2 reveal">Бизнес-подарки и брендированная продукция</h2>
      <p class="catalog-head__side">Продукция, которой хочется пользоваться. Подбираем изделия под задачу, аудиторию и бюджет.</p>
    </div>
    ${categoryTiles(r)}
    <div class="center-row"><a class="btn btn--primary btn--lg" href="catalog.html">Смотреть весь каталог ${I.arrow}</a></div>
  </div>
</section>

<section class="techsec" id="technologies">
  <div class="container">
    <p class="eyebrow eyebrow--light">Производство и технологии</p>
    <div class="techsec__head">
      <h2 class="techsec__title reveal">Ваш бренд —<br>на любой поверхности</h2>
      <p class="reveal">Подбираем технологию нанесения под материал, тираж, бюджет и условия эксплуатации продукции.</p>
    </div>
  </div>
  <div class="techsec__photo"><img src="${ph('production')}" alt="Производственное пространство" loading="lazy"></div>
  <div class="container">
    ${techColumns(r)}
    ${featureRow([['layers', 'Разные материалы'], ['gear', 'Точность нанесения'], ['diamond', 'Контроль качества'], ['scale', 'Большие тиражи'], ['box', 'Решения под ключ']])}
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
    ${sectionHead({ eyebrow: 'Проекты / Кейсы', title: 'Проекты, которыми мы гордимся', link: `<a class="link-arrow" href="cases.html">Все кейсы ${I.arrow}</a>` })}
    <div class="cases">${cases.slice(0, 3).map((c, i) => caseCard(r, c, i)).join('')}</div>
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
  <div class="container">
    <div class="giftsets__head">
      <div>
        <p class="eyebrow eyebrow--light">Подарочные наборы</p>
        <h2 class="giftsets__title reveal">Корпоративный подарок, <span class="silver">который хочется оставить себе</span></h2>
      </div>
      <img class="giftsets__dots" src="${ph('dots')}" alt="" aria-hidden="true" loading="lazy">
    </div>
    <ul class="giftsets__list">
      <li>Ежедневник</li><li>Металлическая ручка</li><li>Термокружка</li><li>Power bank</li><li>Сладости</li><li>Брендированная коробка</li>
    </ul>
  </div>
  <div class="giftsets__photo"><img src="${ph('giftset')}" alt="Премиальный подарочный набор CONCORD GIFTS: ежедневник, ручка, термобутылка, power bank в фирменной коробке" loading="lazy"></div>
  <div class="container giftsets__foot">
    <button class="btn btn--light btn--lg" type="button" data-quote-open data-quote-product="Подарочный набор">Собрать подарочный набор ${I.arrow}</button>
    ${featureRow([['hand', 'Корпоративные решения'], ['layers', 'Индивидуальный брендинг'], ['diamond', 'Премиальное качество'], ['years', '20 лет опыта']])}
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
      <figure class="reveal"><img src="${ph('case-laptop')}" alt="Концепция и визуализация проекта" loading="lazy"><figcaption>Концепция и визуализация</figcaption></figure>
      <figure class="reveal"><img src="${ph('t-emboss')}" alt="Тиснение фирменного знака" loading="lazy"><figcaption>Тиснение</figcaption></figure>
      <figure class="reveal"><img src="${ph('p-box')}" alt="Фирменная упаковка" loading="lazy"><figcaption>Фирменная упаковка</figcaption></figure>
    </div>
  </div>
</section>

${ctaSection(r)}

<section class="section contacts-home" id="contacts">
  <div class="container contacts-home__grid">
    <div>
      <p class="eyebrow">Контакты</p>
      <h2 class="h2">CONCORD GIFTS</h2>
      <p class="lead">Усть-Каменогорск, Казахстан</p>
      ${contactsList()}
    </div>
    ${mapFrame()}
  </div>
</section>
<div class="photo-strip"><img src="${ph('contacts-hall')}" alt="" loading="lazy"></div>`;
  write('index.html', layout({ r, body, canonical: '', bodyClass: 'page-home head-light' }));
}


function catalogPage() {
  const r = '';
  const body = `
${pageHero(r, { trail: [[null, 'Каталог']], eyebrow: `${products.length} ${plural(products.length, ['позиция', 'позиции', 'позиций'])} · 8 направлений`, title: 'Каталог продукции',
    lead: 'Цены рассчитываются под тираж, технологию нанесения и сроки. Выберите продукцию — подготовим предложение с визуализацией.' })}
<section class="section section--tight">
  <div class="container">
    <div class="cat-strip">
      ${categories.map((c) => `<a class="cat-strip__item" href="catalog/${c.slug}.html"><img src="${catImg(c)}" alt="" loading="lazy"><span>${c.name}</span></a>`).join('')}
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
      <div class="pager-more" data-more-wrap hidden><button class="btn btn--ghost-dark btn--lg" type="button" data-more>Показать ещё</button></div>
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

function subcats(list) {
  const counts = new Map();
  list.forEach((p) => { if (p.sub) counts.set(p.sub, (counts.get(p.sub) || 0) + 1); });
  if (counts.size < 2) return '';
  return `<div class="tags subcats" role="group" aria-label="Подкатегории"><button type="button" data-sub="" aria-pressed="true">Все<em>${list.length}</em></button>${[...counts].sort((a, b) => b[1] - a[1]).map(([n, k]) => `<button type="button" data-sub="${esc(n)}" aria-pressed="false">${esc(n)}<em>${k}</em></button>`).join('')}</div>`;
}

function categoryPage(c) {
  const r = '../';
  const list = products.filter((p) => p.cat === c.slug);
  const usedMethods = [...new Set(list.flatMap((p) => p.methods))];
  const isCustom = c.slug === 'custom';
  const body = `
${pageHero(r, { trail: [['catalog.html', 'Каталог'], [null, c.name]], eyebrow: 'Каталог', title: c.name, lead: c.intro,
    aside: `<div class="page-hero__media"><img src="${r}${catImg(c)}" alt="${esc(c.name)}" fetchpriority="high"></div>` })}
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
    <div data-pager>
      ${subcats(list)}
      <div class="pgrid" data-pager-grid>${list.map((p) => productCard(r, p)).join('')}</div>
      <div class="pager-more" data-more-wrap hidden><button class="btn btn--ghost-dark btn--lg" type="button" data-more>Показать ещё</button></div>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Нанесение', title: 'Технологии для этой категории', link: `<a class="link-arrow" href="${r}services.html">Подробнее об услугах ${I.arrow}</a>` })}
    <div class="method-chips">
      ${usedMethods.map((m) => `<a class="method-chip reveal" href="${r}services.html#${m}"><img src="${r}${methodImg(m)}" alt="" loading="lazy"><span><strong>${methods[m].name}</strong>${methods[m].short}</span></a>`).join('')}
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
  const gallery = p.photos?.length ? [
    ...p.photos.map((f, i) => [`${r}${gimg(f)}`, i ? `${p.name} — фото ${i + 1}` : p.name]),
    ...p.methods.slice(0, 1).map((m) => [`${r}${methodImg(m)}`, `Пример нанесения: ${methods[m].name}`]),
  ] : [
    [`${r}${pimg(p)}`, p.name],
    [`${r}${pimg(p, alt)}`, `${p.name} — второй ракурс`],
    ...p.methods.slice(0, 2).map((m) => [`${r}${methodImg(m)}`, `Пример нанесения: ${methods[m].name}`]),
  ];
  const related = products.filter((x) => x.cat === p.cat && x.slug !== p.slug).concat(products.filter((x) => x.cat !== p.cat)).slice(0, 4);
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.desc, category: c.name, brand: { '@type': 'Brand', name: (p.specs || []).find(([k]) => k === 'Бренд')?.[1] || 'CONCORD' } };
  const body = `
<section class="product">
  <div class="container">
    ${breadcrumb(r, [['catalog.html', 'Каталог'], [`catalog/${c.slug}.html`, c.name], [null, p.name]])}
    <div class="product__grid">
      <div class="gallery" data-gallery>
        <div class="gallery__main"><img src="${gallery[0][0]}" alt="${esc(gallery[0][1])}" width="800" height="800" data-gallery-main fetchpriority="high"${p.photos?.length ? ' class="is-photo"' : ''}></div>
        <div class="gallery__thumbs">
          ${gallery.map(([src, a], i) => `<button type="button" class="gallery__thumb"${i === 0 ? ' aria-current="true"' : ''} data-src="${src}" data-alt="${esc(a)}" aria-label="${esc(a)}"><img src="${src}" alt="" loading="lazy" width="160" height="160"></button>`).join('')}
        </div>
      </div>
      <div class="product__info">
        <p class="eyebrow">${esc(p.sub ? `${c.name} · ${p.sub}` : c.name)}</p>
        <h1 class="h2">${esc(p.name)}</h1>
        <p class="product__desc">${esc(p.desc)}</p>
        <dl class="specs">
          <div><dt>Минимальный тираж</dt><dd>от ${p.min} шт.</dd></div>
          <div><dt>Срок производства</dt><dd>${p.lead}</dd></div>
          ${(p.specs || []).map(([k, v]) => `<div class="specs__wide"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
          ${p.materials.length ? `<div class="specs__wide"><dt>Материалы</dt><dd>${esc(p.materials.join(', '))}</dd></div>` : ''}
        </dl>
        <div class="product__block">
          <h2 class="label">Доступные цвета</h2>
          ${p.colors.length ? `<ul class="swatches">${p.colors.map((x) => `<li><span class="sw-${x.key}"></span>${x.name}</li>`).join('')}</ul>` : ''}
          <p class="hint">${p.colors.length ? 'Возможен подбор цвета изделия и нанесения по Pantone — уточняйте под тираж.' : 'Доступные цвета уточняйте у менеджера — подберем под фирменный стиль.'}</p>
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
          <input type="hidden" name="source" value="product">
          <input type="hidden" name="product" value="${esc(p.slug)}">
          <label class="hp" aria-hidden="true">Оставьте поле пустым<input name="website" tabindex="-1" autocomplete="off"></label>
          <h2 class="h4">Расчет тиража: ${esc(p.name)}</h2>
          <div class="form-grid">
            <label class="field"><span>Количество</span><input name="quantity" type="number" min="${p.min}" max="1000000" step="1" required inputmode="numeric" placeholder="от ${p.min} шт."></label>
            <label class="field"><span>Способ нанесения</span><select name="method">${p.methods.map((m) => `<option value="${m}">${methods[m].name}</option>`).join('')}<option value="consult">Нужна консультация</option></select></label>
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
      ${p.methods.map((m) => `<a class="method-chip reveal" href="${r}services.html#${m}"><img src="${r}${methodImg(m)}" alt="" loading="lazy"><span><strong>${methods[m].name}</strong>${methods[m].short}</span></a>`).join('')}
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
  write(`product/${p.slug}.html`, layout({ r, title: p.name, active: 'catalog', body, bodyClass: 'page-product head-light', canonical: `product/${p.slug}.html`, desc: `${p.name} с логотипом. Минимальный тираж от ${p.min} шт., срок ${p.lead}. ${p.methods.map((m) => methods[m].name).join(', ')}.` }));
}

function servicesPage() {
  const r = '';
  const body = `
${pageHero(r, { trail: [[null, 'Услуги']], eyebrow: 'Услуги', title: 'Нанесение логотипа и полный цикл работ', lead: 'Подбираем технологию нанесения под материал, тираж, бюджет и условия эксплуатации продукции. Девять технологий — под одной крышей.' })}
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Полный цикл', title: 'Берем на себя весь проект', text: 'Можно заказать отдельную услугу или доверить нам проект целиком.' })}
    <div class="services-grid">
      ${[['Подбор продукции', 'Предложим изделия под задачу, аудиторию, сроки и бюджет. Тысячи вариантов от проверенных поставщиков.'], ['Дизайн и визуализация', 'Адаптируем логотип, подготовим макет нанесения и визуализацию продукции до запуска тиража.'], ['Нанесение логотипа', 'Девять технологий нанесения — от вышивки и гравировки до полноцветной UV-печати.'], ['Индивидуальное производство', 'Разработаем и изготовим нестандартное изделие или упаковку по вашему дизайну.'], ['Упаковка и комплектация', 'Соберем наборы, вложим открытки, упакуем в фирменные коробки и пакеты.'], ['Подготовка к выдаче', 'Промаркируем, распределим по получателям и подготовим заказ к передаче.']].map(([t, d], i) => `<div class="service reveal" data-d="${(i % 3) * 80}"><span>${String(i + 1).padStart(2, '0')}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}
    </div>
  </div>
</section>
<section class="section section--gray">
  <div class="container">
    ${sectionHead({ eyebrow: 'Технологии нанесения', title: 'Ваш бренд — на любой поверхности' })}
    <div class="methods">
      ${Object.entries(methods).map(([k, m], i) => `<article class="method reveal${i % 2 ? ' method--flip' : ''}" id="${k}">
        <div class="method__media"><img src="${methodImg(k)}" alt="${m.name}: пример результата" loading="lazy"></div>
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
    ['Участок печати', 'Шелкография, DTF, термотрансфер и UV-печать. Нанесение на текстиль, сумки, твердые поверхности.', 'photo/t-silkscreen.webp'],
    ['Участок вышивки', 'Вышивка логотипов на корпоративной одежде, кепках и аксессуарах.', 'photo/t-embroidery.webp'],
    ['Гравировка и тиснение', 'Лазерная гравировка металла, стекла и дерева, тиснение на коже и бумаге.', 'photo/t-laser.webp'],
    ['Комплектация и упаковка', 'Сборка наборов, упаковка в фирменные коробки, маркировка и подготовка к выдаче.', 'photo/p-box.webp'],
  ];
  const body = `
${pageHero(r, { trail: [[null, 'Производство']], eyebrow: 'Производство', title: 'Знаем, как сделать большой тираж вовремя', lead: 'Собственные производственные участки и отлаженные процессы позволяют контролировать качество и сроки на каждом этапе.',
    aside: `<div class="page-hero__media"><img src="${ph('production')}" alt="Производство тиража" fetchpriority="high"></div>` })}
<section class="section">
  <div class="container">
    ${sectionHead({ eyebrow: 'Производственные участки', title: 'Все ключевые операции — под одним контролем' })}
    <div class="areas">
      ${areas.map(([t, d, img], i) => `<article class="area reveal"><figure><img src="assets/img/${img}" alt="${t}" loading="lazy"></figure><div><span>${String(i + 1).padStart(2, '0')}</span><h3 class="h4">${t}</h3><p>${d}</p></div></article>`).join('')}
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
    ${mosaic(r, true)}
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
    s: [p.name, catBySlug[p.cat].name, p.sub || '', p.desc, ...p.materials, ...p.methods.map((m) => methods[m].name), ...(p.tags || [])].join(' ').toLowerCase(),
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

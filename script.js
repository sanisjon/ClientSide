/* ==========================================================================
   Náhodná sešlost – script.js (JavaScript ES6, bez knihoven a bez serveru)

   Skript se načítá v <head> bez „defer“: hned na začátku přidělí variantu
   A/B testu (aby varianta B neproblikla až po vykreslení A). Zbytek se
   spustí po načtení DOM (DOMContentLoaded).

   Data (košík, uživatelé, přihlášení, varianty testu) se ukládají
   do localStorage / sessionStorage. Jde o studentskou ukázku – skutečný
   e-shop musí přihlášení i objednávky ověřovat na serveru.

   Obsah:
    1. Konfigurace a data produktů
    2. Pomocné funkce (formátování, úložiště, hlášky)
    3. A/B test a měření (GA4 až po souhlasu s cookies)
    4. Uživatelé a přihlášení
    5. Košík a výpočet ceny
    6. Hlavička, vyhledávání, cookie lišta
    7. Validace formulářů (chybové hlášky)
    8. Stránky: katalog, detail, košík, doručení, potvrzení, účet, O nás
    9. Spuštění
   ========================================================================== */
'use strict';

/* 1. Konfigurace a data produktů ----------------------------------------- */
const CONFIG = {
  GA_MEASUREMENT_ID: 'G-XXXXXXXXXX',  // sem doplňte ID z Google Analytics 4
  VAT_GOODS: 0.12,                    // zrnková káva – snížená sazba DPH
  VAT_SERVICES: 0.21,                 // doprava a dobírka
  POINT_VALUE: 0.5,                   // 1 bod = sleva 0,50 Kč
  CZK_PER_POINT: 10,                  // 1 bod za každých 10 Kč nákupu
  MAX_QTY: 20,
  GRAMS: [250, 500, 1000],
  PRICE_FACTOR: { 250: 0.30, 500: 0.55, 1000: 1 } // cena ve Figmě = balení 1 000 g
};

/* Katalog: slug = název HTML souboru v /kava, price = cena za 1 000 g vč. DPH */
const PRODUCTS = [
  { slug: 'colombian-lady',    name: 'Colombian Lady',    country: 'Kolumbie',  roast: 'tmavé',  price: 399, rank: 1 },
  { slug: 'roasted-etiopia',   name: 'Roasted Etiopia',   country: 'Etiopie',   roast: 'tmavé',  price: 399, rank: 3 },
  { slug: 'brasilian-rio-d',   name: 'Brasilian Rio D’',  country: 'Brazílie',  roast: 'tmavé',  price: 459, rank: 5 },
  { slug: 'mexican-wall',      name: 'Mexican Wall',      country: 'Mexiko',    roast: 'tmavé',  price: 299, rank: 7 },
  { slug: 'indian-factory',    name: 'Indian Factory',    country: 'Indie',     roast: 'tmavé',  price: 499, rank: 9 },
  { slug: 'guatemalean-fog',   name: 'Guatemalean Fog',   country: 'Guatemala', roast: 'tmavé',  price: 329, rank: 11 },
  { slug: 'italian-vespa',     name: 'Italian Vespa',     country: 'Itálie',    roast: 'tmavé',  price: 399, rank: 13 },
  { slug: 'etiopean-ant',      name: 'Etiopean Ant',      country: 'Etiopie',   roast: 'tmavé',  price: 269, rank: 15 },
  { slug: 'brasilian-dream',   name: 'Brasilian Dream',   country: 'Brazílie',  roast: 'světlé', price: 449, rank: 2 },
  { slug: 'mexican-sombrero',  name: 'Mexican Sombrero',  country: 'Mexiko',    roast: 'světlé', price: 359, rank: 4 },
  { slug: 'colombian-rain',    name: 'Colombian Rain',    country: 'Kolumbie',  roast: 'světlé', price: 369, rank: 6 },
  { slug: 'etiopian-sand',     name: 'Etiopian Sand',     country: 'Etiopie',   roast: 'světlé', price: 349, rank: 8 },
  { slug: 'indian-elephant',   name: 'Indian Elephant',   country: 'Indie',     roast: 'světlé', price: 599, rank: 10 },
  { slug: 'guatemalean-mango', name: 'Guatemalean Mango', country: 'Guatemala', roast: 'světlé', price: 359, rank: 12 },
  { slug: 'brasilian-breeze',  name: 'Brasilian Breeze',  country: 'Brazílie',  roast: 'světlé', price: 249, rank: 14 },
  { slug: 'snow-in-alps',      name: 'Snow in Alps',      country: 'Itálie',    roast: 'světlé', price: 399, rank: 16 }
];

const SHIPPING = [
  { id: 'ceska-posta', label: 'Česká pošta', price: 90 },
  { id: 'ppl',         label: 'PPL',         price: 90 },
  { id: 'zasilkovna',  label: 'Zásilkovna',  price: 90 },
  { id: 'dhl',         label: 'DHL',         price: 90 },
  { id: 'balikovna',   label: 'Balíkovna',   price: 90 }
];
const PAYMENT = [
  { id: 'karta',   label: 'Kartou předem', price: 0 },
  { id: 'dobirka', label: 'Dobírka',       price: 90 }
];

/* Ukázkový účet „Milovník kávy František“ z wireframu – heslo je jen pro demo */
const DEMO_USER = {
  id: 'demo-frantisek',
  jmeno: 'František',
  prijmeni: 'Novotný',
  email: 'macek123@gmail.com',
  heslo: 'Kavicka123',
  adresa: 'Horákova 42, 162 00 Praha 6',
  body: 69,
  oblibene: ['brasilian-dream']
};

const KEYS = {
  cart: 'ns_cart',
  users: 'ns_users',
  session: 'ns_session',
  checkout: 'ns_checkout',
  guest: 'ns_guest',
  order: 'ns_last_order',
  ab: 'ns_ab',
  consent: 'ns_consent',
  reviews: 'ns_reviews',
  flash: 'ns_flash'
};

const ROOT = document.documentElement;
const BASE = ROOT.dataset.base || '';   // '' v kořeni webu, '../' ve složce /kava

/* 2. Pomocné funkce ---------------------------------------------------------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const moneyFmt = new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: 'CZK', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const moneyFmtInt = new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: 'CZK', minimumFractionDigits: 0, maximumFractionDigits: 0 });
/** 449 -> „449,00 Kč“; s decimals=false -> „449 Kč“ */
const money = (value, decimals = true) => (decimals ? moneyFmt : moneyFmtInt).format(round2(value));
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const withoutVat = (gross, rate) => round2(gross / (1 + rate));
const gramsLabel = (g) => (Number(g) === 1000 ? '1 000 g' : `${g} g`); // nezlomitelné mezery

/** Správný tvar slova „bod“: 1 bod, 2–4 body, 5 bodů */
function pointsWord(n) {
  if (n === 1) return 'bod';
  if (n >= 2 && n <= 4) return 'body';
  return 'bodů';
}

/** Odstraní diakritiku a převede na malá písmena (pro vyhledávání) */
const normalize = (text) => String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const findProduct = (slug) => PRODUCTS.find((p) => p.slug === slug) || null;
const unitPrice = (product, grams) => Math.round(product.price * (CONFIG.PRICE_FACTOR[grams] || 1));
const productUrl = (slug) => `${BASE}kava/${slug}.html`;
const productImg = (slug) => `${BASE}img/kava/${slug}.jpg`;

/** Bezpečné vložení textu do HTML šablony */
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

/** Návratová adresa po přihlášení – povolí jen stránky tohoto webu */
function safeReturnUrl(value) {
  if (!value) return null;
  return /^[a-z0-9\-/]+\.html(#[a-z0-9\-]+)?$/i.test(value) && !value.includes('..') ? value : null;
}

/* Úložiště: localStorage s náhradou v paměti, když prohlížeč ukládání zakáže */
const storage = (() => {
  const memory = {};
  let available = true;
  try {
    const test = '__ns_test__';
    window.localStorage.setItem(test, test);
    window.localStorage.removeItem(test);
  } catch (err) {
    available = false;
  }
  const area = (type) => (type === 'session' ? window.sessionStorage : window.localStorage);

  return {
    available,
    get(key, fallback = null, type = 'local') {
      let raw;
      try {
        raw = available ? area(type).getItem(key) : memory[type + key];
      } catch (err) {
        raw = memory[type + key];
      }
      if (raw === null || raw === undefined) return fallback;
      try {
        return JSON.parse(raw);
      } catch (err) {
        console.warn(`Poškozená data v úložišti (${key}) – používám výchozí hodnotu.`);
        this.remove(key, type);
        return fallback;
      }
    },
    set(key, value, type = 'local') {
      const raw = JSON.stringify(value);
      try {
        if (!available) throw new Error('storage unavailable');
        area(type).setItem(key, raw);
        return true;
      } catch (err) {
        memory[type + key] = raw;
        if (available) notify('Data se nepodařilo uložit – úložiště prohlížeče je nejspíš plné. Košík vydrží jen do zavření stránky.', 'error');
        return false;
      }
    },
    remove(key, type = 'local') {
      try { if (available) area(type).removeItem(key); } catch (err) { /* nic */ }
      delete memory[type + key];
    }
  };
})();

/* Krátké hlášky (toast) – čtečky obrazovky je přečtou díky aria-live */
function notify(message, type = 'info', options = {}) {
  const show = () => {
    let region = $('#toast-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'toast-region';
      region.className = 'toast-region';
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    if (type === 'error') toast.setAttribute('role', 'alert');

    const body = document.createElement('div');
    body.className = 'toast__body';
    const text = document.createElement('p');
    text.textContent = message;
    body.appendChild(text);

    if (options.actionText && (options.actionHref || options.onAction)) {
      const action = document.createElement(options.actionHref ? 'a' : 'button');
      action.className = 'toast__action link-btn';
      action.textContent = options.actionText;
      if (options.actionHref) action.href = options.actionHref;
      else action.type = 'button';
      action.addEventListener('click', () => {
        if (options.onAction) options.onAction();
        close();
      });
      body.appendChild(action);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast__close';
    closeBtn.setAttribute('aria-label', 'Zavřít hlášku');
    closeBtn.textContent = '×';

    toast.append(body, closeBtn);
    region.appendChild(toast);

    let timer;
    function close() {
      clearTimeout(timer);
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 260);
    }
    const start = () => { timer = setTimeout(close, options.duration || (type === 'error' ? 9000 : 6000)); };
    closeBtn.addEventListener('click', close);
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', start);
    toast.addEventListener('focusin', () => clearTimeout(timer));
    start();
  };
  if (document.body) show();
  else document.addEventListener('DOMContentLoaded', show, { once: true });
}

/** Hláška, která se zobrazí až na další stránce (např. po odhlášení) */
const setFlash = (message, type = 'success') => storage.set(KEYS.flash, { message, type }, 'session');
function showFlash() {
  const flash = storage.get(KEYS.flash, null, 'session');
  if (flash && flash.message) {
    storage.remove(KEYS.flash, 'session');
    notify(flash.message, flash.type);
  }
}

/** Otevře <dialog>; starší prohlížeč bez podpory dostane alespoň atribut open */
function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
}
function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}
function setupDialogs() {
  $$('dialog').forEach((dialog) => {
    // klik na ztmavené pozadí zavře okno
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
    $$('[data-close-dialog]', dialog).forEach((btn) => btn.addEventListener('click', () => closeDialog(dialog)));
  });
}

/* 3. A/B test a měření -------------------------------------------------------- */
/* Varianta se přidělí náhodně při první návštěvě a uloží do localStorage,
   aby návštěvník viděl pořád stejnou verzi. Pro prezentaci lze variantu
   vynutit parametrem v adrese: ?varianta=A nebo ?varianta=B */
const AB = (() => {
  const tests = ['home', 'detail'];
  const assigned = storage.get(KEYS.ab, {}) || {};
  const fresh = [];
  tests.forEach((test) => {
    if (assigned[test] !== 'A' && assigned[test] !== 'B') {
      assigned[test] = Math.random() < 0.5 ? 'A' : 'B';
      fresh.push(test);
    }
  });
  const pageTest = ROOT.dataset.abTest;
  const forced = (new URLSearchParams(window.location.search).get('varianta') || '').toUpperCase();
  if (pageTest && (forced === 'A' || forced === 'B')) assigned[pageTest] = forced;
  storage.set(KEYS.ab, assigned);
  ROOT.dataset.abHome = assigned.home;
  ROOT.dataset.abDetail = assigned.detail;
  return {
    variant: (test) => assigned[test],
    pageVariant: () => (pageTest ? assigned[pageTest] : null),
    pageTest,
    fresh
  };
})();

const Analytics = {
  hasConsent() {
    return storage.get(KEYS.consent) === 'all';
  },
  gaConfigured() {
    return /^G-[A-Z0-9]{6,}$/.test(CONFIG.GA_MEASUREMENT_ID) && !/X{6,}/.test(CONFIG.GA_MEASUREMENT_ID);
  },
  /** Načte GA4 až po souhlasu s analytickými cookies */
  load() {
    if (!this.hasConsent() || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    if (!this.gaConfigured()) {
      console.info('[měření] GA4 není nastavené (CONFIG.GA_MEASUREMENT_ID) – události se ukládají jen do window.dataLayer.');
      return;
    }
    window.gtag('config', CONFIG.GA_MEASUREMENT_ID, { anonymize_ip: true });
    window.gtag('set', 'user_properties', { ab_home: AB.variant('home'), ab_detail: AB.variant('detail') });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(CONFIG.GA_MEASUREMENT_ID)}`;
    script.onerror = () => console.warn('[měření] Skript Google Analytics se nepodařilo načíst (blokátor reklam nebo offline).');
    document.head.appendChild(script);
  },
  /** Zaznamená událost – bez souhlasu se nic neodesílá */
  track(name, params = {}) {
    const data = { ...params, ab_home: AB.variant('home'), ab_detail: AB.variant('detail') };
    if (!this.hasConsent()) {
      console.info(`[měření] ${name} (neodesláno – chybí souhlas s cookies)`, data);
      return;
    }
    this.load();
    window.gtag('event', name, data);
    console.info(`[měření] ${name}`, data);
  }
};

/* 4. Uživatelé a přihlášení --------------------------------------------------- */
/** Jednoduchý hash hesla (cyrb53) – jen aby heslo neleželo v úložišti v čitelné podobě */
function hashPassword(text) {
  let h1 = 0xdeadbeef ^ 31;
  let h2 = 0x41c6ce57 ^ 31;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

const Auth = {
  users() {
    const users = storage.get(KEYS.users, []);
    return Array.isArray(users) ? users : [];
  },
  saveUsers(users) {
    storage.set(KEYS.users, users);
  },
  /** Při první návštěvě vloží ukázkový účet z wireframu */
  seed() {
    const users = this.users();
    if (!users.some((u) => u.id === DEMO_USER.id)) {
      const { heslo, ...rest } = DEMO_USER;
      users.push({ ...rest, hash: hashPassword(heslo), vytvoreno: new Date().toISOString() });
      this.saveUsers(users);
    }
  },
  session() {
    return storage.get(KEYS.session, null, 'session') || storage.get(KEYS.session, null);
  },
  current() {
    const session = this.session();
    if (!session) return null;
    const user = this.users().find((u) => u.id === session.userId);
    if (!user) {
      this.logout(); // účet mezitím smazán
      return null;
    }
    return user;
  },
  login(identifier, password, remember) {
    const id = normalize(identifier);
    const user = this.users().find((u) => normalize(u.email) === id || normalize(u.jmeno) === id);
    if (!user || user.hash !== hashPassword(password)) {
      return { ok: false, error: 'Jméno, e-mail nebo heslo nesedí. Zkontrolujte je prosím a zkuste to znovu.' };
    }
    this.startSession(user.id, remember);
    return { ok: true, user };
  },
  startSession(userId, remember) {
    storage.remove(KEYS.session);
    storage.remove(KEYS.session, 'session');
    storage.set(KEYS.session, { userId, since: Date.now() }, remember ? 'local' : 'session');
  },
  logout() {
    storage.remove(KEYS.session);
    storage.remove(KEYS.session, 'session');
  },
  register(data) {
    const users = this.users();
    if (users.some((u) => normalize(u.email) === normalize(data.email))) {
      return { ok: false, field: 'reg-email', error: 'Účet s tímto e-mailem už existuje. Zkuste se prosím přihlásit.' };
    }
    const user = {
      id: `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      jmeno: data.jmeno.trim(),
      prijmeni: data.prijmeni.trim(),
      email: data.email.trim(),
      adresa: data.adresa.trim(),
      hash: hashPassword(data.heslo),
      body: 0,
      oblibene: [],
      vytvoreno: new Date().toISOString()
    };
    users.push(user);
    this.saveUsers(users);
    return { ok: true, user };
  },
  update(user) {
    const users = this.users().map((u) => (u.id === user.id ? user : u));
    this.saveUsers(users);
  },
  remove(userId) {
    this.saveUsers(this.users().filter((u) => u.id !== userId));
    this.logout();
  }
};

/* 5. Košík a výpočet ceny ------------------------------------------------------ */
const Cart = {
  /** Vrátí položky košíku; neplatné (např. po změně sortimentu) vyřadí */
  items() {
    const raw = storage.get(KEYS.cart, []);
    const list = Array.isArray(raw) ? raw : [];
    const valid = list.filter((it) => it && findProduct(it.slug) && CONFIG.GRAMS.includes(Number(it.grams))
      && Number.isInteger(it.qty) && it.qty >= 1 && it.qty <= CONFIG.MAX_QTY);
    if (valid.length !== list.length) {
      storage.set(KEYS.cart, valid);
      notify('Některé položky v košíku už nejsou dostupné, proto jsme je odebrali.', 'info');
    }
    return valid;
  },
  save(items) {
    storage.set(KEYS.cart, items);
    updateHeaderCart(true);
  },
  add(slug, grams, qty = 1) {
    const product = findProduct(slug);
    grams = Number(grams);
    if (!product || !CONFIG.GRAMS.includes(grams)) {
      return { ok: false, error: 'Tuto kávu se nepodařilo přidat do košíku. Obnovte prosím stránku a zkuste to znovu.' };
    }
    const items = this.items();
    const existing = items.find((it) => it.slug === slug && it.grams === grams);
    let capped = false;
    if (existing) {
      capped = existing.qty + qty > CONFIG.MAX_QTY;
      existing.qty = Math.min(existing.qty + qty, CONFIG.MAX_QTY);
    } else {
      items.push({ slug, grams, qty });
    }
    this.save(items);
    return { ok: true, capped };
  },
  setQty(index, qty) {
    const items = this.items();
    if (!items[index]) return;
    items[index].qty = Math.max(1, Math.min(CONFIG.MAX_QTY, qty));
    this.save(items);
  },
  remove(index) {
    const items = this.items();
    const [removed] = items.splice(index, 1);
    this.save(items);
    return removed;
  },
  restore(item, index) {
    const items = this.items();
    items.splice(Math.min(index, items.length), 0, item);
    this.save(items);
  },
  clear() {
    this.save([]);
  },
  count() {
    return this.items().reduce((sum, it) => sum + it.qty, 0);
  },
  goodsTotal() {
    return this.items().reduce((sum, it) => sum + unitPrice(findProduct(it.slug), it.grams) * it.qty, 0);
  },
  /** Kompletní výpočet objednávky */
  totals({ shippingId = null, paymentId = null, usePoints = false, user = null } = {}) {
    const lines = this.items().map((it) => {
      const product = findProduct(it.slug);
      const unit = unitPrice(product, it.grams);
      const total = unit * it.qty;
      return { ...it, product, unit, total, vat: round2(total - withoutVat(total, CONFIG.VAT_GOODS)) };
    });
    const subtotal = lines.reduce((sum, l) => sum + l.total, 0);
    const shipping = SHIPPING.find((s) => s.id === shippingId) || null;
    const payment = PAYMENT.find((p) => p.id === paymentId) || null;
    const shippingPrice = shipping ? shipping.price : 0;
    const paymentPrice = payment ? payment.price : 0;

    let discount = 0;
    let pointsUsed = 0;
    if (usePoints && user && user.body > 0) {
      discount = Math.min(user.body * CONFIG.POINT_VALUE, subtotal);
      pointsUsed = Math.ceil(discount / CONFIG.POINT_VALUE);
    }
    const goodsAfterDiscount = subtotal - discount;
    const total = round2(goodsAfterDiscount + shippingPrice + paymentPrice);
    const totalNoVat = round2(withoutVat(goodsAfterDiscount, CONFIG.VAT_GOODS) + withoutVat(shippingPrice + paymentPrice, CONFIG.VAT_SERVICES));
    const pointsEarned = Math.floor(goodsAfterDiscount / CONFIG.CZK_PER_POINT);

    return { lines, subtotal, shipping, payment, shippingPrice, paymentPrice, discount, pointsUsed, total, totalNoVat, pointsEarned };
  }
};

/** Vytvoří objednávku, vyprázdní košík a přesměruje na potvrzení */
function placeOrder(customer) {
  const checkout = storage.get(KEYS.checkout, {}) || {};
  const user = Auth.current();
  const totals = Cart.totals({ ...checkout, usePoints: Boolean(user && checkout.usePoints), user });
  if (!totals.lines.length) {
    notify('Košík je prázdný – objednávku nelze odeslat.', 'error');
    return false;
  }
  if (!totals.shipping || !totals.payment) {
    notify('Vyberte prosím v košíku dopravu a platbu.', 'error', { actionText: 'Zpět do košíku', actionHref: `${BASE}kosik.html` });
    return false;
  }
  const now = new Date();
  const order = {
    number: `NS${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`,
    created: now.toISOString(),
    items: totals.lines.map((l) => ({ slug: l.slug, name: l.product.name, grams: l.grams, qty: l.qty, total: l.total })),
    shipping: totals.shipping.label,
    payment: totals.payment.label,
    paymentId: totals.payment.id,
    subtotal: totals.subtotal,
    shippingPrice: totals.shippingPrice,
    paymentPrice: totals.paymentPrice,
    discount: totals.discount,
    total: totals.total,
    totalNoVat: totals.totalNoVat,
    pointsUsed: totals.pointsUsed,
    pointsEarned: totals.pointsEarned,
    loggedIn: Boolean(user),
    customer
  };
  if (user) {
    user.body = Math.max(0, (user.body || 0) - totals.pointsUsed + totals.pointsEarned);
    Auth.update(user);
  }
  storage.set(KEYS.order, order);
  storage.remove(KEYS.checkout);
  Cart.clear();
  Analytics.track('purchase', { transaction_id: order.number, value: order.total, currency: 'CZK', items: order.items.length });
  window.location.href = `${BASE}potvrzeni.html`;
  return true;
}

/* 6. Hlavička, vyhledávání, cookie lišta --------------------------------------- */
function updateHeaderCart(bump = false) {
  const total = Cart.goodsTotal();
  const count = Cart.count();
  $$('[data-cart-total]').forEach((el) => { el.textContent = money(total, false); });
  $$('.cart-link').forEach((link) => {
    link.setAttribute('aria-label', count ? `Košík: ${count} ks za ${money(total, false)}` : 'Košík je prázdný');
    if (bump) {
      link.classList.remove('is-bumped');
      void link.offsetWidth; // restart animace
      link.classList.add('is-bumped');
    }
  });
}

function initHeader() {
  const header = $('.site-header');
  if (!header) return;

  // mobilní menu
  const toggle = $('.menu-toggle', header);
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = header.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('.sr-only').textContent = open ? 'Zavřít menu' : 'Menu';
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.classList.contains('is-open')) {
        header.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  // odkaz na účet podle stavu přihlášení
  const user = Auth.current();
  $$('[data-account-link]').forEach((link) => {
    const label = $('[data-account-label]', link);
    if (user) {
      link.href = `${BASE}ucet.html`;
      link.classList.add('is-logged-in');
      if (label) label.textContent = `Můj účet (${user.jmeno})`;
      link.title = `Přihlášen/a: ${user.jmeno} ${user.prijmeni}`;
    } else {
      link.title = 'Přihlásit se';
    }
  });

  updateHeaderCart();

  // vyhledávání – prázdný nebo příliš krátký dotaz
  $$('.search').forEach((form) => {
    const input = $('.search__input', form);
    const error = $('.search__error', form);
    const params = new URLSearchParams(window.location.search);
    if (params.get('hledat')) input.value = params.get('hledat');

    const hide = () => {
      form.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      error.hidden = true;
    };
    form.addEventListener('submit', (event) => {
      const query = input.value.trim();
      let msg = '';
      if (!query) msg = 'Napište prosím, jakou kávu hledáte – třeba „Etiopie“ nebo „espresso“.';
      else if (query.length < 2) msg = 'Zadejte prosím aspoň 2 znaky.';
      if (msg) {
        event.preventDefault();
        error.textContent = msg;
        error.hidden = false;
        form.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
        input.focus();
      } else {
        input.value = query;
      }
    });
    input.addEventListener('input', hide);
    input.addEventListener('blur', () => setTimeout(hide, 150));
  });

  // měření A/B testu úvodní stránky: kliky na tlačítka a položky menu
  if (AB.pageTest === 'home') {
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link) return;
      const href = link.getAttribute('href');
      let target = null;
      if (href.includes('kava/')) target = 'katalog';
      else if (href.includes('kavarna.html')) target = 'kavarna';
      if (target) {
        Analytics.track('home_navigation', {
          variant: AB.variant('home'),
          target,
          source: link.dataset.track || (link.closest('.main-nav') ? 'menu' : 'odkaz')
        });
      }
    });
  }
}

function initCookieBar() {
  const bar = $('#cookie-bar');
  if (!bar) return;
  const consent = storage.get(KEYS.consent);
  if (!consent) bar.hidden = false;
  else Analytics.load();

  $$('[data-consent]', bar).forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.consent === 'all' ? 'all' : 'necessary';
      storage.set(KEYS.consent, value);
      bar.hidden = true;
      if (value === 'all') {
        Analytics.load();
        Analytics.track('consent_granted', { page: window.location.pathname });
        trackPageView();
      }
      notify(value === 'all' ? 'Děkujeme, analytické cookies jsou povolené.' : 'Rozumíme, používáme jen nezbytné cookies.', 'success');
    });
  });
  $$('[data-cookie-settings]').forEach((btn) => {
    btn.addEventListener('click', () => {
      bar.hidden = false;
      const first = $('button', bar);
      if (first) first.focus();
    });
  });
}

/** Zobrazení stránky s testem – hlavní událost pro vyhodnocení A/B */
function trackPageView() {
  if (AB.pageTest === 'home') {
    Analytics.track('home_view', { variant: AB.variant('home') });
  } else if (AB.pageTest === 'detail') {
    const box = $('[data-product]');
    Analytics.track('detail_view', { variant: AB.variant('detail'), product: box ? box.dataset.product : null });
  }
}

/* 7. Validace formulářů ---------------------------------------------------------- */
/* Hlášky stručně popíšou problém a nabídnou řešení. U pole se ukážou až poté,
   co chyba nastala: formát po opuštění pole, povinná pole po odeslání. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[\p{L}][\p{L}' .-]*$/u;

function fieldLabel(field) {
  return field.dataset.label || (field.labels && field.labels[0] ? field.labels[0].textContent.trim().toLowerCase() : 'toto pole');
}

/** Vrátí text chyby, nebo prázdný řetězec, když je pole v pořádku */
function validateField(field) {
  const value = field.type === 'checkbox' ? field.checked : field.value.trim();

  if (field.type === 'radio') {
    const group = $$(`input[name="${field.name}"]`, field.form || document);
    if (field.required && !group.some((r) => r.checked)) {
      return field.dataset.msgRequired || 'Vyberte prosím jednu z možností.';
    }
    return '';
  }
  if (field.type === 'checkbox') {
    if (field.required && !value) return field.dataset.msgRequired || 'Pro pokračování je potřeba souhlasit s obchodními podmínkami.';
    return '';
  }
  if (field.required && !value) {
    return field.dataset.msgRequired || `Vyplňte prosím ${fieldLabel(field)}.`;
  }
  if (!value) return '';
  if (field.type === 'email' && !EMAIL_RE.test(value)) {
    return 'Zkontrolujte prosím e-mail – chybí v něm zavináč nebo doména.';
  }
  if (field.dataset.rule === 'name' && !NAME_RE.test(value)) {
    return 'Použijte prosím jen písmena, mezeru nebo spojovník.';
  }
  if (field.minLength > 0 && value.length < field.minLength) {
    return field.dataset.msgShort || `Zadejte prosím alespoň ${field.minLength} znaků.`;
  }
  if (field.dataset.rule === 'password' && !(/\d/.test(value) && /\p{L}/u.test(value))) {
    return 'Heslo musí obsahovat písmena i alespoň jednu číslici.';
  }
  if (field.dataset.rule === 'address' && !/\d/.test(value)) {
    return 'Doplňte prosím číslo domu, ať zásilka dorazí na správné místo.';
  }
  if (field.dataset.match) {
    const other = document.getElementById(field.dataset.match);
    if (other && other.value !== field.value) return 'Hesla se neshodují. Zadejte je prosím znovu.';
  }
  return '';
}

function errorHost(field) {
  if (field.type === 'radio') return field.closest('[data-group]') || field.parentElement;
  return field.closest('.field, .check-field, [data-group]') || field.parentElement;
}

function showFieldError(field, message) {
  const host = errorHost(field);
  const groupName = field.type === 'radio' ? field.name : null;
  const errId = `${groupName || field.id}-error`;
  let err = document.getElementById(errId);
  if (!err) {
    err = document.createElement('p');
    err.id = errId;
    err.className = host.matches('[data-group]') ? 'group-error' : 'field__error';
    const slot = host.querySelector('[data-error-slot]');
    if (slot) slot.appendChild(err);
    else host.appendChild(err);
  }
  err.textContent = message;
  host.classList.add('is-invalid');
  const targets = groupName ? $$(`input[name="${groupName}"]`, field.form || document) : [field];
  targets.forEach((el) => {
    el.setAttribute('aria-invalid', 'true');
    const described = (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    if (!described.includes(errId)) described.push(errId);
    el.setAttribute('aria-describedby', described.join(' '));
  });
}

function clearFieldError(field) {
  const host = errorHost(field);
  const groupName = field.type === 'radio' ? field.name : null;
  const errId = `${groupName || field.id}-error`;
  const err = document.getElementById(errId);
  if (err) err.textContent = '';
  host.classList.remove('is-invalid');
  const targets = groupName ? $$(`input[name="${groupName}"]`, field.form || document) : [field];
  targets.forEach((el) => el.removeAttribute('aria-invalid'));
}

function checkField(field) {
  const message = validateField(field);
  if (message) showFieldError(field, message);
  else clearFieldError(field);
  return !message;
}

function showFormAlert(form, messages, type = 'error') {
  let alert = $('.form-alert', form);
  if (!alert) {
    alert = document.createElement('div');
    alert.className = 'form-alert';
    alert.tabIndex = -1;
    form.prepend(alert);
  }
  alert.classList.toggle('form-alert--success', type === 'success');
  alert.setAttribute('role', type === 'error' ? 'alert' : 'status');
  alert.innerHTML = (Array.isArray(messages) ? messages : [messages]).map((m) => `<p>${escapeHtml(m)}</p>`).join('');
  alert.hidden = false;
  return alert;
}
function hideFormAlert(form) {
  const alert = $('.form-alert', form);
  if (alert) alert.hidden = true;
}

/**
 * Připojí validaci k formuláři. onValid(form) se zavolá jen pro správně
 * vyplněný formulář; může vrátit false, pokud selže (např. špatné heslo).
 */
function attachValidation(form, onValid) {
  if (!form) return;
  form.noValidate = true;
  const fields = $$('input:not([type="hidden"]), textarea, select', form).filter((f) => !f.disabled);

  fields.forEach((field) => {
    const event = field.type === 'checkbox' || field.type === 'radio' ? 'change' : 'blur';
    field.addEventListener(event, () => {
      // formát kontrolujeme po opuštění pole, prázdné povinné pole až po odeslání
      if (field.type === 'checkbox' || field.type === 'radio' || field.value.trim() !== '' || form.dataset.submitted) checkField(field);
      if (field.id && form.querySelector(`[data-match="${field.id}"]`)) {
        const twin = form.querySelector(`[data-match="${field.id}"]`);
        if (twin.value) checkField(twin);
      }
    });
    field.addEventListener('input', () => {
      if (errorHost(field).classList.contains('is-invalid')) checkField(field);
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    form.dataset.submitted = 'true';
    hideFormAlert(form);
    const checked = new Set();
    const invalid = [];
    fields.forEach((field) => {
      const key = field.type === 'radio' ? `radio:${field.name}` : field;
      if (checked.has(key)) return;
      checked.add(key);
      if (!checkField(field)) invalid.push(field);
    });
    if (invalid.length) {
      const count = invalid.length;
      showFormAlert(form, count === 1
        ? 'Formulář obsahuje 1 chybu. Opravte ji prosím a odešlete formulář znovu.'
        : `Formulář obsahuje ${count} ${count < 5 ? 'chyby' : 'chyb'}. Opravte je prosím a odešlete formulář znovu.`);
      invalid[0].focus();
      return;
    }
    onValid(form);
  });
}

const formValue = (form, name) => {
  const el = form.elements[name];
  return el ? String(el.value).trim() : '';
};

/* 8. Stránky -------------------------------------------------------------------- */

/* --- Oblíbené (srdíčko na kartě a v detailu) --- */
function initFavorites() {
  const buttons = $$('[data-fav]');
  if (!buttons.length) return;
  const refresh = () => {
    const user = Auth.current();
    const favs = user ? user.oblibene || [] : [];
    buttons.forEach((btn) => {
      const on = favs.includes(btn.dataset.fav);
      const product = findProduct(btn.dataset.fav);
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', `${on ? 'Odebrat z oblíbených' : 'Přidat mezi oblíbené'}: ${product ? product.name : ''}`);
    });
  };
  refresh();
  buttons.forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const user = Auth.current();
      const product = findProduct(btn.dataset.fav);
      if (!user) {
        notify('Oblíbenou kávu si můžete uložit po přihlášení ke svému účtu.', 'info', {
          actionText: 'Přihlásit se',
          actionHref: `${BASE}prihlaseni.html?zpet=${encodeURIComponent(window.location.pathname.split('/').slice(BASE ? -2 : -1).join('/'))}`
        });
        return;
      }
      const favs = new Set(user.oblibene || []);
      const adding = !favs.has(btn.dataset.fav);
      if (adding) favs.add(btn.dataset.fav);
      else favs.delete(btn.dataset.fav);
      user.oblibene = Array.from(favs);
      Auth.update(user);
      refresh();
      notify(adding ? `${product.name} je mezi vašimi oblíbenými kávami.` : `${product.name} jsme odebrali z oblíbených.`, 'success');
    });
  });
}

/* --- Katalog: řazení, filtr pražení, vyhledávání --- */
function initCatalog() {
  const grid = $('#product-grid');
  if (!grid) return;
  const form = $('#catalog-filters');
  const cards = $$('.product-card', grid);
  const status = $('#catalog-status');
  const empty = $('#catalog-empty');
  const searchInfo = $('#catalog-search');
  const resetButtons = $$('[data-reset-filters]');
  const params = new URLSearchParams(window.location.search);
  let query = (params.get('hledat') || '').trim().slice(0, 60);

  const sortValues = ['nejprodavanejsi', 'cena-vzestupne', 'cena-sestupne'];
  const roastValues = ['tmave', 'svetle'];
  const initialSort = params.get('razeni');
  const initialRoast = params.get('prazeni');
  if (sortValues.includes(initialSort)) form.elements.razeni.value = initialSort;
  if (roastValues.includes(initialRoast)) form.elements.prazeni.value = initialRoast;
  if ((initialSort && !sortValues.includes(initialSort)) || (initialRoast && !roastValues.includes(initialRoast))) {
    notify('Odkaz obsahoval neplatné řazení nebo filtr, zobrazujeme celou nabídku.', 'info');
  }

  const apply = () => {
    const sort = form.elements.razeni.value || 'nejprodavanejsi';
    const roast = form.elements.prazeni.value || '';
    const q = normalize(query);

    const visible = cards.filter((card) => {
      const okRoast = !roast || card.dataset.roast === roast;
      const okQuery = !q || q.split(/\s+/).every((word) => card.dataset.search.includes(word));
      card.hidden = !(okRoast && okQuery);
      return !card.hidden;
    });

    const sorted = cards.slice().sort((a, b) => {
      if (sort === 'cena-vzestupne') return a.dataset.price - b.dataset.price || a.dataset.rank - b.dataset.rank;
      if (sort === 'cena-sestupne') return b.dataset.price - a.dataset.price || a.dataset.rank - b.dataset.rank;
      return a.dataset.rank - b.dataset.rank;
    });
    sorted.forEach((card) => grid.appendChild(card));

    const filtered = Boolean(roast || q);
    resetButtons.forEach((btn) => { btn.hidden = !filtered; });
    empty.hidden = visible.length > 0;
    grid.hidden = visible.length === 0;
    status.innerHTML = visible.length
      ? `Zobrazeno <strong>${visible.length}</strong> z ${cards.length} káv`
      : 'Žádná káva neodpovídá filtrům.';
    if (searchInfo) {
      searchInfo.hidden = !q;
      const term = $('[data-search-term]', searchInfo);
      if (term) term.textContent = query;
    }

    // aktuální volby do adresy (lze sdílet odkaz), bez nového záznamu v historii
    const url = new URL(window.location.href);
    url.search = '';
    if (sort !== 'nejprodavanejsi') url.searchParams.set('razeni', sort);
    if (roast) url.searchParams.set('prazeni', roast);
    if (query) url.searchParams.set('hledat', query);
    try { window.history.replaceState(null, '', url); } catch (err) { /* file:// v některých prohlížečích */ }
  };

  form.addEventListener('change', apply);
  form.addEventListener('submit', (event) => event.preventDefault());
  resetButtons.forEach((btn) => btn.addEventListener('click', () => {
    form.elements.prazeni.forEach((r) => { r.checked = false; });
    query = '';
    $$('.search__input').forEach((input) => { input.value = ''; });
    apply();
    status.focus();
  }));
  apply();
}

/* --- Detail produktu: galerie, gramáž, cena, vložení do košíku --- */
function initProductDetail() {
  const box = $('[data-product]');
  if (!box) return;
  const product = findProduct(box.dataset.product);
  if (!product) {
    notify('Tuto kávu jsme v nabídce nenašli. Vyberte si prosím jinou v katalogu.', 'error', { actionText: 'Do katalogu', actionHref: `${BASE}kava/index.html` });
    return;
  }

  // galerie
  const main = $('#gallery-main');
  $$('.gallery-thumb').forEach((thumb) => {
    thumb.addEventListener('click', () => {
      main.src = thumb.dataset.full;
      main.alt = thumb.dataset.alt;
      $$('.gallery-thumb').forEach((t) => t.removeAttribute('aria-current'));
      thumb.setAttribute('aria-current', 'true');
    });
  });

  const dialog = $('#added-dialog');

  $$('[data-add-form]').forEach((form) => {
    const decimals = form.dataset.decimals !== 'false';
    const update = () => {
      const grams = Number(form.elements.grams.value) || 1000;
      const price = unitPrice(product, grams);
      $$('[data-price-out]', form).forEach((el) => { el.textContent = money(price, decimals); });
      $$('[data-price-novat]', form).forEach((el) => { el.textContent = money(withoutVat(price, CONFIG.VAT_GOODS), decimals); });
    };
    form.addEventListener('change', update);
    update();

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const grams = Number(form.elements.grams.value);
      if (!CONFIG.GRAMS.includes(grams)) {
        notify('Vyberte prosím gramáž balení.', 'error');
        return;
      }
      const result = Cart.add(product.slug, grams, 1);
      if (!result.ok) {
        notify(result.error, 'error');
        return;
      }
      if (result.capped) notify(`Jednu kávu lze objednat nejvýše ${CONFIG.MAX_QTY}×. Potřebujete víc? Napište nám na eshop@kavarnaseslost.cz.`, 'info');
      const price = unitPrice(product, grams);
      Analytics.track('add_to_cart', { variant: AB.variant('detail'), product: product.slug, grams, value: price, currency: 'CZK' });

      if (dialog) {
        $('[data-added-grams]', dialog).textContent = gramsLabel(grams);
        $('[data-added-price]', dialog).textContent = money(price);
        $('[data-added-novat]', dialog).textContent = money(withoutVat(price, CONFIG.VAT_GOODS));
        openDialog(dialog);
      } else {
        notify(`${product.name} (${gramsLabel(grams)}) je v košíku.`, 'success', { actionText: 'Do košíku', actionHref: `${BASE}kosik.html` });
      }
    });
  });
}

/* --- Košík --- */
function initCart() {
  const page = $('#cart-page');
  if (!page) return;
  const layout = $('#cart-layout');
  const empty = $('#cart-empty');
  const tbody = $('#cart-body');
  const continueBtn = $('#cart-continue');
  const pointsRow = $('#points-row');
  const pointsInput = $('#use-points');
  const loginPrompt = $('#cart-login');
  const checkout = storage.get(KEYS.checkout, {}) || {};
  const user = Auth.current();

  // obnovení dříve zvolené dopravy a platby
  if (checkout.shippingId) {
    const radio = page.querySelector(`input[name="doprava"][value="${checkout.shippingId}"]`);
    if (radio) radio.checked = true;
  }
  if (checkout.paymentId) {
    const radio = page.querySelector(`input[name="platba"][value="${checkout.paymentId}"]`);
    if (radio) radio.checked = true;
  }

  if (user) {
    loginPrompt.hidden = true;
    pointsRow.hidden = false;
    $('#points-available').textContent = `${user.body} ${pointsWord(user.body)}`;
    if (!user.body) {
      pointsInput.disabled = true;
      pointsRow.classList.add('is-disabled');
      pointsRow.title = 'Zatím nemáte žádné body – získáte je s touto objednávkou.';
    } else {
      pointsInput.checked = Boolean(checkout.usePoints);
    }
    continueBtn.textContent = 'Objednávka zavazující k platbě';
    continueBtn.classList.add('is-final');
    $('#cart-legal').hidden = false;
  } else {
    loginPrompt.hidden = false;
    pointsRow.hidden = true;
  }

  const getState = () => ({
    shippingId: (page.querySelector('input[name="doprava"]:checked') || {}).value || null,
    paymentId: (page.querySelector('input[name="platba"]:checked') || {}).value || null,
    usePoints: Boolean(user && pointsInput.checked)
  });

  const render = () => {
    const state = getState();
    const t = Cart.totals({ ...state, user });
    if (!t.lines.length) {
      layout.hidden = true;
      empty.hidden = false;
      return;
    }
    layout.hidden = false;
    empty.hidden = true;

    tbody.innerHTML = t.lines.map((line, index) => `
      <tr>
        <td class="col-img"><img src="${productImg(line.slug)}" alt="" width="94" height="110" loading="lazy"></td>
        <td class="col-info">
          <p class="cart-item__name"><a href="${productUrl(line.slug)}">${escapeHtml(line.product.name)}</a></p>
          <p class="cart-item__desc">${escapeHtml(line.product.country)}, ${line.product.roast} pražení · ${gramsLabel(line.grams)} · ${money(line.unit, false)}/ks</p>
          <button class="link-btn cart-item__remove" type="button" data-remove="${index}">Odebrat<span class="sr-only"> ${escapeHtml(line.product.name)} z košíku</span></button>
        </td>
        <td class="col-qty">
          <div class="qty" role="group" aria-label="Množství – ${escapeHtml(line.product.name)}">
            <button type="button" data-qty="${index}" data-step="-1" aria-label="Ubrat jeden kus" ${line.qty <= 1 ? 'disabled' : ''}>−</button>
            <output aria-live="polite">${line.qty}</output>
            <button type="button" data-qty="${index}" data-step="1" aria-label="Přidat jeden kus" ${line.qty >= CONFIG.MAX_QTY ? 'disabled' : ''}>+</button>
          </div>
        </td>
        <td class="col-vat cart-money">${money(line.vat)}</td>
        <td class="col-total cart-money">${money(line.total)}</td>
      </tr>`).join('');

    $('#sum-subtotal').textContent = money(t.subtotal);
    $('#sum-shipping').textContent = t.shipping ? money(t.shippingPrice + t.paymentPrice) : '—';
    $('#sum-discount').textContent = t.discount ? `−${money(t.discount)}` : money(0);
    $('#sum-total').textContent = money(t.total);
    $('#sum-novat').textContent = money(t.totalNoVat);
    $('#points-earned').textContent = `${t.pointsEarned} ${pointsWord(t.pointsEarned)}`;
    storage.set(KEYS.checkout, state);
  };

  tbody.addEventListener('click', (event) => {
    const qtyBtn = event.target.closest('[data-qty]');
    const removeBtn = event.target.closest('[data-remove]');
    if (qtyBtn) {
      const index = Number(qtyBtn.dataset.qty);
      const item = Cart.items()[index];
      if (!item) return;
      const next = item.qty + Number(qtyBtn.dataset.step);
      if (next > CONFIG.MAX_QTY) {
        notify(`Jednu kávu lze objednat nejvýše ${CONFIG.MAX_QTY}×.`, 'info');
        return;
      }
      Cart.setQty(index, next);
      render();
      const again = tbody.querySelector(`[data-qty="${index}"][data-step="${qtyBtn.dataset.step}"]`);
      if (again && !again.disabled) again.focus();
      else if (again) tbody.querySelector(`[data-qty="${index}"]:not([disabled])`)?.focus();
    }
    if (removeBtn) {
      const index = Number(removeBtn.dataset.remove);
      const removed = Cart.remove(index);
      render();
      if (removed) {
        const product = findProduct(removed.slug);
        notify(`${product.name} (${gramsLabel(removed.grams)}) jsme z košíku odebrali.`, 'info', {
          actionText: 'Vrátit zpět',
          onAction: () => { Cart.restore(removed, index); render(); }
        });
      }
      const focusTarget = tbody.querySelector('[data-remove]') || $('#cart-empty a');
      if (focusTarget) focusTarget.focus();
    }
  });

  page.addEventListener('change', (event) => {
    if (event.target.name === 'doprava' || event.target.name === 'platba') {
      clearGroupError(event.target.name);
    }
    render();
  });

  continueBtn.addEventListener('click', () => {
    const state = getState();
    let firstInvalid = null;
    if (!state.shippingId) {
      showGroupError('doprava', 'Vyberte prosím, jak vám máme kávu poslat.');
      firstInvalid = firstInvalid || page.querySelector('input[name="doprava"]');
    }
    if (!state.paymentId) {
      showGroupError('platba', 'Vyberte prosím způsob platby.');
      firstInvalid = firstInvalid || page.querySelector('input[name="platba"]');
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    if (!Cart.items().length) {
      render();
      return;
    }
    storage.set(KEYS.checkout, state);
    if (user) {
      placeOrder({ jmeno: user.jmeno, prijmeni: user.prijmeni, email: user.email, adresa: user.adresa });
    } else {
      window.location.href = `${BASE}doruceni.html`;
    }
  });

  function showGroupError(name, message) {
    const group = page.querySelector(`[data-group="${name}"]`);
    const first = page.querySelector(`input[name="${name}"]`);
    if (group && first) showFieldError(first, message);
  }
  function clearGroupError(name) {
    const first = page.querySelector(`input[name="${name}"]`);
    if (first) clearFieldError(first);
  }

  render();
}

/* --- Údaje k doručení (jen nepřihlášený zákazník) --- */
function initDelivery() {
  const form = $('#delivery-form');
  if (!form) return;
  const blocked = $('#delivery-blocked');
  const checkout = storage.get(KEYS.checkout, {}) || {};
  const user = Auth.current();
  const totals = Cart.totals({ ...checkout, usePoints: Boolean(user && checkout.usePoints), user });

  let problem = '';
  if (!totals.lines.length) problem = 'empty';
  else if (!totals.shipping || !totals.payment) problem = 'checkout';
  if (problem) {
    form.hidden = true;
    blocked.hidden = false;
    $(`[data-problem="${problem}"]`, blocked).hidden = false;
    return;
  }

  // předvyplnění (přihlášený uživatel nebo dříve zadané údaje)
  const saved = user
    ? { jmeno: user.jmeno, prijmeni: user.prijmeni, email: user.email, adresa: user.adresa }
    : storage.get(KEYS.guest, {}) || {};
  ['jmeno', 'prijmeni', 'email', 'adresa'].forEach((name) => {
    if (saved[name] && form.elements[name]) form.elements[name].value = saved[name];
  });

  $('#delivery-total').textContent = money(totals.total);
  $('#delivery-method').textContent = `${totals.shipping.label}, ${totals.payment.label.toLowerCase()}`;

  attachValidation(form, () => {
    const customer = {
      jmeno: formValue(form, 'jmeno'),
      prijmeni: formValue(form, 'prijmeni'),
      email: formValue(form, 'email'),
      adresa: formValue(form, 'adresa')
    };
    storage.set(KEYS.guest, customer);
    placeOrder(customer);
  });
}

/* --- Potvrzení objednávky --- */
function initConfirmation() {
  const box = $('#order-confirmation');
  if (!box) return;
  const order = storage.get(KEYS.order, null);
  if (!order || !Array.isArray(order.items)) {
    box.hidden = true;
    $('#no-order').hidden = false;
    return;
  }
  $('#order-number').textContent = order.number;
  $('#order-email').textContent = order.customer && order.customer.email ? order.customer.email : 'váš e-mail';
  $('#order-items').innerHTML = order.items.map((it) => `
    <li><span>${it.qty}× ${escapeHtml(it.name)} (${gramsLabel(it.grams)})</span><span>${money(it.total)}</span></li>`).join('');
  $('#order-shipping').textContent = `${order.shipping}, ${order.payment.toLowerCase()}`;
  $('#order-shipping-price').textContent = money(order.shippingPrice + order.paymentPrice);
  $('#order-discount-row').hidden = !order.discount;
  $('#order-discount').hidden = !order.discount;
  $('#order-discount').textContent = `−${money(order.discount)}`;
  $('#order-total').textContent = money(order.total);
  const points = $('#order-points');
  points.textContent = order.loggedIn
    ? `Za objednávku jsme vám připsali ${order.pointsEarned} ${pointsWord(order.pointsEarned)}.`
    : `Kdybyste byli přihlášeni, získali byste za tuto objednávku ${order.pointsEarned} ${pointsWord(order.pointsEarned)}. Příště to stihněte!`;
  $('#order-payment-note').hidden = order.paymentId !== 'karta';
}

/* --- Přihlášení a registrace --- */
function initAuthPage() {
  const loginForm = $('#login-form');
  const registerForm = $('#register-form');
  if (!loginForm && !registerForm) return;
  const params = new URLSearchParams(window.location.search);
  const back = safeReturnUrl(params.get('zpet'));
  const target = back ? `${BASE}${back}` : `${BASE}ucet.html`;

  const current = Auth.current();
  if (current) {
    showFormAlert(loginForm, [`Už jste přihlášeni jako ${current.jmeno} ${current.prijmeni}.`, 'Pokračujte do svého účtu, nebo se přihlaste jako někdo jiný.'], 'success');
  }
  if (params.get('zpet') && !back) console.warn('Neplatná návratová adresa byla ignorována.');

  attachValidation(loginForm, (form) => {
    const result = Auth.login(formValue(form, 'login'), form.elements.heslo.value, form.elements.zapamatovat.checked);
    if (!result.ok) {
      showFormAlert(form, result.error).focus();
      form.elements.heslo.value = '';
      form.elements.heslo.focus();
      return;
    }
    setFlash(`Přihlášení proběhlo úspěšně. Vítejte zpět v Náhodné sešlosti!`);
    window.location.href = target;
  });

  const dialog = $('#registered-dialog');
  let newUser = null;
  attachValidation(registerForm, (form) => {
    const result = Auth.register({
      jmeno: formValue(form, 'jmeno'),
      prijmeni: formValue(form, 'prijmeni'),
      email: formValue(form, 'email'),
      heslo: form.elements.heslo.value,
      adresa: formValue(form, 'adresa')
    });
    if (!result.ok) {
      const field = document.getElementById(result.field);
      showFieldError(field, result.error);
      showFormAlert(form, 'Registraci se nepodařilo dokončit – podívejte se prosím na označené pole.');
      field.focus();
      return;
    }
    newUser = result.user;
    Analytics.track('sign_up', { method: 'formular' });
    form.reset();
    delete form.dataset.submitted;
    openDialog(dialog);
  });

  const loginAfterRegister = $('#registered-login');
  if (loginAfterRegister) {
    loginAfterRegister.addEventListener('click', () => {
      if (!newUser) {
        closeDialog(dialog);
        return;
      }
      Auth.startSession(newUser.id, false);
      setFlash('Jste přihlášeni. Vítejte v komunitě Náhodné sešlosti!');
      window.location.href = target;
    });
  }
}

/* --- Uživatelský účet --- */
function initAccount() {
  const profile = $('#profile');
  if (!profile) return;
  const user = Auth.current();
  if (!user) {
    profile.hidden = true;
    $('#profile-guest').hidden = false;
    return;
  }
  profile.hidden = false;
  $('#profile-title').textContent = `Milovník kávy ${user.jmeno}`;
  $('[data-user="jmeno"]').textContent = user.jmeno;
  $('[data-user="prijmeni"]').textContent = user.prijmeni;
  $('[data-user="email"]').textContent = user.email;
  $('[data-user="adresa"]').textContent = user.adresa || '—';
  $('[data-user="body"]').textContent = `${user.body || 0}`;
  const favs = (user.oblibene || []).map(findProduct).filter(Boolean);
  $('[data-user="oblibene"]').innerHTML = favs.length
    ? `<ul class="profile__favs">${favs.map((p) => `<li><a href="${productUrl(p.slug)}">${escapeHtml(p.name)}</a></li>`).join('')}</ul>`
    : `<span>zatím žádná – přidejte ji srdíčkem v <a href="${BASE}kava/index.html">nabídce kávy</a></span>`;

  $('#logout-btn').addEventListener('click', () => {
    Auth.logout();
    setFlash('Byli jste odhlášeni. Těšíme se na další návštěvu!');
    window.location.href = `${BASE}index.html`;
  });

  const dialog = $('#delete-dialog');
  $('#delete-btn').addEventListener('click', () => openDialog(dialog));
  $('#delete-confirm').addEventListener('click', () => {
    Auth.remove(user.id);
    setFlash('Váš účet byl smazán i s věrnostními body. Mrzí nás, že odcházíte.', 'info');
    window.location.href = `${BASE}index.html`;
  });
}

/* --- O nás: zpětná vazba s hodnocením --- */
function initFeedback() {
  const form = $('#feedback-form');
  if (!form) return;
  const textarea = form.elements.zprava;
  const counter = $('#feedback-count');
  const list = $('#reviews');
  const updateCount = () => { counter.value = `${textarea.value.length} / ${textarea.maxLength}`; };
  textarea.addEventListener('input', updateCount);
  updateCount();

  const renderSaved = () => {
    const saved = storage.get(KEYS.reviews, []);
    (Array.isArray(saved) ? saved : []).slice(-4).forEach((review) => list.prepend(reviewElement(review)));
  };
  renderSaved();

  attachValidation(form, () => {
    const user = Auth.current();
    const review = {
      autor: user ? `${user.jmeno} ${user.prijmeni}` : 'Náhodný kamarád',
      text: textarea.value.trim(),
      hodnoceni: Number(form.elements.hodnoceni.value)
    };
    const saved = storage.get(KEYS.reviews, []);
    storage.set(KEYS.reviews, [...(Array.isArray(saved) ? saved : []), review].slice(-10));
    list.prepend(reviewElement(review, true));
    form.reset();
    delete form.dataset.submitted;
    updateCount();
    showFormAlert(form, 'Děkujeme za zpětnou vazbu! Vaše hodnocení vidíte níže.', 'success');
    Analytics.track('feedback_sent', { rating: review.hodnoceni });
  });

  function reviewElement(review, isNew = false) {
    const li = document.createElement('li');
    li.className = `review${isNew ? ' review--new' : ''}`;
    const rating = Math.max(1, Math.min(5, Number(review.hodnoceni) || 5));
    li.innerHTML = `
      <div class="review__who">
        <img src="${BASE}img/maskot-zrnko.jpg" alt="" width="84" height="84">
        <span class="review__stars" role="img" aria-label="Hodnocení ${rating} z 5">${`<img src="${BASE}img/icons/hvezda.svg" alt="" width="18" height="18">`.repeat(rating)}</span>
      </div>
      <div class="review__bubble"><h3>${escapeHtml(review.autor)}</h3><p>${escapeHtml(review.text)}</p></div>`;
    return li;
  }
}

/* --- Obrázek se nenačetl: náhradní obrázek místo prázdného místa --- */
const IMG_FALLBACK = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 400"><rect width="340" height="400" fill="#ece8e4"/>'
  + '<path d="M120 190h90v40a45 45 0 0 1-90 0Z" fill="none" stroke="#9b8f86" stroke-width="8"/><path d="M210 200h14a16 16 0 0 1 0 32h-14" fill="none" stroke="#9b8f86" stroke-width="8"/>'
  + '<text x="170" y="320" font-family="Arial" font-size="20" fill="#6f655e" text-anchor="middle">Obrázek se nenačetl</text></svg>');

function initImageFallback() {
  document.addEventListener('error', (event) => {
    const img = event.target;
    if (img.tagName !== 'IMG' || img.dataset.fallback) return;
    img.dataset.fallback = 'true';
    img.src = IMG_FALLBACK;
    if (!img.alt) img.alt = '';
  }, true);
}

/* --- Nezachycené chyby skriptu: uživateli krátká hláška, detail do konzole --- */
let scriptErrorShown = false;
window.addEventListener('error', (event) => {
  if (!event.message || event.target !== window) return;
  console.error('Chyba skriptu:', event.message, event.filename, event.lineno);
  if (!scriptErrorShown) {
    scriptErrorShown = true;
    notify('Něco se nepovedlo. Zkuste prosím stránku obnovit, a pokud potíže trvají, napište nám na eshop@kavarnaseslost.cz.', 'error');
  }
});

/* 9. Spuštění ---------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  Auth.seed();
  initImageFallback();
  setupDialogs();
  initHeader();
  initCookieBar();
  initFavorites();
  initCatalog();
  initProductDetail();
  initCart();
  initDelivery();
  initConfirmation();
  initAuthPage();
  initAccount();
  initFeedback();
  trackPageView();
  showFlash();
  if (AB.fresh.length) Analytics.track('ab_assigned', { home: AB.variant('home'), detail: AB.variant('detail') });
  if (!storage.available) {
    notify('Váš prohlížeč nepovoluje ukládání dat. Košík a přihlášení vydrží jen do zavření stránky.', 'error');
  }
});

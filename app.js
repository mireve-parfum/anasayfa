/* MIREVÉ | PARFUM v28 — Modüler Vitrin Uygulaması (#86) */
(function () {
  'use strict';

  const APP_VER = '46';
  /* Yönetim sayfası bayrağı: yalnız yönetim sayfası <html data-admin-page="1"> taşır.
     (CSP script-src 'self' olduğu için satır içi <script> ile bayrak verilemiyor.) */
  const IS_ADMIN_PAGE = document.documentElement.getAttribute('data-admin-page') === '1';
  window.MIREVE_ADMIN_PAGE = IS_ADMIN_PAGE;
  /* Yönetim oturumu anahtarları (sessionStorage). Herkese açık sayfada hiçbir üçüncü taraf betik
     (analitik) yüklenmeden ÖNCE silinir; yönetimden mağazaya dönüldüğünde token sekmede kalmaz. */
  const ADMIN_SESSION_KEYS = ['pd_gh_token', 'pd_admin_ok'];
  function clearAdminSession() {
    try { ADMIN_SESSION_KEYS.forEach(k => sessionStorage.removeItem(k)); } catch (e) {}
  }
  window.MIREVE_CLEAR_ADMIN_SESSION = clearAdminSession;
  if (!IS_ADMIN_PAGE) clearAdminSession();
  else {
    /* Yönetim sayfası "Mağazaya Dön" bağlantısı: gezinmeden önce oturum token'ını sil */
    document.addEventListener('click', e => {
      const t = e.target;
      if (t && t.closest && t.closest('[data-clear-admin-session]')) clearAdminSession();
    }, true);
  }
  const DEFAULT_WA_PHONE = '905374709906';

  /* #36 Inline SVG İkon Seti (FontAwesome CDN kaldırıldı) */
  const SVG = {
    search: '<svg class="svg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    bag: '<svg class="svg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8h12l-1 13H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    heart: '<svg class="svg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.5-9.2-8.4C1 9.4 2.7 5.5 6.3 5.2c2-.2 3.6.9 4.5 2.3.9-1.4 2.5-2.5 4.5-2.3 3.6.3 5.3 4.2 3.5 7.4C19 16.5 12 21 12 21Z"/></svg>',
    heartFill: '<svg class="svg-ic" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.5-9.2-8.4C1 9.4 2.7 5.5 6.3 5.2c2-.2 3.6.9 4.5 2.3.9-1.4 2.5-2.5 4.5-2.3 3.6.3 5.3 4.2 3.5 7.4C19 16.5 12 21 12 21Z"/></svg>',
    wand: '<svg class="svg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 4 5 5L8 21l-5-5L15 4Z"/><path d="M5 3v4M3 5h4M19 14v4M17 16h4"/></svg>',
    share: '<svg class="svg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
    compare: '<svg class="svg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v18M4 7h16M6 7l-3 7h6l-3-7ZM18 7l-3 7h6l-3-7Z"/></svg>',
    wa: '<svg class="svg-ic" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.8 4.9-1.3A10 10 0 1 0 12 2Zm5.6 14.1c-.2.7-1.4 1.3-1.9 1.4-.5.1-1.1.1-1.8-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5.1-4.5-.1-.2-1.2-1.6-1.2-3.1 0-1.5.8-2.2 1-2.5.3-.3.6-.4.8-.4h.6c.2 0 .5-.1.7.5.3.7.9 2.2 1 2.4.1.2.1.4 0 .6-.1.2-.2.4-.4.6-.2.2-.3.4-.5.5-.2.2-.3.3-.1.7.2.4.9 1.5 2 2.4 1.3 1.2 2.4 1.6 2.8 1.7.3.1.5.1.7-.1.2-.2.9-1 1.1-1.4.2-.3.5-.3.8-.2.3.1 2 .9 2.3 1.1.3.2.6.2.6.4.1.2.1.9-.2 1.6Z"/></svg>',
    ig: '<svg class="svg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
    sun: '<svg class="svg-ic" style="width:12px;height:12px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg class="svg-ic" style="width:12px;height:12px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
    snow: '<svg class="svg-ic" style="width:12px;height:12px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2v20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/></svg>',
    leaf: '<svg class="svg-ic" style="width:12px;height:12px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.5 5-6"/></svg>'
  };

  /* #81 Kırık Görsel SVG Monogram Yedek */
  const FALLBACK_SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#261a14"/><rect x="20" y="20" width="360" height="460" rx="20" fill="none" stroke="#d4af37" stroke-width="3"/><text x="200" y="245" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="110" fill="#f3d27a">M</text><text x="200" y="305" text-anchor="middle" font-family="sans-serif" letter-spacing="8" font-size="18" fill="#d4af37">MIREVÉ | PARFUM</text></svg>'
  );

  const WORLD_BRANDS = [
    'CHANEL','TOM FORD','DIOR','CREED','LOUIS VUITTON','MAISON FRANCIS KURKDJIAN',
    'XERJOFF','PARFUMS DE MARLY','BYREDO','KILIAN PARIS','BVLGARI','GUCCI',
    'NISHANE','VERSACE','YVES SAINT LAURENT','GIORGIO ARMANI','MEMO PARIS','EX NIHILO',
    'PRADA','CAROLINA HERRERA','JEAN PAUL GAULTIER','PACO RABANNE','LANCÔME','CHLOÉ'
  ];

  /* #31 Dışarı Alınmış WebP Arka Plan Şişeleri */
  const BG_BOTTLES = [{"brand": "Chanel", "name": "Coco Mademoiselle", "rgb": [242, 168, 186], "img": "bg_1.webp"}, {"brand": "Tom Ford", "name": "Tobacco Vanille", "rgb": [198, 112, 42], "img": "bg_2.webp"}, {"brand": "Dior", "name": "Sauvage", "rgb": [58, 124, 212], "img": "bg_3.webp"}, {"brand": "Creed", "name": "Aventus", "rgb": [168, 198, 226], "img": "bg_4.webp"}, {"brand": "Maison Francis Kurkdjian", "name": "Baccarat Rouge 540", "rgb": [218, 52, 72], "img": "bg_5.webp"}, {"brand": "Versace", "name": "Eros", "rgb": [24, 176, 196], "img": "bg_6.webp"}, {"brand": "Jean Paul Gaultier", "name": "Le Male", "rgb": [38, 154, 174], "img": "bg_7.webp"}, {"brand": "Xerjoff", "name": "Naxos (XJ 1861)", "rgb": [232, 182, 68], "img": "bg_8.webp"}, {"brand": "Parfums de Marly", "name": "Delina", "rgb": [244, 158, 178], "img": "bg_9.webp"}, {"brand": "Yves Saint Laurent", "name": "Libre", "rgb": [226, 162, 58], "img": "bg_10.webp"}, {"brand": "Carolina Herrera", "name": "Good Girl", "rgb": [36, 78, 176], "img": "bg_11.webp"}, {"brand": "Paco Rabanne", "name": "Invictus", "rgb": [88, 168, 218], "img": "bg_12.webp"}, {"brand": "Louis Vuitton", "name": "Ombre Nomade", "rgb": [156, 82, 38], "img": "bg_13.webp"}, {"brand": "Kilian", "name": "Angels' Share", "rgb": [212, 120, 38], "img": "bg_14.webp"}];

  const THEMES = [
    { id: 'mobile-app', num: '1', name: 'Mobil Story Vitrin' },
    { id: 'paris-editorial', num: '2', name: 'Paris Editorial' },
    { id: 'rose-peony', num: '3', name: 'Rose & Peony' }
  ];

  const TONE_THEMES = {
    'Çiçeksi':   { bg: '#fff5f7', header: 'linear-gradient(135deg,#9f1239,#be185d)', accent: '#9f1239' },
    'Odunsu':    { bg: '#faf5ef', header: 'linear-gradient(135deg,#451a03,#78350f)', accent: '#78350f' },
    'Oryantal':  { bg: '#fdf6ee', header: 'linear-gradient(135deg,#7c2d12,#b45309)', accent: '#9a3412' },
    'Ferah':     { bg: '#f0fafa', header: 'linear-gradient(135deg,#115e59,#0e7490)', accent: '#0f766e' },
    'Gurme':     { bg: '#fef9ef', header: 'linear-gradient(135deg,#713f12,#a16207)', accent: '#92400e' },
    'Turunçgil': { bg: '#fffbeb', header: 'linear-gradient(135deg,#b45309,#d97706)', accent: '#b45309' },
    'Meyveli':   { bg: '#fff5f2', header: 'linear-gradient(135deg,#9a3412,#c2410c)', accent: '#c2410c' }
  };

  /* #66 Akor Bazlı Hızlı Kürasyonlar */
  const ACCORD_FILTERS = [
    { id: 'Tümü', label: 'Tüm Akorlar' },
    { id: 'vanilya', label: '🍦 Vanilyalılar', keys: ['vanilya','tonka','karamel','pralin','tatlı'] },
    { id: 'ud-deri', label: '🪵 Ud & Deri', keys: ['ud','oud','deri','tütün','tütsü','sedir','sandal'] },
    { id: 'yaz-ferah', label: '🌊 Yazlık Ferah', keys: ['bergamot','limon','deniz','su','nane','greyfurt','ferah','turunçgil'] },
    { id: 'gece-yogun', label: '🌙 Gece & Yoğun', keys: ['amber','baharat','safran','kahve','paçuli','oryantal','elixir','intense'] },
    { id: 'ciceksi', label: '🌸 Çiçeksi & Zarif', keys: ['gül','yasemin','şakayık','lavanta','portakal çiçeği','çiçeksi'] }
  ];

  const POPULAR_SEARCHES = ['Baccarat', 'Tom Ford', 'Vanilya', 'Aventus', 'Sauvage', 'Ud', 'Yazlık'];

  const STATE = {
    APP_VER,
    SVG,
    THEMES,
    TONE_THEMES,
    FALLBACK_SVG,
    siteConfig: {
      storeName: 'MIREVÉ | PARFUM',
      whatsapp: DEFAULT_WA_PHONE,
      instagram: '',
      layout: 'mobile-app',
      snowEffect: true,
      analyticsCode: '',
      campaign: {
        enabled: true,
        badge: '❄ YENİ YIL İNDİRİMLERİ 2027',
        subBadge: "%84'E VARAN FIRSAT",
        title: "2027'ye İmza Kokunuzla Girin",
        subtitle: "Dünyaca ünlü parfümlerde %84'e varan yeni yıl indirimleri aktif. Şık seçkinizi oluşturun, tek tıkla sipariş verin.",
        targetDate: '2027-01-01T00:00:00+03:00'
      }
    },
    products: [],
    initialProductsSnapshot: [],
    activeArch: 'mobile-app',
    isAdmin: false,
    isAdminPage: IS_ADMIN_PAGE,
    hasUnsavedChanges: false,
    searchQuery: '',
    activeBrand: 'Tümü',
    activeGender: 'Tümü',
    activeAccord: 'Tümü',
    activeMl: 'Tümü',
    activeSort: 'az',
    onlyFavorites: false,
    visibleLimit: 24,
    lastFilterSig: '',
    cart: [],        // #51 [{id, qty}]
    favorites: [],   // #56 [id]
    recentIds: [],   // #55 [id]
    compareIds: [],  // #65 [id, id]
    searchHistory: [] // #68 [str]
  };
  window.MIREVE = STATE;

  /* --- YARDIMCILAR --- */
  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
  }
  STATE.esc = esc;

  /* #61 Türkçe Karakter Duyarsız Arama Normalizasyonu */
  function normTR(str) {
    return String(str || '')
      .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
      .replace(/Ş/g, 's').replace(/ş/g, 's')
      .replace(/Ç/g, 'c').replace(/ç/g, 'c')
      .replace(/Ğ/g, 'g').replace(/ğ/g, 'g')
      .replace(/Ö/g, 'o').replace(/ö/g, 'o')
      .replace(/Ü/g, 'u').replace(/ü/g, 'u')
      .replace(/É/g, 'e').replace(/é/g, 'e')
      .toLowerCase().trim();
  }
  STATE.normTR = normTR;

  /* Yalnız güvenli görsel kaynakları: ./gorsel/… dosyaları; yönetim sayfasında ayrıca aynı kökenli blob: önizlemeleri.
     https:// ve data: girdileri kabul edilmez (boş/geçersiz → yerleşik SVG yer tutucu). Çıktı HTML özniteliği için kaçışlıdır. */
  const BLOB_RE = /^blob:https?:\/\/[^\s"'<>\\/]+\/[0-9a-f-]{36}$/i;
  function isOwnBlob(u) {
    return IS_ADMIN_PAGE && typeof u === 'string' && BLOB_RE.test(u) && u.startsWith('blob:' + window.location.origin + '/');
  }
  function safeImg(src) {
    const s = String(src || '').trim();
    if (!s) return esc(FALLBACK_SVG);
    const m = s.match(/^(?:\.\/)?gorsel\/([a-zA-Z0-9_-]+\.(?:webp|jpe?g|png))$/);
    if (m) {
      const path = './gorsel/' + m[1];
      // Yönetici oturumunda henüz yüklenmemiş (bekleyen) görselin yerel önizlemesi
      const local = STATE.localImages && STATE.localImages[path];
      return esc(isOwnBlob(local) ? local : path);
    }
    if (isOwnBlob(s)) return esc(s);
    return esc(FALLBACK_SVG);
  }
  /* Kart / şerit / küçük önizleme için thumb (yoksa img) */
  function thumbImg(p) { return safeImg((p && (p.thumb || p.img)) || ''); }
  STATE.thumbImg = thumbImg;
  STATE.safeImg = safeImg;

  function normalizeWaPhone(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = '90' + d.slice(1);
    if (d.length === 10 && d.startsWith('5')) d = '90' + d;
    return d || DEFAULT_WA_PHONE;
  }
  STATE.normalizeWaPhone = normalizeWaPhone;

  function buildWhatsAppUrl(text) {
    const phone = normalizeWaPhone(STATE.siteConfig.whatsapp);
    return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
  }
  STATE.buildWhatsAppUrl = buildWhatsAppUrl;

  /* #87 Merkezi Toast Bildirimi */
  let toastTimer = null;
  function showToast(msg, isError) {
    const el = document.getElementById('app-toast');
    if (!el) return;
    el.textContent = msg;
    el.style.background = isError ? '#991b1b' : '#141210';
    el.style.color = isError ? '#fff' : '#fde68a';
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }
  STATE.showToast = showToast;

  /* #48 Haptic (Titreşim) Geri Bildirim */
  function haptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 15); } catch (e) {}
  }

  /* #89 Veri Şeması Doğrulama & Normalizasyon */
  function normalizeProduct(raw, idx) {
    const p = Object.assign({}, raw || {});
    p.id = Number(p.id) || (idx + 1);
    p.brand = String(p.brand || 'Diğer').trim();
    p.name = String(p.name || ('Parfüm #' + p.id)).trim();
    p.gender = ['Kadın', 'Erkek', 'Unisex'].includes(p.gender) ? p.gender : 'Unisex';
    p.tone = TONE_THEMES[p.tone] ? p.tone : 'Oryantal';
    p.ml = String(p.ml || '100 ml').trim();
    p.price = Math.max(0, Number(p.price) || 0);
    p.marketPrice = Math.max(0, Number(p.marketPrice) || 0);
    p.stock = Math.max(0, Number(p.stock ?? 1));
    p.img = String(p.img || '');
    if (p.thumb !== undefined) p.thumb = String(p.thumb || '');
    p.notes = Object.assign({ top: '', mid: '', base: '' }, p.notes || {});
    p.accords = Array.isArray(p.accords) ? p.accords : [];
    p.seasons = Object.assign({ spring: 50, summer: 50, fall: 50, winter: 50 }, p.seasons || {});
    p.dayNight = Object.assign({ day: 50, night: 50 }, p.dayNight || {});
    p.longevity = (p.longevity !== undefined && p.longevity !== null && String(p.longevity).trim() !== '') ? p.longevity : 'Yüksek';
    p.sillage = (p.sillage !== undefined && p.sillage !== null && String(p.sillage).trim() !== '') ? p.sillage : 'Orta-Güçlü';
    p.desc = String(p.desc || '');
    return p;
  }
  STATE.normalizeProduct = normalizeProduct;

  function getDiscountInfo(p) {
    const price = Number(p.price) || 0;
    const market = Number(p.marketPrice) || 0;
    if (!price || market <= price) return { has: false, pct: 0, market: 0 };
    return { has: true, pct: Math.round(((market - price) / market) * 100), market };
  }
  STATE.getDiscountInfo = getDiscountInfo;

  /* #5 Sezon & Gündüz/Gece Baskın İkon */
  function getSeasonTimeBadge(p) {
    const s = p.seasons || {};
    const bestSeason = [
      { k: 'winter', label: 'Kış', ic: SVG.snow, v: Number(s.winter) || 0 },
      { k: 'summer', label: 'Yaz', ic: SVG.sun, v: Number(s.summer) || 0 },
      { k: 'spring', label: 'Bahar', ic: SVG.leaf, v: Number(s.spring) || 0 },
      { k: 'fall', label: 'Sonbahar', ic: SVG.leaf, v: Number(s.fall) || 0 }
    ].sort((a, b) => b.v - a.v)[0];
    const dn = p.dayNight || {};
    const isNight = (Number(dn.night) || 50) > (Number(dn.day) || 50);
    /* Sezon/gündüz-gece verisi girilmemişse (hepsi eşit) yanlış rozet gösterme */
    const sv = [s.winter, s.summer, s.spring, s.fall].map(x => Number(x) || 0);
    if (sv.every(x => x === sv[0]) && (Number(dn.day) || 50) === (Number(dn.night) || 50)) return '';
    return `<span class="badge-season">${bestSeason.ic}${bestSeason.label} • ${isNight ? SVG.moon + 'Gece' : SVG.sun + 'Gündüz'}</span>`;
  }

  /* #100 Ziyaretçi & Tıklama Sayacı (yalnız GoatCounter: "gc:siteadi").
     Site adı katı biçimde doğrulanır; geçersizse hiçbir betik eklenmez.
     Cloudflare Web Analytics ("cf:") desteği kaldırıldı (CSP'de izinli değil). */
  const GC_SITE_RE = /^[a-z0-9-]{1,63}$/;
  STATE.GC_SITE_RE = GC_SITE_RE;
  function loadAnalytics(code) {
    const c = String(code || '').trim();
    if (!c.startsWith('gc:')) return;
    const site = c.slice(3);
    if (!GC_SITE_RE.test(site) || document.getElementById('gc-script')) return;
    const s = document.createElement('script');
    s.id = 'gc-script';
    s.async = true;
    s.setAttribute('data-goatcounter', 'https://' + site + '.goatcounter.com/count');
    s.src = 'https://gc.zgo.at/count.js';
    document.head.appendChild(s);
  }
  function trackEvent(path, title) {
    try {
      if (window.goatcounter && typeof window.goatcounter.count === 'function') {
        const o = { path, event: true };
        if (title) o.title = title;
        window.goatcounter.count(o);
      }
    } catch (e) {}
  }
  function productLabel(p) {
    /* GoatCounter'da markaya göre sıralansın: "Marka – Ürün adı" */
    return `${p.brand} – ${p.name}`.replace(/\s+/g, ' ').trim();
  }

  /* --- DEPOLAMA (LOCALSTORAGE) --- */
  function loadLocalLists() {
    try {
      const rawCart = JSON.parse(localStorage.getItem('pd_cart_v28') || 'null');
      if (Array.isArray(rawCart)) {
        STATE.cart = rawCart.filter(x => x && Number(x.id) && Number(x.qty) > 0);
      } else {
        const legacy = JSON.parse(localStorage.getItem('pd_cart') || '[]');
        if (Array.isArray(legacy)) STATE.cart = legacy.map(id => ({ id: Number(id), qty: 1 }));
      }
      const fav = JSON.parse(localStorage.getItem('pd_favs') || '[]');
      if (Array.isArray(fav)) STATE.favorites = fav.map(Number);
      const rec = JSON.parse(localStorage.getItem('pd_recent') || '[]');
      if (Array.isArray(rec)) STATE.recentIds = rec.map(Number).slice(0, 5);
      const hist = JSON.parse(localStorage.getItem('pd_search_hist') || '[]');
      if (Array.isArray(hist)) STATE.searchHistory = hist.slice(0, 5);
    } catch (e) {}
  }
  function saveCart() { try { localStorage.setItem('pd_cart_v28', JSON.stringify(STATE.cart)); } catch (e) {} }
  function saveFavs() { try { localStorage.setItem('pd_favs', JSON.stringify(STATE.favorites)); } catch (e) {} }
  function saveRecent() { try { localStorage.setItem('pd_recent', JSON.stringify(STATE.recentIds.slice(0, 5))); } catch (e) {} }
  function saveSearchHist(q) {
    const clean = String(q || '').trim();
    if (clean.length < 2) return;
    STATE.searchHistory = [clean, ...STATE.searchHistory.filter(x => normTR(x) !== normTR(clean))].slice(0, 5);
    try { localStorage.setItem('pd_search_hist', JSON.stringify(STATE.searchHistory)); } catch (e) {}
    renderSearchSuggests();
  }

  /* --- #1 SKELETON YÜKLEME EKRANI --- */
  function renderSkeleton() {
    const area = document.getElementById('content-area');
    if (!area) return;
    area.innerHTML = `<div class="product-grid">${Array.from({ length: 8 }).map(() => `
      <div class="skel-card">
        <div class="skel-box skel-img"></div>
        <div class="skel-box skel-line sm"></div>
        <div class="skel-box skel-line lg"></div>
        <div class="skel-box skel-line md"></div>
      </div>`).join('')}</div>`;
  }

  /* --- ARKA PLAN FİLİGRANI & WEBP ŞİŞELER (#31) --- */
  function renderBackdrop() {
    const grid = document.getElementById('brand-watermark-grid');
    if (grid) {
      const isMob = window.matchMedia && window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
      const rows = isMob ? 5 : 8;
      let html = '';
      for (let r = 0; r < rows; r++) {
        const dir = isMob ? '' : (r % 2 === 0 ? 'drift-left' : 'drift-right');
        const perRow = isMob ? 4 : 7;
        const slice = [];
        for (let i = 0; i < perRow; i++) slice.push(WORLD_BRANDS[(r * 4 + i) % WORLD_BRANDS.length]);
        const list = isMob ? slice : [...slice, ...slice, ...slice];
        html += `<div class="wm-row ${dir}">${list.map((b, idx) =>
          `<span class="wm-word ${(r + idx) % 2 === 0 ? 'wm-solid' : 'wm-outline'}">${b}</span><span class="wm-sep">✦</span>`
        ).join('')}</div>`;
      }
      grid.innerHTML = html;
    }
    const layer = document.getElementById('wm-bottles-layer');
    if (!layer) return;
    if (window.matchMedia && window.matchMedia('(max-width: 768px), (pointer: coarse)').matches) {
      layer.innerHTML = '';
      return;
    }
    const slots = [
      { x: 6, y: 16, rot: -10, w: 118, h: 158 }, { x: 94, y: 18, rot: 10, w: 120, h: 160 },
      { x: 5, y: 48, rot: 8, w: 126, h: 168 },  { x: 95, y: 50, rot: -8, w: 126, h: 168 },
      { x: 7, y: 78, rot: -7, w: 122, h: 162 }, { x: 93, y: 80, rot: 7, w: 122, h: 162 }
    ];
    layer.innerHTML = BG_BOTTLES.slice(0, slots.length).map((b, idx) => {
      const s = slots[idx];
      const [r, g, bl] = b.rgb;
      return `<div class="wm-bottle-pod" data-brand="${esc(b.brand)}" style="left:${s.x}%;top:${s.y}%;--pod-w:${s.w}px;--pod-h:${s.h}px;--rot:${s.rot}deg;--liq-r:${r};--liq-g:${g};--liq-b:${bl};--float-dur:${13 + idx}s;--float-delay:${-idx * 1.4}s;">
        <div class="wm-liquid-aura"></div>
        <div class="wm-bottle-frame"><img src="./${esc(b.img)}?v=${APP_VER}" alt="" loading="lazy" decoding="async"></div>
      </div>`;
    }).join('');
  }

  /* --- #95 DİNAMİK KAMPANYA BANNERI & GERİ SAYIM --- */
  let countdownTimer = null;
  function renderCampaignBanner() {
    const slot = document.getElementById('campaign-banner-slot');
    if (!slot) return;
    const c = STATE.siteConfig.campaign || {};
    if (c.enabled === false) {
      slot.innerHTML = '';
      return;
    }
    slot.innerHTML = `
      <div class="promo-banner">
        <div style="min-width:0;flex:1;">
          <div class="promo-badges">
            <span class="promo-badge-gold">${esc(c.badge || '❄ YENİ YIL İNDİRİMLERİ 2027')}</span>
            ${c.subBadge ? `<span class="promo-badge-soft">${esc(c.subBadge)}</span>` : ''}
          </div>
          <h2 class="promo-title">${esc(c.title || "2027'ye İmza Kokunuzla Girin")}</h2>
          <p class="promo-sub">${esc(c.subtitle || "Dünyaca ünlü parfümlerde %84'e varan yeni yıl indirimleri aktif. Şık seçkinizi oluşturun, tek tıkla sipariş verin.")}</p>
        </div>
        ${c.targetDate ? `
        <div class="promo-countdown">
          <span class="promo-cd-label">Kampanya Bitiş</span>
          <div id="ny-countdown" class="promo-cd-val" role="timer" aria-label="Kampanya bitişine kalan süre"><span class="cd-unit"><b>--</b><i>gün</i></span><span class="cd-unit"><b>--</b><i>sa</i></span><span class="cd-unit"><b>--</b><i>dk</i></span><span class="cd-unit"><b>--</b><i>sn</i></span></div>
        </div>` : ''}
      </div>`;
    startCountdown(c.targetDate);
  }
  STATE.renderCampaignBanner = renderCampaignBanner;

  function startCountdown(targetIso) {
    if (countdownTimer) clearInterval(countdownTimer);
    if (!targetIso) return;
    const target = new Date(targetIso).getTime();
    if (isNaN(target)) return;
    const tick = () => {
      const el = document.getElementById('ny-countdown');
      if (!el) return;
      const diff = target - Date.now();
      if (diff <= 0) { el.textContent = 'AKTİF'; return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const pad = n => String(n).padStart(2, '0');
      el.innerHTML = [[d, 'gün'], [h, 'sa'], [m, 'dk'], [s, 'sn']]
        .map(([v, l]) => `<span class="cd-unit"><b>${pad(v)}</b><i>${l}</i></span>`).join('');
      el.setAttribute('aria-label', `Kampanya bitişine kalan süre: ${d} gün ${h} saat ${m} dakika`);
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  /* --- #80 INSTAGRAM BİYOGRAFİ KISAYOLLARI --- */
  function renderBioShortcuts() {
    const el = document.getElementById('bio-shortcuts');
    if (!el) return;
    el.innerHTML = `
      <button type="button" class="bio-btn bio-hot" data-action="bio-deals">❄ En Yüksek İndirimler</button>
      <button type="button" class="bio-btn" data-action="bio-bestsellers">🔥 En Çok Satanlar</button>
      <button type="button" class="bio-btn" data-action="open-advisor">✨ Bana Koku Öner</button>
      <button type="button" class="bio-btn" data-action="toggle-fav-filter">♥ Favorilerim (${STATE.favorites.length})</button>
      ${isStandalone() ? '' : '<button type="button" class="bio-btn" data-action="open-pwa-install">📲 Uygulamayı Yükle</button>'}`;
  }

  /* --- ÜST BAR & FOOTER (#26, #45) --- */
  function renderHeader() {
    const store = esc(STATE.siteConfig.storeName || 'MIREVÉ | PARFUM');
    document.title = `${STATE.siteConfig.storeName || 'MIREVÉ | PARFUM'} — Butik Parfüm Kataloğu`;
    const totalQty = STATE.cart.reduce((s, x) => s + x.qty, 0);
    const catalogCount = Array.isArray(STATE.products) && STATE.products.length ? getFiltered().length : 0;
    const adminBtns = STATE.isAdmin ? `
      <button type="button" class="btn btn-accent" data-action="admin-open-studio">+ Ürün Ekle</button>` : '';
    const hdr = document.getElementById('site-header');
    if (hdr) {
      hdr.innerHTML = `
        <div class="container header-inner">
          <div class="brand-lockup">
            <div class="brand-mark">M</div>
            <div style="min-width:0;">
              <h1 class="brand-title">${store}</h1>
              <p class="brand-sub">Özel Butik Parfüm Kataloğu</p>
            </div>
          </div>
          <div class="header-actions">
            <button type="button" id="sticky-mini-search" class="btn btn-subtle btn-icon" data-action="focus-search" title="Hızlı Ara">${SVG.search}</button>
            ${adminBtns}
            <button type="button" class="btn btn-subtle" data-action="open-advisor" title="Koku Danışmanı">${SVG.wand}<span class="hide-sm">Koku Bulucu</span></button>
            <a href="${buildWhatsAppUrl('Merhaba, MIREVÉ | PARFUM kataloğunuzdan sipariş vermek istiyorum.')}" target="_blank" rel="noopener noreferrer" class="btn btn-wa" title="WhatsApp">${SVG.wa}<span class="hide-sm">WhatsApp</span></a>
            <button type="button" class="btn btn-accent" data-action="open-cart" title="Sepet">${SVG.bag}<span id="header-cart-count">${totalQty}</span></button>
          </div>
        </div>`;
    }
    const fBrand = document.getElementById('footer-brand-name');
    if (fBrand) fBrand.textContent = STATE.siteConfig.storeName || 'MIREVÉ | PARFUM';
    const fLinks = document.getElementById('footer-links');
    if (fLinks) {
      fLinks.innerHTML = `
        <a href="${buildWhatsAppUrl('Merhaba, MIREVÉ | PARFUM hakkında bilgi almak istiyorum.')}" target="_blank" rel="noopener noreferrer" class="btn btn-wa">${SVG.wa} WhatsApp Hattı</a>
        <button type="button" class="btn btn-ig" data-action="general-ig">${SVG.ig} Instagram DM</button>
        <button type="button" class="btn btn-subtle" data-action="open-advisor">${SVG.wand} Koku Danışmanı</button>
        ${isStandalone() ? '' : '<button type="button" class="btn btn-subtle" data-action="open-pwa-install">📲 Uygulamayı Yükle</button>'}`;
    }
  }
  STATE.renderHeader = renderHeader;

  /* --- #10 & #13 TEKİL CSS DEĞİŞKENİ TEMA SİSTEMİ --- */
  function switchTheme(themeId, persist) {
    const t = THEMES.find(x => x.id === themeId) || THEMES[0];
    STATE.activeArch = t.id;
    document.documentElement.setAttribute('data-theme', t.id);
    if (persist && STATE.isAdmin) {
      STATE.siteConfig.layout = t.id;
      if (window.MIREVE_ADMIN) window.MIREVE_ADMIN.markChanged();
      showToast(`✓ Tema: ${t.num}. ${t.name}`);
    }
    const pills = document.getElementById('arch-switcher-pills');
    if (pills) {
      pills.innerHTML = THEMES.map(x => `<button type="button" class="studio-pill ${x.id === t.id ? 'active' : ''}" data-action="switch-theme" data-theme-id="${x.id}">${x.num}. ${esc(x.name)}</button>`).join('');
    }
  }
  STATE.switchTheme = switchTheme;

  /* --- #71 JSON-LD YAPISAL VERİ --- */
  function updateJsonLD() {
    const el = document.getElementById('jsonld-store');
    if (!el) return;
    const vis = getVisiblePool().slice(0, 20);
    const data = {
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: STATE.siteConfig.storeName || 'MIREVÉ | PARFUM',
      description: 'Seçkin niş ve tasarımcı parfüm koleksiyonu.',
      url: 'https://mireve-parfum.github.io/anasayfa/',
      image: 'https://mireve-parfum.github.io/anasayfa/og-cover.png',
      priceRange: '₺₺',
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Parfüm Koleksiyonu',
        itemListElement: vis.map((p, i) => ({
          '@type': 'Offer',
          position: i + 1,
          priceCurrency: 'TRY',
          price: p.price,
          itemOffered: { '@type': 'Product', name: `${p.brand} ${p.name}`, brand: p.brand }
        }))
      }
    };
    el.textContent = JSON.stringify(data);
  }

  /* --- #72 DİNAMİK URL & DERİN BAĞLANTI --- */
  function syncUrlState() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (STATE.activeBrand !== 'Tümü') params.set('marka', STATE.activeBrand); else params.delete('marka');
      if (STATE.activeGender !== 'Tümü') params.set('cinsiyet', STATE.activeGender); else params.delete('cinsiyet');
      if (STATE.searchQuery) params.set('ara', STATE.searchQuery); else params.delete('ara');
      const qs = params.toString();
      const newUrl = window.location.pathname + (qs ? '?' + qs : '');
      window.history.replaceState(null, '', newUrl);
    } catch (e) {}
  }

  /* --- FİLTRELEME & SIRALAMA (#61, #62, #66, #70) --- */
  function getVisiblePool() {
    return STATE.isAdmin ? STATE.products : STATE.products.filter(p => p.brand !== 'Etiketlenecek');
  }
  STATE.getVisiblePool = getVisiblePool;

  function getFiltered() {
    const q = normTR(STATE.searchQuery);
    const accordObj = ACCORD_FILTERS.find(a => a.id === STATE.activeAccord);
    let list = getVisiblePool().filter(p => {
      if (STATE.onlyFavorites && !STATE.favorites.includes(p.id)) return false;
      if (STATE.activeBrand !== 'Tümü' && p.brand !== STATE.activeBrand) return false;
      if (STATE.activeGender !== 'Tümü' && p.gender !== STATE.activeGender) return false;
      if (STATE.activeMl !== 'Tümü' && p.ml !== STATE.activeMl) return false;
      if (accordObj && accordObj.keys) {
        const hay = normTR([p.tone, p.name, p.notes.top, p.notes.mid, p.notes.base, p.desc, ...(p.accords || []).map(a => a.name)].join(' '));
        if (!accordObj.keys.some(k => hay.includes(normTR(k)))) return false;
      }
      if (q) {
        const hay = normTR([p.brand, p.name, p.tone, p.gender, p.ml, p.notes.top, p.notes.mid, p.notes.base, p.desc, ...(p.accords || []).map(a => a.name)].join(' '));
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (STATE.activeSort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (STATE.activeSort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (STATE.activeSort === 'discount-desc') list.sort((a, b) => getDiscountInfo(b).pct - getDiscountInfo(a).pct);
    else if (STATE.activeSort === 'az') list.sort((a, b) => (a.brand + ' ' + a.name).localeCompare(b.brand + ' ' + b.name, 'tr'));

    return list;
  }

  /* --- FİLTRE KONTROLLERİNİ ÇİZ --- */
  function renderFiltersUI() {
    const pool = getVisiblePool();
    // Brand dropdown
    const brands = Array.from(new Set(pool.map(p => p.brand))).sort((a, b) => a.localeCompare(b, 'tr'));
    const bSel = document.getElementById('brand-filter-select');
    if (bSel) {
      bSel.innerHTML = `<option value="Tümü">Tüm Markalar (${brands.length})</option>` +
        brands.map(b => `<option value="${esc(b)}" ${b === STATE.activeBrand ? 'selected' : ''}>${esc(b)}</option>`).join('');
    }
    // #70 Hacim (ml) dropdown
    const mls = Array.from(new Set(pool.map(p => p.ml).filter(Boolean))).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    const mSel = document.getElementById('ml-select');
    if (mSel) {
      mSel.innerHTML = `<option value="Tümü">Tüm Hacimler</option>` +
        mls.map(m => `<option value="${esc(m)}" ${m === STATE.activeMl ? 'selected' : ''}>${esc(m)}</option>`).join('');
    }
    // Gender + Favorites chips
    const gTabs = document.getElementById('gender-tabs');
    if (gTabs) {
      const genders = ['Tümü', 'Kadın', 'Erkek', 'Unisex'];
      gTabs.innerHTML = genders.map(g =>
        `<button type="button" class="chip ${!STATE.onlyFavorites && STATE.activeGender === g ? 'active' : ''}" data-action="set-gender" data-val="${g}">${g === 'Tümü' ? 'Tümü' : g}</button>`
      ).join('') +
      `<button type="button" class="chip ${STATE.onlyFavorites ? 'active' : ''}" data-action="toggle-fav-filter">♥ Favoriler (${STATE.favorites.length})</button>`;
    }
    // #66 Accord quick filters
    const aTabs = document.getElementById('accord-tabs');
    if (aTabs) {
      aTabs.innerHTML = ACCORD_FILTERS.map(a =>
        `<button type="button" class="chip chip-accord ${STATE.activeAccord === a.id ? 'active' : ''}" data-action="set-accord" data-val="${a.id}">${a.label}</button>`
      ).join('');
    }
    // #26 Brand Story Navigation (<nav>)
    const nav = document.getElementById('brand-navigation-slot');
    if (nav) {
      const brandFirstImg = {};
      pool.forEach(p => { if (!brandFirstImg[p.brand]) brandFirstImg[p.brand] = thumbImg(p); });
      nav.innerHTML = `<div class="story-row no-scrollbar">
        <button type="button" class="story-btn ${STATE.activeBrand === 'Tümü' ? 'active' : ''}" data-action="set-brand" data-val="Tümü">
          <span class="story-ring" style="font-weight:800;font-size:12px;">TÜMÜ</span>
          <span class="story-label">Tümü</span>
        </button>
        ${brands.map(b => `
          <button type="button" class="story-btn ${STATE.activeBrand === b ? 'active' : ''}" data-action="set-brand" data-val="${esc(b)}">
            <span class="story-ring"><img src="${brandFirstImg[b]}" alt="${esc(b)}" loading="lazy" decoding="async"></span>
            <span class="story-label">${esc(b)}</span>
          </button>`).join('')}
      </div>`;
    }
    renderSearchSuggests();
    renderActiveFiltersBar();
    renderBioShortcuts();
    const dot = document.getElementById('filter-badge-dot');
    if (dot) {
      const hasAdv = STATE.activeBrand !== 'Tümü' || STATE.activeMl !== 'Tümü' || STATE.activeSort !== 'az';
      dot.classList.toggle('hidden', !hasAdv);
    }
  }

  /* #68 Arama Geçmişi & Popüler Aramalar */
  function renderSearchSuggests() {
    const row = document.getElementById('search-suggest-row');
    if (!row) return;
    const combined = [...STATE.searchHistory, ...POPULAR_SEARCHES.filter(x => !STATE.searchHistory.some(h => normTR(h) === normTR(x)))].slice(0, 7);
    row.innerHTML = `<span style="font-weight:700;">Popüler:</span>` + combined.map(term =>
      `<button type="button" class="suggest-chip" data-action="quick-search" data-val="${esc(term)}">${esc(term)}</button>`
    ).join('');
  }

  /* #69 Aktif Filtre Özet Çubuğu */
  function renderActiveFiltersBar() {
    const bar = document.getElementById('active-filters-bar');
    if (!bar) return;
    const tags = [];
    if (STATE.searchQuery) tags.push({ k: 'search', label: `Arama: "${STATE.searchQuery}"` });
    if (STATE.activeBrand !== 'Tümü') tags.push({ k: 'brand', label: `Marka: ${STATE.activeBrand}` });
    if (STATE.activeGender !== 'Tümü') tags.push({ k: 'gender', label: `Cinsiyet: ${STATE.activeGender}` });
    if (STATE.activeAccord !== 'Tümü') {
      const a = ACCORD_FILTERS.find(x => x.id === STATE.activeAccord);
      tags.push({ k: 'accord', label: a ? a.label : STATE.activeAccord });
    }
    if (STATE.activeMl !== 'Tümü') tags.push({ k: 'ml', label: `Hacim: ${STATE.activeMl}` });
    if (STATE.onlyFavorites) tags.push({ k: 'fav', label: '♥ Favorilerim' });

    if (!tags.length) { bar.classList.add('hidden'); bar.innerHTML = ''; return; }
    bar.classList.remove('hidden');
    bar.innerHTML = tags.map(t =>
      `<button type="button" class="af-tag" data-action="remove-filter" data-key="${t.k}">${esc(t.label)} ✕</button>`
    ).join('') + `<button type="button" class="af-reset" data-action="reset-filters">Tümünü Temizle</button>`;
  }

  /* --- #23 ANLAMSAL ÜRÜN KARTI (<article>, <data>) --- */
  function cardHTML(p, idx) {
    const disc = getDiscountInfo(p);
    const inCart = STATE.cart.find(x => x.id === p.id);
    const isFav = STATE.favorites.includes(p.id);
    const isCmp = STATE.compareIds.includes(p.id);
    const prio = idx < 4 ? 'fetchpriority="high"' : 'loading="lazy"';
    const dragAttrs = STATE.isAdmin ? `draggable="true" data-drag-id="${p.id}"` : '';

    return `
      <article class="p-card" data-id="${p.id}" ${dragAttrs}>
        <div class="p-media" data-action="open-detail" data-id="${p.id}">
          <span class="p-open" role="button" tabindex="0" data-action="open-detail" data-id="${p.id}" aria-label="${esc(p.brand)} ${esc(p.name)} detayını aç"></span>
          <img class="p-img" src="${thumbImg(p)}" alt="${esc(p.brand)} ${esc(p.name)}" width="400" height="500" ${prio} decoding="async">
          <div class="p-top-left">
            ${disc.has ? `<span class="badge-pill badge-discount">-%${disc.pct}</span>` : ''}
            <span class="badge-pill badge-gender">${esc(p.gender)}</span>
          </div>
          <div class="p-top-right">
            <button type="button" class="icon-fab ${isFav ? 'fav-on' : ''}" data-action="toggle-fav" data-id="${p.id}" title="Favoriye Ekle" aria-label="Favoriye ekle" aria-pressed="${isFav}">${isFav ? SVG.heartFill : SVG.heart}</button>
            <button type="button" class="icon-fab ${isCmp ? 'cmp-on' : ''}" data-action="toggle-compare" data-id="${p.id}" title="Karşılaştır" aria-label="Karşılaştır" aria-pressed="${isCmp}">${SVG.compare}</button>
          </div>
          <div class="p-bot-left">${getSeasonTimeBadge(p)}</div>
        </div>
        <div class="p-body">
          <div class="p-brand" lang="en">${esc(p.brand)}</div>
          <h3 class="p-name" data-action="open-detail" data-id="${p.id}"><span class="p-name-btn" role="button" tabindex="0" data-action="open-detail" data-id="${p.id}">${esc(p.name)}</span></h3>
          <div class="p-meta">${esc(p.tone)} • ${esc(p.ml)}</div>
          <div class="p-price-wrap">
            <data class="p-price" value="${p.price}">₺${p.price.toLocaleString('tr-TR')}</data>
            ${disc.has ? `<span class="p-market">₺${disc.market.toLocaleString('tr-TR')}</span>` : ''}
          </div>
          <div class="p-actions">
            <button type="button" class="btn ${inCart ? 'btn-wa' : 'btn-accent'}" data-action="add-cart" data-id="${p.id}">
              ${inCart ? `✓ Sepette (${inCart.qty})` : 'Sepete Ekle'}
            </button>
            <button type="button" class="btn btn-subtle btn-icon" style="flex:0 0 38px;" data-action="quick-wa" data-id="${p.id}" title="WhatsApp Sipariş">${SVG.wa}</button>
          </div>
          ${STATE.isAdmin ? `
          <div class="p-admin-row">
            <button type="button" class="btn btn-subtle" data-action="admin-edit-product" data-id="${p.id}">Düzenle</button>
            <button type="button" class="btn btn-subtle" data-action="admin-open-share" data-id="${p.id}">1:1 / 9:16 Kart</button>
          </div>` : ''}
        </div>
      </article>`;
  }

  /* --- ANA RENDER --- */
  function render() {
    const filtered = getFiltered();
    const sig = [STATE.searchQuery, STATE.activeBrand, STATE.activeGender, STATE.activeAccord, STATE.activeMl, STATE.activeSort, STATE.onlyFavorites].join('|');
    if (sig !== STATE.lastFilterSig) {
      STATE.visibleLimit = 24;
      STATE.lastFilterSig = sig;
    }

    renderFiltersUI();
    syncUrlState();

    const cntEl = document.getElementById('results-count-text');
    if (cntEl) cntEl.textContent = `${filtered.length} parfüm listeleniyor`;

    const area = document.getElementById('content-area');
    if (!area) return;

    /* #7 Empty State */
    if (!filtered.length) {
      const top3 = getVisiblePool().slice(0, 3);
      area.innerHTML = `
        <div class="empty-state">
          <div style="font-size:32px;">🔍</div>
          <h3 class="editorial-font" style="margin:6px 0 4px;">Aradığınız kriterde parfüm bulunamadı</h3>
          <p style="margin:0 0 12px;font-size:12.5px;color:var(--muted);">Filtreleri sıfırlayıp tüm koleksiyonu inceleyebilir veya popüler seçkilere göz atabilirsiniz.</p>
          <button type="button" class="btn btn-accent" data-action="reset-filters">Tüm Filtreleri Sıfırla</button>
          <div class="empty-suggests">
            ${top3.map(p => `
              <div class="recent-card" style="max-width:none;" role="button" tabindex="0" data-action="open-detail" data-id="${p.id}">
                <img src="${thumbImg(p)}" alt="${esc(p.name)}" loading="lazy" decoding="async">
                <div class="recent-card-body">
                  <div class="p-brand" lang="en">${esc(p.brand)}</div>
                  <div style="font-weight:700;font-size:12px;">${esc(p.name)}</div>
                  <div style="font-weight:800;font-size:12px;color:var(--price-color);">₺${p.price.toLocaleString('tr-TR')}</div>
                </div>
              </div>`).join('')}
          </div>
        </div>`;
      return;
    }

    const slice = filtered.slice(0, STATE.visibleLimit);
    area.innerHTML = `<div class="product-grid" id="product-grid">${slice.map((p, i) => cardHTML(p, i)).join('')}</div>`;
    attachImgFallbacks(area);

    if (STATE.isAdmin && window.MIREVE_ADMIN) {
      window.MIREVE_ADMIN.updateKPI();
      window.MIREVE_ADMIN.bindDragDrop();
    }
    renderRecentStrip();
  }
  STATE.render = render;

  /* #81 Kırık Görsel Yedekleme */
  function attachImgFallbacks(root) {
    (root || document).querySelectorAll('img').forEach(img => {
      if (img.dataset.fbBound) return;
      img.dataset.fbBound = '1';
      img.addEventListener('error', () => {
        if (img.src !== FALLBACK_SVG) img.src = FALLBACK_SVG;
      });
    });
  }

  /* #40 Sonsuz Kaydırma (IntersectionObserver) */
  function setupInfiniteScroll() {
    const sentinel = document.getElementById('scroll-sentinel');
    if (!sentinel || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      const total = getFiltered().length;
      if (STATE.visibleLimit < total) {
        STATE.visibleLimit += 24;
        render();
      }
    }, { rootMargin: '280px' });
    io.observe(sentinel);
  }

  /* #55 Son İncelenenler Şeridi */
  function addRecent(id) {
    STATE.recentIds = [id, ...STATE.recentIds.filter(x => x !== id)].slice(0, 5);
    saveRecent();
    renderRecentStrip();
  }
  function renderRecentStrip() {
    const sec = document.getElementById('recent-section');
    const row = document.getElementById('recent-row');
    if (!sec || !row) return;
    const list = STATE.recentIds.map(id => STATE.products.find(p => p.id === id)).filter(Boolean);
    if (!list.length) { sec.classList.add('hidden'); return; }
    sec.classList.remove('hidden');
    row.innerHTML = list.map(p => `
      <div class="recent-card" role="button" tabindex="0" data-action="open-detail" data-id="${p.id}">
        <img src="${thumbImg(p)}" alt="${esc(p.name)}" loading="lazy" decoding="async">
        <div class="recent-card-body">
          <div class="p-brand" lang="en">${esc(p.brand)}</div>
          <div style="font-weight:700;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.name)}</div>
          <div style="font-weight:800;font-size:12px;color:var(--price-color);">₺${p.price.toLocaleString('tr-TR')}</div>
        </div>
      </div>`).join('');
    attachImgFallbacks(row);
  }

  /* --- #22, #47, #54, #57, #63, #64, #76 ÜRÜN DETAY <dialog> --- */
  function openDetail(id) {
    const p = STATE.products.find(x => x.id === id);
    if (!p) return;
    addRecent(id);
    { const lbl = productLabel(p); trackEvent('Ürün: ' + lbl, lbl); }

    const dlg = document.getElementById('detail-dialog');
    const th = TONE_THEMES[p.tone] || TONE_THEMES['Oryantal'];
    const disc = getDiscountInfo(p);
    const inCart = STATE.cart.find(x => x.id === p.id);
    const isFav = STATE.favorites.includes(p.id);

    const splitNotes = str => String(str || '').split(/[,•]/).map(s => s.trim()).filter(Boolean);
    const renderNoteTags = arr => arr.length
      ? arr.map(n => `<button type="button" class="note-tag" data-action="search-note" data-val="${esc(n)}">${esc(n)}</button>`).join('')
      : '<span style="font-size:12px;opacity:.6;">Belirtilmedi</span>';

    /* #57 Benzer Parfümler */
    const similar = getVisiblePool()
      .filter(x => x.id !== p.id && (x.tone === p.tone || x.gender === p.gender))
      .sort((a, b) => ((b.tone === p.tone ? 2 : 0) + (b.gender === p.gender ? 1 : 0)) - ((a.tone === p.tone ? 2 : 0) + (a.gender === p.gender ? 1 : 0)))
      .slice(0, 3);

    dlg.innerHTML = `
      <div class="dialog-sheet" style="background:${th.bg};">
        <div class="sheet-handle"></div>
        <div class="dialog-header" style="background:${th.header};color:#fff;border-bottom:none;">
          <div style="min-width:0;">
            <div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;opacity:.85;font-weight:700;">${esc(p.brand)} • ${esc(p.gender)}</div>
            <h3 class="editorial-font" style="margin:2px 0 0;font-size:20px;line-height:1.2;">${esc(p.name)}</h3>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0;">
            <button type="button" class="btn btn-icon" style="min-height:34px;width:34px;background:rgba(255,255,255,0.2);color:#fff;" data-action="web-share" data-id="${p.id}" title="Paylaş" aria-label="Paylaş">${SVG.share}</button>
            <button type="button" class="btn btn-icon" style="min-height:34px;width:34px;background:rgba(255,255,255,0.2);color:#fff;" data-action="close-dialog" data-target="detail-dialog" title="Kapat" aria-label="Kapat">✕</button>
          </div>
        </div>
        <div class="dialog-body">
          <div class="detail-hero">
            <div class="detail-hero-media">
              <img class="detail-hero-img" src="${safeImg(p.img)}" alt="${esc(p.name)}" width="800" height="800" decoding="async">
            </div>
            <div class="detail-hero-info">
              <div class="detail-badges-row">
                <span class="badge-pill" style="background:${th.accent};color:#fff;">${esc(p.tone)}</span>
                <span class="badge-pill" style="background:#fff;border:1px solid #d8c3b0;color:#261a14;">${esc(p.ml)}</span>
                ${disc.has ? `<span class="badge-pill badge-discount">-%${disc.pct}</span>` : ''}
              </div>
              <div class="detail-price-row">
                <data style="font-size:26px;font-weight:900;color:${th.accent};letter-spacing:-0.02em;" value="${p.price}">₺${p.price.toLocaleString('tr-TR')}</data>
                ${disc.has ? `<span style="font-size:13.5px;text-decoration:line-through;opacity:.6;">₺${disc.market.toLocaleString('tr-TR')}</span>` : ''}
              </div>
              <div class="detail-perf-row">
                <span>⏱ Kalıcılık: <strong>${esc(typeof p.longevity === 'number' ? '%' + p.longevity : p.longevity)}</strong></span>
                <span>✨ Yayılım: <strong>${esc(typeof p.sillage === 'number' ? '%' + p.sillage : p.sillage)}</strong></span>
              </div>
              ${p.desc ? `<p class="detail-desc">${esc(p.desc)}</p>` : ''}
            </div>
          </div>

          <!-- #63 Koku Piramidi + #64 Tıklanabilir Notalar -->
          <div style="font-weight:800;font-size:12px;color:${th.accent};margin-bottom:4px;">Koku Piramidi (Notaya tıklayıp benzerlerini arayın)</div>
          <div class="pyramid-wrap">
            <div class="pyramid-tier top"><div class="pyramid-label">Üst Notalar</div><div class="note-chips">${renderNoteTags(splitNotes(p.notes.top))}</div></div>
            <div class="pyramid-tier mid"><div class="pyramid-label">Kalp (Orta) Notalar</div><div class="note-chips">${renderNoteTags(splitNotes(p.notes.mid))}</div></div>
            <div class="pyramid-tier base"><div class="pyramid-label">Dip (Alt) Notalar</div><div class="note-chips">${renderNoteTags(splitNotes(p.notes.base))}</div></div>
          </div>



          <!-- #57 Benzer Parfümler -->
          ${similar.length ? `
          <div style="margin-top:16px;">
            <div style="font-weight:800;font-size:12.5px;margin-bottom:6px;">Bunları da Beğenebilirsiniz</div>
            <div class="similar-grid">
              ${similar.map(s => `
                <button type="button" class="similar-card" data-action="open-detail" data-id="${s.id}">
                  <img src="${thumbImg(s)}" alt="${esc(s.name)}" loading="lazy" decoding="async">
                  <div style="padding:6px;">
                    <div class="p-brand" lang="en" style="font-size:12px;">${esc(s.brand)}</div>
                    <div style="font-weight:700;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(s.name)}</div>
                    <div style="font-weight:800;font-size:12px;color:${th.accent};">₺${s.price.toLocaleString('tr-TR')}</div>
                  </div>
                </button>`).join('')}
            </div>
          </div>` : ''}
        </div>
        <!-- #47 Thumb Zone Sticky Footer -->
        <div class="dialog-footer">
          <button type="button" class="btn btn-subtle btn-icon ${isFav ? 'fav-on' : ''}" data-action="toggle-fav" data-id="${p.id}" title="Favori" aria-label="Favori" aria-pressed="${isFav}">${isFav ? SVG.heartFill : SVG.heart}</button>
          <button type="button" class="btn ${inCart ? 'btn-wa' : 'btn-accent'}" style="flex:1;" data-action="add-cart" data-id="${p.id}">${inCart ? `✓ Sepette (${inCart.qty}) +1` : 'Sepete Ekle'}</button>
          <button type="button" class="btn btn-wa" style="flex:1;" data-action="quick-wa" data-id="${p.id}">${SVG.wa} WhatsApp</button>
          ${STATE.isAdmin ? `<button type="button" class="btn btn-subtle" data-action="admin-open-share" data-id="${p.id}">1:1 / 9:16 Kart</button>` : ''}
        </div>
      </div>`;
    attachImgFallbacks(dlg);
    if (!dlg.open) dlg.showModal();
  }
  STATE.openDetail = openDetail;

  /* --- #51 ADETLİ SEPET + #53 HEDİYE PAKETİ/NOTU --- */
  function addToCart(id, delta) {
    const step = delta || 1;
    const item = STATE.cart.find(x => x.id === id);
    if (item) {
      item.qty += step;
      if (item.qty <= 0) STATE.cart = STATE.cart.filter(x => x.id !== id);
    } else if (step > 0) {
      STATE.cart.push({ id, qty: step });
    }
    saveCart();
    haptic(15);
    updateCartUI();
    render();
    const dlg = document.getElementById('cart-dialog');
    if (dlg && dlg.open) renderCartModal();
  }

  function trackCartOrder(channel) {
    const rows = STATE.cart.map(c => {
      const p = STATE.products.find(x => x.id === c.id);
      return p ? { p, qty: c.qty } : null;
    }).filter(Boolean);
    if (!rows.length) return;
    const qty = rows.reduce((t, r) => t + r.qty, 0);
    const names = rows.map(r => productLabel(r.p)).join(' | ').slice(0, 300);
    trackEvent(`Sepet siparişi (${channel}): ${rows.length} ürün, ${qty} adet`, names);
    rows.slice(0, 10).forEach(r => {
      const lbl = productLabel(r.p);
      trackEvent(`Sepetten sipariş: ${lbl}`, lbl);
    });
  }

  function composeOrderMessage() {
    const rows = STATE.cart.map(c => {
      const p = STATE.products.find(x => x.id === c.id);
      return p ? { p, qty: c.qty } : null;
    }).filter(Boolean);
    const note = (document.getElementById('cart-customer')?.value || '').trim();

    if (!rows.length) {
      let base = 'Merhaba, MIREVÉ | PARFUM kataloğunuzdan sipariş oluşturmak istiyorum.';
      if (note) base += '\nNot: ' + note;
      return base;
    }
    let txt = 'Merhaba, MIREVÉ | PARFUM kataloğunuzdan aşağıdaki ürünleri sipariş vermek istiyorum:\n\n';
    rows.forEach(({ p, qty }, idx) => {
      txt += `${idx + 1}. *${p.brand}* — ${p.name} (${p.ml}) × ${qty} adet\n`;
    });
    if (note) txt += `\n📌 Teslimat / İletişim Notu: ${note}`;
    return txt;
  }

  function updateCartUI() {
    let totalQty = 0, totalPrice = 0;
    STATE.cart.forEach(c => {
      const p = STATE.products.find(x => x.id === c.id);
      if (p) { totalQty += c.qty; totalPrice += p.price * c.qty; }
    });
    const hdrCnt = document.getElementById('header-cart-count');
    if (hdrCnt) hdrCnt.textContent = totalQty;
    const bar = document.getElementById('cart-bar');
    if (bar) {
      bar.classList.toggle('hidden', totalQty === 0);
      const cnt = document.getElementById('cart-count');
      const sub = document.getElementById('cart-subtotal');
      if (cnt) cnt.textContent = totalQty;
      if (sub) sub.textContent = `₺${totalPrice.toLocaleString('tr-TR')}`;
    }
    const waUrl = buildWhatsAppUrl(composeOrderMessage());
    const bWa = document.getElementById('bar-wa-direct');
    const mWa = document.getElementById('modal-wa-direct');
    if (bWa) bWa.href = waUrl;
    if (mWa) mWa.href = waUrl;
  }

  function renderCartModal() {
    const box = document.getElementById('cart-items');
    const totEl = document.getElementById('cart-final-total');
    if (!box) return;
    let total = 0;
    const rows = STATE.cart.map(c => {
      const p = STATE.products.find(x => x.id === c.id);
      if (!p) return '';
      total += p.price * c.qty;
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:#faf6f0;border:1px solid #eadccf;border-radius:12px;padding:8px 10px;">
          <div style="min-width:0;flex:1;">
            <div class="p-brand" lang="en" style="font-size:12px;">${esc(p.brand)}</div>
            <div style="font-weight:700;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.name)}</div>
            <div style="font-size:12px;color:#8f3822;font-weight:800;">₺${(p.price * c.qty).toLocaleString('tr-TR')}</div>
          </div>
          <div class="qty-ctrl">
            <button type="button" class="qty-btn" data-action="cart-qty" data-id="${p.id}" data-delta="-1">−</button>
            <span style="font-weight:800;font-size:12px;min-width:16px;text-align:center;">${c.qty}</span>
            <button type="button" class="qty-btn" data-action="cart-qty" data-id="${p.id}" data-delta="1">+</button>
          </div>
        </div>`;
    }).filter(Boolean);
    box.innerHTML = rows.length ? rows.join('') : '<p style="text-align:center;color:#6e5547;font-size:12.5px;padding:18px 0;">Sepetiniz şu an boş.</p>';
    if (totEl) totEl.textContent = `₺${total.toLocaleString('tr-TR')}`;
    updateCartUI();
  }

  async function openInstagramDM(text) {
    try { await navigator.clipboard.writeText(text); } catch (e) {}
    showToast('✓ Sipariş metni kopyalandı! Instagram DM açılıyor...');
    const h = String(STATE.siteConfig.instagram || '').trim().replace(/^@+/, '');
    const url = h ? `https://ig.me/m/${encodeURIComponent(h)}` : 'https://www.instagram.com/direct/inbox/';
    trackEvent('/order/instagram');
    setTimeout(() => window.open(url, '_blank', 'noopener,noreferrer'), 350);
  }

  /* --- #65 İKİ PARFÜMÜ KARŞILAŞTIR --- */
  function toggleCompare(id) {
    if (STATE.compareIds.includes(id)) {
      STATE.compareIds = STATE.compareIds.filter(x => x !== id);
    } else {
      if (STATE.compareIds.length >= 2) STATE.compareIds.shift();
      STATE.compareIds.push(id);
    }
    updateCompareBar();
    render();
  }
  function updateCompareBar() {
    const bar = document.getElementById('compare-bar');
    const txt = document.getElementById('compare-bar-text');
    if (!bar) return;
    bar.classList.toggle('hidden', STATE.compareIds.length === 0);
    if (txt) txt.textContent = `${STATE.compareIds.length}/2 Parfüm seçildi`;
  }
  function openCompareDialog() {
    if (STATE.compareIds.length < 2) { showToast('Karşılaştırmak için 2 parfüm seçin.'); return; }
    const [a, b] = STATE.compareIds.map(id => STATE.products.find(p => p.id === id)).filter(Boolean);
    if (!a || !b) return;
    const body = document.getElementById('compare-body');
    const col = p => `
      <div class="compare-col">
        <img src="${safeImg(p.img)}" alt="${esc(p.name)}" loading="lazy" decoding="async" style="width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:10px;margin-bottom:8px;">
        <div class="p-brand" lang="en">${esc(p.brand)}</div>
        <div class="editorial-font" style="font-weight:700;font-size:15px;">${esc(p.name)}</div>
        <div style="font-weight:900;font-size:16px;color:var(--price-color);margin:4px 0;">₺${p.price.toLocaleString('tr-TR')}</div>
        <div style="font-size:12px;line-height:1.6;color:#4a3529;">
          <div><b>Cinsiyet:</b> ${esc(p.gender)}</div>
          <div><b>Hacim:</b> ${esc(p.ml)}</div>
          <div><b>Ton:</b> ${esc(p.tone)}</div>
          <div><b>Kalıcılık:</b> ${esc(typeof p.longevity === 'number' ? '%' + p.longevity : p.longevity)}</div>
          <div><b>Yayılım:</b> ${esc(typeof p.sillage === 'number' ? '%' + p.sillage : p.sillage)}</div>
          <div><b>Üst:</b> ${esc(p.notes.top || '-')}</div>
          <div><b>Orta:</b> ${esc(p.notes.mid || '-')}</div>
          <div><b>Alt:</b> ${esc(p.notes.base || '-')}</div>
        </div>
        <button type="button" class="btn btn-accent" style="width:100%;margin-top:8px;" data-action="add-cart" data-id="${p.id}">Sepete Ekle</button>
      </div>`;
    body.innerHTML = `<div class="compare-grid">${col(a)}${col(b)}</div>`;
    attachImgFallbacks(body);
    document.getElementById('compare-dialog').showModal();
  }

  /* --- #67 AKILLI KOKU DANIŞMANI PUANLAMA --- */
  function runAdvisor() {
    const g = document.getElementById('adv-gender').value;
    const s = document.getElementById('adv-season').value;
    const t = document.getElementById('adv-tone').value;
    const maxB = Number(document.getElementById('adv-budget').value) || 99999;
    const sKey = { 'Yaz': 'summer', 'Kış': 'winter', 'İlkbahar': 'spring', 'Sonbahar': 'fall' }[s] || 'summer';

    const scored = getVisiblePool().map(p => {
      let pts = 55;
      const reasons = [];
      if (g === 'Tümü' || p.gender === g || p.gender === 'Unisex') { pts += 15; reasons.push(`${p.gender} profiline uygun`); }
      if (t === 'Tümü' || p.tone === t) { pts += 15; reasons.push(`${p.tone} koku ailesinde`); }
      const sv = Number(p.seasons?.[sKey]) || 50;
      pts += Math.round((sv / 100) * 12);
      if (sv >= 65) reasons.push(`${s} mevsiminde yüksek performanslı`);
      if (p.price <= maxB) { pts += 3; } else { pts -= 25; }
      return { p, pct: Math.min(99, Math.max(50, pts)), reason: reasons.slice(0, 2).join(', ') + '.' };
    }).sort((a, b) => b.pct - a.pct).slice(0, 3);

    const out = document.getElementById('advisor-results');
    out.innerHTML = scored.map(({ p, pct, reason }) => `
      <div style="display:flex;gap:10px;align-items:center;background:#faf6f0;border:1px solid #eadccf;border-radius:14px;padding:9px;cursor:pointer;" role="button" tabindex="0" data-action="open-detail" data-id="${p.id}">
        <img src="${thumbImg(p)}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="54" height="68" style="width:54px;height:68px;object-fit:cover;border-radius:10px;">
        <div style="min-width:0;flex:1;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span class="p-brand" lang="en">${esc(p.brand)}</span>
            <span style="background:#15803d;color:#fff;font-size:12px;font-weight:800;padding:2px 7px;border-radius:999px;">%${pct} Uyumlu</span>
          </div>
          <div style="font-weight:800;font-size:13px;">${esc(p.name)}</div>
          <div style="font-size:12px;color:#5c4334;margin-top:2px;">${esc(reason)}</div>
          <div style="font-weight:800;font-size:12px;color:#8f3822;margin-top:2px;">₺${p.price.toLocaleString('tr-TR')}</div>
        </div>
      </div>`).join('');
    attachImgFallbacks(out);
  }

  /* --- #76 WEB SHARE API --- */
  async function webShareProduct(id) {
    const p = STATE.products.find(x => x.id === id);
    if (!p) return;
    const url = `${window.location.origin}${window.location.pathname}?urun=${p.id}`;
    const text = `${p.brand} — ${p.name} (${p.ml}) • MIREVÉ | PARFUM`;
    if (navigator.share) {
      try { await navigator.share({ title: text, text, url }); return; } catch (e) {}
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); showToast('✓ Ürün linki kopyalandı!'); } catch (e) {}
  }

  /* --- #86 LAZY LOAD ADMIN.JS --- */
  function loadAdminScript() {
    return new Promise((resolve, reject) => {
      if (window.MIREVE_ADMIN) { resolve(window.MIREVE_ADMIN); return; }
      const s = document.createElement('script');
      s.src = './admin.js?v=' + APP_VER;
      s.onload = () => resolve(window.MIREVE_ADMIN);
      s.onerror = () => reject(new Error('admin.js yüklenemedi'));
      document.body.appendChild(s);
    });
  }

  /* --- #41 PWA & iOS UYGULAMA YÜKLEME REHBERİ --- */
  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  async function handlePwaInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch (e) {}
      deferredInstallPrompt = null;
      return;
    }
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const body = document.getElementById('pwa-install-body');
    if (!body) return;
    if (isIOS) {
      body.innerHTML = `
        <p style="margin:0 0 10px;">iPhone / iPad cihazlarda Apple gereği yükleme işlemi Safari üzerinden 2 adımda yapılır:</p>
        <div class="form-section" style="gap:8px;margin-bottom:10px;">
          <div><b>1. Adım:</b> Safari ekranının altındaki <b>Paylaş (⬆️)</b> simgesine dokunun.</div>
          <div><b>2. Adım:</b> Açılan menüde aşağı kaydırıp <b>"Ana Ekrana Ekle" (➕)</b> seçeneğine dokunun ve <b>Ekle</b> deyin.</div>
        </div>
        <p style="margin:0;font-size:12px;color:#6e5547;">Not: Instagram/WhatsApp içinden açtıysanız önce sağ alttaki pusula ikonuyla <b>Safari'de Aç</b> yapın.</p>`;
    } else {
      body.innerHTML = `
        <p style="margin:0 0 10px;">MIREVÉ | PARFUM kataloğunu telefonunuza uygulama olarak eklemek için:</p>
        <div class="form-section" style="gap:8px;">
          <div><b>1. Adım:</b> Tarayıcının sağ üstündeki <b>⋮ (Menü)</b> simgesine dokunun.</div>
          <div><b>2. Adım:</b> <b>"Ana ekrana ekle"</b> veya <b>"Uygulamayı yükle"</b> seçeneğine dokunun.</div>
        </div>`;
    }
    document.getElementById('pwa-install-dialog').showModal();
  }

  /* --- #29 MERKEZİ EVENT DELEGATION (ZERO INLINE ONCLICK) --- */
  function bindEvents() {
    // Backdrop click + Aşağı sürükleyerek kapatma (Swipe-to-Close)
    document.querySelectorAll('dialog.app-dialog').forEach(dlg => {
      dlg.addEventListener('click', e => {
        if (e.target === dlg) dlg.close();
      });

      let startY = 0, currentY = 0, dragging = false, activeSheet = null;

      dlg.addEventListener('touchstart', e => {
        if (e.touches.length !== 1) return;
        const sheet = dlg.querySelector('.dialog-sheet');
        if (!sheet) return;
        const body = sheet.querySelector('.dialog-body');
        const onHandleOrHeader = Boolean(e.target.closest('.sheet-handle, .dialog-header'));
        if (!onHandleOrHeader && body && body.scrollTop > 2) return;
        startY = e.touches[0].clientY;
        currentY = 0;
        dragging = true;
        activeSheet = sheet;
        activeSheet.style.transition = 'none';
      }, { passive: true });

      dlg.addEventListener('touchmove', e => {
        if (!dragging || !activeSheet) return;
        const dy = e.touches[0].clientY - startY;
        if (dy > 0) {
          currentY = dy;
          activeSheet.style.transform = `translateY(${dy}px)`;
          if (e.cancelable) e.preventDefault();
        } else {
          dragging = false;
          activeSheet.style.transform = '';
          activeSheet.style.transition = '';
        }
      }, { passive: false });

      const endDrag = () => {
        if (!dragging || !activeSheet) return;
        dragging = false;
        const sheet = activeSheet;
        activeSheet = null;
        sheet.style.transition = 'transform 0.22s ease';
        if (currentY > 85) {
          sheet.style.transform = 'translateY(100%)';
          setTimeout(() => {
            dlg.close();
            sheet.style.transform = '';
            sheet.style.transition = '';
          }, 180);
        } else {
          sheet.style.transform = '';
          setTimeout(() => { sheet.style.transition = ''; }, 220);
        }
        currentY = 0;
      };

      dlg.addEventListener('touchend', endDrag, { passive: true });
      dlg.addEventListener('touchcancel', endDrag, { passive: true });
    });

    // Klavye: role="button" olan (yerel düğme olmayan) öğeler Enter / Boşluk ile açılsın
    document.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      const t = e.target;
      if (!t || t.nodeType !== 1 || t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'INPUT') return;
      if (t.getAttribute('role') === 'button' && t.hasAttribute('data-action')) {
        e.preventDefault();
        t.click();
      }
    });

    // Global click delegation
    document.addEventListener('click', e => {
      if (e.target.closest('#bar-wa-direct, #modal-wa-direct')) trackCartOrder('WhatsApp');
    });
    document.addEventListener('click', async e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const act = btn.dataset.action;
      const id = Number(btn.dataset.id);

      if (act === 'open-detail') {
        openDetail(id);
      } else if (act === 'close-dialog') {
        const t = document.getElementById(btn.dataset.target);
        if (t && t.open) t.close();
      } else if (act === 'add-cart') {
        e.stopPropagation();
        addToCart(id, 1);
        showToast('✓ Sepete eklendi');
      } else if (act === 'cart-qty') {
        addToCart(id, Number(btn.dataset.delta));
      } else if (act === 'clear-cart') {
        STATE.cart = [];
        saveCart();
        updateCartUI();
        renderCartModal();
        render();
      } else if (act === 'open-cart') {
        renderCartModal();
        document.getElementById('cart-dialog').showModal();
      } else if (act === 'cart-ig') {
        trackCartOrder('Instagram');
        openInstagramDM(composeOrderMessage());
      } else if (act === 'general-ig') {
        openInstagramDM('Merhaba, MIREVÉ | PARFUM kataloğunuzdan sipariş vermek istiyorum.');
      } else if (act === 'quick-wa') {
        e.stopPropagation();
        const p = STATE.products.find(x => x.id === id);
        if (p) {
          { const lbl = productLabel(p); trackEvent('WhatsApp: ' + lbl, lbl); }
          window.open(buildWhatsAppUrl(`Merhaba, MIREVÉ | PARFUM kataloğunuzdan bu ürün için sipariş vermek istiyorum:\n• *${p.brand}* — ${p.name} (${p.ml})`), '_blank', 'noopener,noreferrer');
        }
      } else if (act === 'toggle-fav') {
        e.stopPropagation();
        if (STATE.favorites.includes(id)) STATE.favorites = STATE.favorites.filter(x => x !== id);
        else { STATE.favorites.push(id); haptic(12); }
        saveFavs();
        render();
        const dd = document.getElementById('detail-dialog');
        if (dd && dd.open) openDetail(id);
      } else if (act === 'toggle-fav-filter') {
        STATE.onlyFavorites = !STATE.onlyFavorites;
        render();
      } else if (act === 'toggle-compare') {
        e.stopPropagation();
        toggleCompare(id);
      } else if (act === 'clear-compare') {
        STATE.compareIds = [];
        updateCompareBar();
        render();
      } else if (act === 'open-compare') {
        openCompareDialog();
      } else if (act === 'set-gender') {
        STATE.onlyFavorites = false;
        STATE.activeGender = btn.dataset.val;
        render();
      } else if (act === 'set-accord') {
        STATE.activeAccord = btn.dataset.val;
        render();
      } else if (act === 'set-brand') {
        STATE.activeBrand = btn.dataset.val;
        render();
      } else if (act === 'quick-search' || act === 'search-note') {
        const val = btn.dataset.val;
        const inp = document.getElementById('search-input');
        if (inp) inp.value = val;
        STATE.searchQuery = val;
        saveSearchHist(val);
        const dd = document.getElementById('detail-dialog');
        if (dd && dd.open) dd.close();
        render();
      } else if (act === 'clear-search') {
        const inp = document.getElementById('search-input');
        if (inp) inp.value = '';
        STATE.searchQuery = '';
        document.getElementById('search-clear-btn').classList.add('hidden');
        render();
      } else if (act === 'remove-filter') {
        const k = btn.dataset.key;
        if (k === 'search') { STATE.searchQuery = ''; const inp = document.getElementById('search-input'); if (inp) inp.value = ''; }
        else if (k === 'brand') STATE.activeBrand = 'Tümü';
        else if (k === 'gender') STATE.activeGender = 'Tümü';
        else if (k === 'accord') STATE.activeAccord = 'Tümü';
        else if (k === 'ml') STATE.activeMl = 'Tümü';
        else if (k === 'fav') STATE.onlyFavorites = false;
        render();
      } else if (act === 'reset-filters') {
        STATE.searchQuery = ''; STATE.activeBrand = 'Tümü'; STATE.activeGender = 'Tümü';
        STATE.activeAccord = 'Tümü'; STATE.activeMl = 'Tümü'; STATE.onlyFavorites = false; STATE.activeSort = 'az';
        const inp = document.getElementById('search-input'); if (inp) inp.value = '';
        const ss = document.getElementById('sort-select'); if (ss) ss.value = 'az';
        render();
      } else if (act === 'bio-deals') {
        STATE.activeSort = 'discount-desc';
        const ss = document.getElementById('sort-select'); if (ss) ss.value = 'discount-desc';
        render();
        document.getElementById('content-area')?.scrollIntoView({ behavior: 'smooth' });
      } else if (act === 'bio-bestsellers') {
        STATE.activeSort = 'default'; STATE.activeBrand = 'Tümü'; STATE.activeGender = 'Tümü';
        const ss = document.getElementById('sort-select'); if (ss) ss.value = 'default';
        render();
        document.getElementById('content-area')?.scrollIntoView({ behavior: 'smooth' });
      } else if (act === 'open-pwa-install') {
        handlePwaInstall();
      } else if (act === 'open-advisor') {
        document.getElementById('advisor-dialog').showModal();
      } else if (act === 'run-advisor') {
        runAdvisor();
      } else if (act === 'web-share') {
        webShareProduct(id);
      } else if (act === 'toggle-filters') {
        const drw = document.getElementById('advanced-filters-drawer');
        if (drw) {
          const willOpen = drw.classList.contains('hidden');
          drw.classList.toggle('hidden', !willOpen);
          btn.classList.toggle('active', willOpen);
          btn.setAttribute('aria-expanded', String(willOpen));
        }
      } else if (act === 'focus-search') {
        const inp = document.getElementById('search-input');
        if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
      } else if (act === 'scroll-top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (act === 'switch-theme') {
        switchTheme(btn.dataset.themeId, true);
      } else if (act.startsWith('admin-') && IS_ADMIN_PAGE) {
        try {
          const adm = await loadAdminScript();
          adm.handleAction(act, btn);
        } catch (err) {
          showToast('Yönetici modülü yüklenemedi: ' + err.message, true);
        }
      }
    });

    /* #35 Arama Kutusuna 200ms Debounce */
    const sInp = document.getElementById('search-input');
    let searchTimer = null;
    if (sInp) {
      sInp.addEventListener('input', () => {
        const v = sInp.value;
        document.getElementById('search-clear-btn').classList.toggle('hidden', !v);
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          STATE.searchQuery = v;
          if (v.trim().length >= 3) saveSearchHist(v);
          render();
        }, 200);
      });
    }

    document.getElementById('brand-filter-select')?.addEventListener('change', e => {
      STATE.activeBrand = e.target.value;
      render();
    });
    document.getElementById('sort-select')?.addEventListener('change', e => {
      STATE.activeSort = e.target.value;
      render();
    });
    document.getElementById('ml-select')?.addEventListener('change', e => {
      STATE.activeMl = e.target.value;
      render();
    });

    document.getElementById('cart-customer')?.addEventListener('input', updateCartUI);

    /* #45 Sticky Mini Arama + #46 Yukarı Çık Butonu */
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      document.getElementById('back-to-top')?.classList.toggle('visible', y > 480);
      document.getElementById('sticky-mini-search')?.classList.toggle('visible', y > 260);
    }, { passive: true });

    /* #90 Ağ Bağlantısı Uyarısı */
    const syncOnline = () => {
      document.getElementById('offline-banner')?.classList.toggle('hidden', navigator.onLine !== false);
    };
    window.addEventListener('online', () => { syncOnline(); showToast('✓ İnternet bağlantısı geri geldi.'); });
    window.addEventListener('offline', () => { syncOnline(); showToast('İnternet bağlantısı kesildi.', true); });
    syncOnline();
  }

  /* --- BAŞLATMA --- */
  async function init() {
    document.getElementById('search-icon-slot').innerHTML = SVG.search;
    renderBackdrop();
    renderHeader();
    renderSkeleton();
    bindEvents();
    loadLocalLists();
    /* Eski PIN akışından kalan yerel anahtarları temizle */
    try { localStorage.removeItem('pd_admin_pin_hash'); sessionStorage.removeItem('pd_admin_ok'); } catch (e) {}
    /* Eski sürümlerin açık metin kalıcı token kaydını hiçbir sayfada bırakma (bildirim yönetim sayfasında bir kez) */
    try {
      if (localStorage.getItem('pd_gh_token') !== null) {
        localStorage.removeItem('pd_gh_token');
        localStorage.setItem('pd_gh_legacy_note', '1');
      }
    } catch (e) {}

    try {
      /* #39 Sadece sürüm tabanlı önbellek kırıcı (Date.now() yok) */
      const res = await fetch('./products.json?v=' + APP_VER);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (data.config) {
        STATE.siteConfig = Object.assign(STATE.siteConfig, data.config);
        if (data.config.campaign) STATE.siteConfig.campaign = Object.assign(STATE.siteConfig.campaign, data.config.campaign);
        delete STATE.siteConfig.adminPinHash; // eski PIN alanı artık kullanılmıyor
      }
      const list = Array.isArray(data) ? data : (data.products || []);
      STATE.products = list.map(normalizeProduct);
      // Yalnız yönetim sayfasında değişiklik özeti için ilk durum kopyası gerekir; herkese açık sayfada kopya yok
      if (window.MIREVE_ADMIN_PAGE) STATE.initialProductsSnapshot = JSON.parse(JSON.stringify(STATE.products));
    } catch (err) {
      document.getElementById('content-area').innerHTML = `
        <div class="empty-state">
          <h3>Katalog Yüklenemedi</h3>
          <p style="font-size:12px;color:var(--muted);">${esc(err.message)} — products.json dosyasının mevcut olduğundan emin olun.</p>
        </div>`;
      showToast('Katalog yüklenirken hata oluştu.', true);
      return;
    }

    // URL parametrelerini uygula (#72)
    const params = new URLSearchParams(window.location.search);
    if (params.get('marka')) STATE.activeBrand = params.get('marka');
    if (params.get('cinsiyet')) STATE.activeGender = params.get('cinsiyet');
    if (params.get('ara')) {
      STATE.searchQuery = params.get('ara');
      const inp = document.getElementById('search-input');
      if (inp) inp.value = STATE.searchQuery;
    }

    switchTheme(params.get('alt') || STATE.siteConfig.layout || 'mobile-app', false);
    renderHeader();
    renderCampaignBanner();
    updateCartUI();
    updateJsonLD();
    render();
    setupInfiniteScroll();
    if (window.setSnowActive) window.setSnowActive(STATE.siteConfig.snowEffect !== false);
    if (!IS_ADMIN_PAGE) { clearAdminSession(); loadAnalytics(STATE.siteConfig.analyticsCode); }

    const openId = Number(params.get('urun'));
    if (openId && STATE.products.some(p => p.id === openId)) {
      setTimeout(() => openDetail(openId), 120);
    }

    /* Yönetici modu yalnız yönetim sayfasında ve yalnız GitHub token doğrulanınca açılır */
    if (IS_ADMIN_PAGE && window.top !== window.self) return; // çerçeve içinde yönetim modülü yüklenmez
    if (IS_ADMIN_PAGE) {
      loadAdminScript()
        .then(adm => adm.initAdminPage())
        .catch(() => showToast('Yönetici modülü yüklenemedi.', true));
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();

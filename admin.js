/* MIREVÉ | PARFUM v28 — Lazy-Loaded Yönetici Modülü (#86) */
(function () {
  'use strict';

  const S = window.MIREVE;
  // Yalnız yönetim sayfası (data-admin-page="1") üzerinde çalışır
  if (!S || !window.MIREVE_ADMIN_PAGE) return;
  const { esc, safeImg, showToast, getDiscountInfo, normalizeProduct } = S;

  let pendingSingle = null; // { img, thumb } — yeni seçilen, henüz yüklenmemiş görsel
  let shareProductId = null;
  let shareFormat = '9:16'; // #74 Sadece Yöneticide: '9:16' veya '1:1'

  function markChanged() {
    S.hasUnsavedChanges = true;
    const st = document.getElementById('publish-status');
    if (st) st.textContent = '⚠ Kaydedilmemiş değişiklikler var — "Canlıya Yayınla" ile yayınlayın.';
  }

  function updateKPI() {
    const prods = S.products;
    const brands = new Set(prods.map(p => p.brand));
    const stock = prods.reduce((a, p) => a + (Number(p.stock) || 0), 0);
    const val = prods.reduce((a, p) => a + (Number(p.price) || 0) * (Number(p.stock) || 0), 0);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('stat-total', prods.length);
    set('stat-brands', brands.size);
    set('stat-stock', stock);
    set('stat-value', '₺' + val.toLocaleString('tr-TR'));
  }

  /* --- #92 SÜRÜKLE-BIRAK SIRALAMA --- */
  let dragSrcId = null;
  function bindDragDrop() {
    const grid = document.getElementById('product-grid');
    if (!grid || !S.isAdmin) return;
    grid.querySelectorAll('.p-card[data-drag-id]').forEach(card => {
      card.addEventListener('dragstart', e => {
        dragSrcId = Number(card.dataset.dragId);
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        grid.querySelectorAll('.drag-over').forEach(x => x.classList.remove('drag-over'));
      });
      card.addEventListener('dragover', e => {
        e.preventDefault();
        card.classList.add('drag-over');
      });
      card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
      card.addEventListener('drop', e => {
        e.preventDefault();
        card.classList.remove('drag-over');
        const targetId = Number(card.dataset.dragId);
        if (!dragSrcId || dragSrcId === targetId) return;
        const fromIdx = S.products.findIndex(p => p.id === dragSrcId);
        const toIdx = S.products.findIndex(p => p.id === targetId);
        if (fromIdx < 0 || toIdx < 0) return;
        const [moved] = S.products.splice(fromIdx, 1);
        S.products.splice(toIdx, 0, moved);
        markChanged();
        showToast('✓ Sıralama güncellendi');
        S.render();
      });
    });
  }

  /* --- #84 TOKEN SAKLAMA ---
     İki seçenek var, açık metin kalıcı saklama YOK:
       (a) Yalnız oturum: çözülmüş/girilmiş token sessionStorage'da (sekme kapanınca silinir).
       (b) Şifreli kasa: token, kullanıcının belirlediği şifreden PBKDF2-SHA-256 ile türetilen
           AES-GCM-256 anahtarıyla şifrelenip localStorage'a yazılır. Şifre ve çözülmüş token
           asla localStorage'a yazılmaz. */
  const GH_NAME_RE = /^[A-Za-z0-9._-]{1,100}$/;
  const SESSION_TOKEN_KEY = 'pd_gh_token';      // yalnız sessionStorage
  const LEGACY_PLAIN_KEY = 'pd_gh_token';       // eski düz localStorage kaydı (silinir)
  const LEGACY_NOTE_KEY = 'pd_gh_legacy_note';  // app.js eski kaydı sildiyse bir kez bildir
  const VAULT_KEY = 'pd_gh_vault';
  const FAIL_KEY = 'pd_gh_vault_fail';          // yalnız { n, until } — sır içermez
  const VAULT_VER = 1;
  const KDF_ITER = 600000;
  const KDF_ITER_MAX = 5000000;
  const MIN_PASS = 8;

  function getGhCreds() {
    const owner = localStorage.getItem('pd_gh_owner') || '';
    const repo = localStorage.getItem('pd_gh_repo') || '';
    let token = '';
    try { token = sessionStorage.getItem(SESSION_TOKEN_KEY) || ''; } catch (e) {}
    return { owner, repo, token };
  }

  function saveGhSession(owner, repo, token) {
    localStorage.setItem('pd_gh_owner', owner);
    localStorage.setItem('pd_gh_repo', repo);
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
  }

  function clearGhToken() {
    try { sessionStorage.removeItem(SESSION_TOKEN_KEY); } catch (e) {}
  }

  /* Eski sürümlerden kalan açık metin token'ı ve ilgili bayrağı sil. Silindiyse true döner. */
  function purgeLegacyPlainToken() {
    let removed = false;
    try {
      if (localStorage.getItem(LEGACY_PLAIN_KEY) !== null) { localStorage.removeItem(LEGACY_PLAIN_KEY); removed = true; }
      if (localStorage.getItem(LEGACY_NOTE_KEY) !== null) { localStorage.removeItem(LEGACY_NOTE_KEY); removed = true; }
      localStorage.removeItem('pd_gh_session_only');
    } catch (e) {}
    return removed;
  }

  /* --- Şifreli kasa (Web Crypto) --- */
  const te = new TextEncoder();
  const td = new TextDecoder();
  const cryptoOk = !!(window.crypto && crypto.subtle && window.isSecureContext !== false);

  function toB64(u8) { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function fromB64(b) { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function vaultAad(owner, repo) { return te.encode('mireve-gh-vault|v' + VAULT_VER + '|' + owner + '|' + repo); }

  async function deriveVaultKey(pass, salt, iter) {
    const base = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  async function createVault(owner, repo, token, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveVaultKey(pass, salt, KDF_ITER);
    const ct = new Uint8Array(await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: vaultAad(owner, repo), tagLength: 128 }, key, te.encode(token)));
    const rec = {
      v: VAULT_VER, kdf: 'PBKDF2-SHA-256', iter: KDF_ITER, cipher: 'AES-GCM-256',
      salt: toB64(salt), iv: toB64(iv), ct: toB64(ct), owner, repo, created: new Date().toISOString()
    };
    localStorage.setItem(VAULT_KEY, JSON.stringify(rec));
    resetFails();
  }

  /* Geçerli bir kasa kaydı döndürür; yoksa null, bozuksa { corrupt: true } */
  function readVault() {
    let raw = null;
    try { raw = localStorage.getItem(VAULT_KEY); } catch (e) { return null; }
    if (!raw) return null;
    try {
      const r = JSON.parse(raw);
      const ok = r && r.v === VAULT_VER && r.kdf === 'PBKDF2-SHA-256' &&
        Number.isInteger(r.iter) && r.iter >= KDF_ITER && r.iter <= KDF_ITER_MAX &&
        typeof r.salt === 'string' && fromB64(r.salt).length === 16 &&
        typeof r.iv === 'string' && fromB64(r.iv).length === 12 &&
        typeof r.ct === 'string' && fromB64(r.ct).length > 16 &&
        GH_NAME_RE.test(r.owner || '') && GH_NAME_RE.test(r.repo || '');
      return ok ? r : { corrupt: true };
    } catch (e) { return { corrupt: true }; }
  }

  /* Doğru şifrede token'ı döndürür; yanlış şifrede (GCM etiket hatası) 'BAD_PASS' fırlatır */
  async function openVault(rec, pass) {
    const key = await deriveVaultKey(pass, fromB64(rec.salt), rec.iter);
    try {
      const pt = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromB64(rec.iv), additionalData: vaultAad(rec.owner, rec.repo), tagLength: 128 },
        key, fromB64(rec.ct));
      return td.decode(pt);
    } catch (e) {
      throw new Error('BAD_PASS');
    }
  }

  function forgetVault() {
    try { localStorage.removeItem(VAULT_KEY); localStorage.removeItem(FAIL_KEY); } catch (e) {}
    clearGhToken();
  }

  /* --- Yanlış şifre sayacı: 3. hatadan sonra 2/4/8… sn, en çok 60 sn (yenilemede korunur) --- */
  function readFails() {
    try {
      const f = JSON.parse(localStorage.getItem(FAIL_KEY) || 'null');
      if (f && Number.isFinite(f.n) && Number.isFinite(f.until)) return f;
    } catch (e) {}
    return { n: 0, until: 0 };
  }
  function resetFails() { try { localStorage.removeItem(FAIL_KEY); } catch (e) {} }
  function recordFail() {
    const f = readFails();
    const n = f.n + 1;
    const delay = n >= 3 ? Math.min(60, Math.pow(2, n - 2)) : 0;
    const rec = { n, until: Date.now() + delay * 1000 };
    try { localStorage.setItem(FAIL_KEY, JSON.stringify(rec)); } catch (e) {}
    return { n, delay };
  }
  function lockRemaining() { return Math.max(0, Math.ceil((readFails().until - Date.now()) / 1000)); }

  /* --- Şifre gücü (yalnız uyarı; en az 8 karakter zorunlu) --- */
  const COMMON_PASS = ['12345678', '123456789', '1234567890', 'password', 'password1', 'qwertyui', 'qwerty123', 'sifre123', 'şifre123', '11111111', '00000000', 'abcd1234', 'mireve123', 'parfum123'];
  function passStrength(p) {
    if (!p) return { level: 'none', msg: '' };
    if (p.length < MIN_PASS) return { level: 'short', msg: 'En az ' + MIN_PASS + ' karakter gerekli (' + p.length + '/' + MIN_PASS + ').' };
    const classes = [/[a-zçğıöşü]/, /[A-ZÇĞİÖŞÜ]/, /[0-9]/, /[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/].filter(r => r.test(p)).length;
    const lower = p.toLowerCase();
    if (COMMON_PASS.includes(lower) || /^(.)\1+$/.test(p) || (/^(0123|1234|abcd|qwer)/i.test(p) && p.length < 12)) {
      return { level: 'weak', msg: 'Zayıf şifre: çok yaygın veya tahmin edilebilir. Daha uzun ve rastgele bir şifre seçin.' };
    }
    if (p.length < 12 && classes < 3) {
      return { level: 'weak', msg: 'Zayıf şifre: en az 12 karakter ya da harf, rakam ve sembol karışımı önerilir. Cihazınıza erişen biri zayıf şifreyi deneyerek bulabilir.' };
    }
    return { level: 'ok', msg: 'Şifre gücü yeterli görünüyor.' };
  }

  /* --- GİRİŞ KAPISI: GitHub token doğrulaması ---
     Token, GitHub API'ye yapılan bir GET ile doğrulanır ve depoda yazma (push) yetkisi aranır.
     Not: Bu istemci tarafı bir kapıdır; asıl yetki kontrolünü yayınlama sırasında GitHub yapar. */
  async function verifyGitHubAccess(owner, repo, token) {
    if (!owner || !repo || !token) {
      return { ok: false, msg: 'GitHub kullanıcı adı, depo adı ve token zorunludur.' };
    }
    if (!GH_NAME_RE.test(owner) || !GH_NAME_RE.test(repo)) {
      return { ok: false, msg: 'Kullanıcı/depo adı geçersiz karakter içeriyor.' };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    let res;
    try {
      res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
        method: 'GET',
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
        cache: 'no-store',
        signal: ctrl.signal
      });
    } catch (err) {
      return {
        ok: false,
        msg: 'GitHub\'a ulaşılamadı (ağ hatası veya zaman aşımı). Token doğrulanamadığı için yönetici modu açılmadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'
      };
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 401) return { ok: false, msg: 'Token geçersiz veya süresi dolmuş (401).' };
    if (res.status === 404) return { ok: false, msg: 'Depo bulunamadı ya da bu token\'ın depoya erişimi yok (404).' };
    if (res.status === 403) return { ok: false, msg: 'GitHub erişimi reddetti veya istek limiti aşıldı (403). Biraz sonra tekrar deneyin.' };
    if (!res.ok) return { ok: false, msg: 'GitHub beklenmeyen yanıt verdi (HTTP ' + res.status + ').' };
    let meta = null;
    try { meta = await res.json(); } catch (e) {}
    if (!meta || !meta.permissions || meta.permissions.push !== true) {
      return { ok: false, msg: 'Bu token ile depoda yazma (push) yetkiniz yok. Yönetici modu açılmadı.' };
    }
    // Klasik token'larda kapsam başlığı varsa yazma kapsamını da kontrol et
    const scopes = res.headers.get('X-OAuth-Scopes');
    if (scopes !== null && scopes.trim() !== '') {
      const list = scopes.split(',').map(x => x.trim());
      const needed = meta.private ? ['repo'] : ['repo', 'public_repo'];
      if (!needed.some(n => list.includes(n))) {
        return { ok: false, msg: 'Token\'ın depoya yazma kapsamı yok (repo / public_repo gerekli).' };
      }
    }
    return { ok: true };
  }

  /* --- GİRİŞ EKRANI (token formu / şifreyle kasa açma formu) --- */
  const $ = id => document.getElementById(id);
  let lockTimer = null;

  function setMsg(id, msg) {
    const el = $(id);
    if (!el) { if (msg) showToast(msg, true); return; }
    el.textContent = msg || '';
    el.classList.toggle('hidden', !msg);
  }
  function showLoginError(msg) { setMsg('admin-login-error', msg); }
  function showUnlockError(msg) { setMsg('login-unlock-error', msg); }
  function showNotice(msg) { setMsg('login-notice', msg); }

  function setBusy(btnId, busy, idleText, busyText) {
    const b = $(btnId);
    if (!b) return;
    b.disabled = !!busy;
    b.textContent = busy ? busyText : idleText;
  }

  /* panel: 'unlock' (yalnız şifre) veya 'token' */
  function showPanel(panel) {
    const vault = readVault();
    const hasVault = !!(vault && !vault.corrupt);
    const unlock = panel === 'unlock' && hasVault && cryptoOk;
    $('admin-unlock-form')?.classList.toggle('hidden', !unlock);
    $('admin-login-form')?.classList.toggle('hidden', unlock);
    $('login-use-vault')?.classList.toggle('hidden', unlock || !hasVault || !cryptoOk);
    if (unlock) {
      const r = $('login-unlock-repo');
      if (r) r.textContent = ' (' + vault.owner + '/' + vault.repo + ')';
      updateLockUi();
      setTimeout(() => $('login-unlock-pass')?.focus(), 80);
    } else {
      const gh = getGhCreds();
      const o = $('login-gh-owner');
      const r = $('login-gh-repo');
      if (o && !o.value) o.value = gh.owner;
      if (r && !r.value) r.value = gh.repo;
      syncRememberUi();
      setTimeout(() => $(o && o.value && r && r.value ? 'login-gh-token' : 'login-gh-owner')?.focus(), 80);
    }
    return unlock ? 'unlock' : 'token';
  }

  function openLoginDialog(panel) {
    const dlg = $('admin-login-dialog');
    if (!dlg) return;
    const vault = readVault();
    showPanel(panel || (vault && !vault.corrupt ? 'unlock' : 'token'));
    if (!dlg.open) dlg.showModal();
  }

  function syncRememberUi() {
    const cb = $('login-remember');
    if (cb && !cryptoOk) {
      cb.checked = false;
      cb.disabled = true;
      const h = $('login-remember-hint');
      if (h) h.textContent = 'Bu tarayıcı Web Crypto desteklemediği (veya sayfa güvenli bağlamda açılmadığı) için şifreli kasa kullanılamıyor; token yalnız bu oturumda tutulur.';
    }
    const on = !!(cb && cb.checked);
    const hint = $('login-remember-hint');
    if (hint && cryptoOk) {
      hint.textContent = on
        ? 'Token, yalnız bu şifreyle açılabilen şifreli bir kasada bu tarayıcıya kaydedilir; şifre hiçbir yere kaydedilmez.'
        : 'İşaretlemezseniz token yalnız bu sekmede tutulur ve sekme kapanınca silinir.';
    }
    $('login-remember-fields')?.classList.toggle('hidden', !on);
    const p1 = $('login-new-pass');
    const p2 = $('login-new-pass2');
    if (p1) p1.required = on;
    if (p2) p2.required = on;
    if (!on) { if (p1) p1.value = ''; if (p2) p2.value = ''; }
    syncStrength();
  }

  function syncStrength() {
    const el = $('login-pass-strength');
    if (!el) return;
    const s = passStrength($('login-new-pass')?.value || '');
    el.textContent = s.msg;
    el.classList.toggle('weak', s.level === 'weak' || s.level === 'short');
    el.classList.toggle('ok', s.level === 'ok');
  }

  function updateLockUi() {
    clearInterval(lockTimer);
    const btn = $('admin-unlock-submit');
    const tick = () => {
      const left = lockRemaining();
      if (left > 0) {
        setMsg('login-unlock-wait', 'Çok fazla hatalı deneme. ' + left + ' sn sonra tekrar deneyebilirsiniz.');
        if (btn) btn.disabled = true;
      } else {
        clearInterval(lockTimer);
        setMsg('login-unlock-wait', '');
        if (btn && btn.textContent !== 'Açılıyor...') btn.disabled = false;
      }
    };
    tick();
    if (lockRemaining() > 0) lockTimer = setInterval(tick, 500);
  }

  function togglePassVisibility(btn) {
    const inp = $(btn.dataset.passToggle);
    if (!inp) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', show ? 'true' : 'false');
    const what = inp.id === 'login-gh-token' ? 'Token\'ı' : 'Şifreyi';
    btn.setAttribute('aria-label', what + (show ? ' gizle' : ' göster'));
    btn.textContent = show ? 'Gizle' : 'Göster';
  }

  function resetPassVisibility() {
    document.querySelectorAll('#admin-login-dialog [data-pass-toggle]').forEach(b => {
      const inp = $(b.dataset.passToggle);
      if (inp && inp.type !== 'password') togglePassVisibility(b);
    });
  }

  /* Token ile giriş (+ isteğe bağlı şifreli kasa oluşturma) */
  async function handleLoginSubmit(e) {
    e.preventDefault();
    const owner = $('login-gh-owner').value.trim();
    const repo = $('login-gh-repo').value.trim();
    const tokenInp = $('login-gh-token');
    const token = tokenInp.value.trim();
    const remember = !!$('login-remember')?.checked && cryptoOk;
    const p1 = $('login-new-pass');
    const p2 = $('login-new-pass2');
    showLoginError('');
    if (!owner || !repo || !token) { showLoginError('GitHub kullanıcı adı, depo adı ve token zorunludur.'); (!owner ? $('login-gh-owner') : !repo ? $('login-gh-repo') : tokenInp).focus(); return; }
    if (remember) {
      if (p1.value.length < MIN_PASS) { showLoginError('Şifre en az ' + MIN_PASS + ' karakter olmalı.'); p1.focus(); return; }
      if (p1.value !== p2.value) { showLoginError('Şifreler uyuşmuyor. Aynı şifreyi iki kez girin.'); p2.focus(); return; }
    }
    setBusy('admin-login-submit', true, 'Doğrula ve Giriş Yap', 'Doğrulanıyor...');
    try {
      const v = await verifyGitHubAccess(owner, repo, token);
      if (!v.ok) { showLoginError(v.msg); tokenInp.focus(); return; }
      saveGhSession(owner, repo, token);
      let vaultMsg = '';
      if (remember) {
        try {
          await createVault(owner, repo, token, p1.value);
          vaultMsg = ' Token bu cihazda şifreli olarak kaydedildi.';
        } catch (err) {
          vaultMsg = ' (Şifreli kasa oluşturulamadı; token yalnız bu oturumda tutuluyor.)';
        }
      }
      tokenInp.value = '';
      if (p1) p1.value = '';
      if (p2) p2.value = '';
      resetPassVisibility();
      showNotice('');
      $('admin-login-dialog')?.close();
      enableAdminMode(vaultMsg);
    } finally {
      setBusy('admin-login-submit', false, 'Doğrula ve Giriş Yap', 'Doğrulanıyor...');
    }
  }

  /* Kayıtlı kasayı şifreyle aç */
  async function handleUnlockSubmit(e) {
    e.preventDefault();
    const passInp = $('login-unlock-pass');
    const pass = passInp.value;
    showUnlockError('');
    if (lockRemaining() > 0) { updateLockUi(); return; }
    if (!pass) { showUnlockError('Şifrenizi girin.'); passInp.focus(); return; }
    const rec = readVault();
    if (!rec || rec.corrupt) {
      if (rec && rec.corrupt) forgetVault();
      showNotice('Kayıtlı şifreli kasa okunamadı ve silindi. Token ile yeniden giriş yapın.');
      showPanel('token');
      return;
    }
    setBusy('admin-unlock-submit', true, 'Şifreyle Giriş Yap', 'Açılıyor...');
    let token = '';
    try {
      try {
        token = await openVault(rec, pass);
      } catch (err) {
        if (err && err.message === 'BAD_PASS') {
          const f = recordFail();
          passInp.value = '';
          showUnlockError('Şifre hatalı.' + (f.delay ? ' Yeni deneme için ' + f.delay + ' sn bekleyin.' : (f.n === 2 ? ' Bir sonraki hatalı denemeden sonra bekleme süresi başlar.' : '')));
          passInp.focus();
        } else {
          showUnlockError('Kasa açılamadı (tarayıcı şifreleme hatası). "Bu cihazdan unut" ile silip token ile yeniden giriş yapın.');
        }
        return;
      }
      resetFails();
      setBusy('admin-unlock-submit', true, 'Şifreyle Giriş Yap', 'Doğrulanıyor...');
      const v = await verifyGitHubAccess(rec.owner, rec.repo, token);
      if (!v.ok) {
        token = '';
        passInp.value = '';
        resetPassVisibility();
        showUnlockError('Şifre doğru, ancak kayıtlı token kullanılamadı: ' + v.msg +
          ' Kasayı silmek için "Bu cihazdan unut", yeni token için "Başka token gir" seçin.');
        $('login-forget-vault')?.focus();
        return;
      }
      saveGhSession(rec.owner, rec.repo, token);
      token = '';
      passInp.value = '';
      resetPassVisibility();
      showNotice('');
      $('admin-login-dialog')?.close();
      enableAdminMode();
    } finally {
      setBusy('admin-unlock-submit', false, 'Şifreyle Giriş Yap', 'Açılıyor...');
      updateLockUi();
    }
  }

  function handleForgetVault() {
    if (!confirm('Bu cihazdaki şifreli token kasası silinsin mi? Sonraki girişte token\'ı yeniden girmeniz gerekir.')) return;
    forgetVault();
    showUnlockError('');
    showNotice('Şifreli kasa bu cihazdan silindi. Token ile giriş yapın.');
    showPanel('token');
  }

  /* Sayfa açılışı: oturumda token varsa yeniden doğrula; yoksa kasa varsa şifre, yoksa token formu */
  async function initAdminPage() {
    const dlg = $('admin-login-dialog');
    if (dlg && !dlg.dataset.bound) {
      dlg.dataset.bound = '1';
      $('admin-login-form')?.addEventListener('submit', handleLoginSubmit);
      $('admin-unlock-form')?.addEventListener('submit', handleUnlockSubmit);
      $('login-remember')?.addEventListener('change', syncRememberUi);
      $('login-new-pass')?.addEventListener('input', syncStrength);
      $('login-use-token')?.addEventListener('click', () => { showUnlockError(''); showPanel('token'); });
      $('login-use-vault')?.addEventListener('click', () => { showLoginError(''); showPanel('unlock'); });
      $('login-forget-vault')?.addEventListener('click', handleForgetVault);
      dlg.querySelectorAll('[data-pass-toggle]').forEach(b => b.addEventListener('click', () => togglePassVisibility(b)));
      // Giriş yapılmadan diyalog Esc ile kapatılamasın
      dlg.addEventListener('cancel', ev => { if (!S.isAdmin) ev.preventDefault(); });
    }
    if (purgeLegacyPlainToken()) {
      showNotice('Eski açık metin token silindi, şifreli kasayı kullanın.');
    }
    const vault = readVault();
    if (vault && vault.corrupt) {
      forgetVault();
      showNotice('Kayıtlı şifreli kasa okunamadı (bozuk veya eski sürüm) ve silindi. Token ile yeniden giriş yapın.');
    }
    const gh = getGhCreds();
    if (gh.owner && gh.repo && gh.token) {
      const v = await verifyGitHubAccess(gh.owner, gh.repo, gh.token);
      if (v.ok) { enableAdminMode(); return; }
      clearGhToken();
      openLoginDialog();
      const msg = 'Oturumdaki token doğrulanamadı: ' + v.msg;
      if ($('admin-unlock-form')?.classList.contains('hidden')) showLoginError(msg); else showUnlockError(msg);
      return;
    }
    openLoginDialog();
  }

  /* --- YÖNETİCİ MODU AÇ / KAPAT --- */
  function enableAdminMode(extraMsg) {
    S.isAdmin = true;
    document.getElementById('admin-banner')?.classList.remove('hidden');
    document.getElementById('design-studio-bar')?.classList.remove('hidden');
    document.getElementById('kpi-section')?.classList.remove('hidden');
    document.getElementById('admin-drag-hint')?.classList.remove('hidden');
    S.switchTheme(S.activeArch, false);
    S.renderHeader();
    S.render();
    updateKPI();
    showToast('✓ Yönetici modu aktif' + (typeof extraMsg === 'string' ? extraMsg : ''));
  }

  function exitAdminMode() {
    if (S.hasUnsavedChanges && !confirm('Yayınlanmamış değişiklikler var. Yine de çıkış yapılsın mı?')) return;
    S.isAdmin = false;
    clearGhToken();
    document.getElementById('admin-banner')?.classList.add('hidden');
    document.getElementById('design-studio-bar')?.classList.add('hidden');
    document.getElementById('kpi-section')?.classList.add('hidden');
    document.getElementById('admin-drag-hint')?.classList.add('hidden');
    S.renderHeader();
    S.render();
    const v = readVault();
    showToast(v && !v.corrupt
      ? 'Çıkış yapıldı; oturumdaki token silindi (şifreli kasa korunuyor).'
      : 'Yönetici modundan çıkıldı, token silindi.');
    openLoginDialog();
  }

  /* Yayın/yedek çıktısında eski PIN alanı asla yer almasın */
  function exportConfig() {
    const c = JSON.parse(JSON.stringify(S.siteConfig));
    delete c.adminPinHash;
    return c;
  }

  /* --- AYARLAR MODALI (#84, #85, #95, #100) --- */
  function openSettingsModal() {
    const dlg = document.getElementById('admin-settings-dialog');
    const c = S.siteConfig;
    const camp = c.campaign || {};
    const gh = getGhCreds();
    const vrec = readVault();
    const hasVault = !!(vrec && !vrec.corrupt);
    dlg.innerHTML = `
      <div class="dialog-sheet">
        <div class="sheet-handle"></div>
        <div class="dialog-header">
          <h3 class="editorial-font" style="margin:0;font-size:18px;">⚙ Mağaza, Kampanya &amp; GitHub Ayarları</h3>
          <button type="button" class="btn btn-subtle btn-icon" style="min-height:34px;width:34px;" aria-label="Kapat" data-action="close-dialog" data-target="admin-settings-dialog">✕</button>
        </div>
        <form id="admin-settings-form" class="dialog-body" style="display:flex;flex-direction:column;gap:12px;">
          <div class="form-section">
            <div style="font-weight:800;font-size:12.5px;">1. Mağaza &amp; İletişim</div>
            <div class="form-grid-2">
              <div><label class="form-label">Mağaza Adı</label><input id="set-store" class="input-field" value="${esc(c.storeName)}" required></div>
              <div><label class="form-label">Aktif Tema</label>
                <select id="set-layout" class="input-field">
                  ${S.THEMES.map(t => `<option value="${t.id}" ${t.id === S.activeArch ? 'selected' : ''}>${t.num}. ${esc(t.name)}</option>`).join('')}
                </select>
              </div>
              <div><label class="form-label">WhatsApp (905...)</label><input id="set-wa" class="input-field" value="${esc(c.whatsapp)}"></div>
              <div><label class="form-label">Instagram (@kullanici)</label><input id="set-ig" class="input-field" value="${esc(c.instagram || '')}"></div>
            </div>
            <div><label class="form-label" for="set-analytics">Sayaç Kodu (#100)</label><input id="set-analytics" class="input-field" value="${esc(c.analyticsCode || '')}" placeholder="gc:siteadi" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="set-analytics-hint set-analytics-error">
              <p id="set-analytics-hint" class="login-hint" style="margin:4px 0 0;">Yalnız GoatCounter: <b>gc:</b> ve ardından site adı (küçük harf, rakam, tire; en fazla 63 karakter). Boş bırakırsanız sayaç kapalı olur.</p>
              <p id="set-analytics-error" class="login-error hidden" role="alert" style="margin:4px 0 0;"></p></div>
            <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="set-snow" ${c.snowEffect !== false ? 'checked' : ''} style="width:16px;height:16px;">
              <span>❄ Kar Yağışı Efekti Aktif</span>
            </label>
          </div>

          <!-- #95 Dinamik Kampanya Bannerı Yönetimi -->
          <div class="form-section">
            <div style="font-weight:800;font-size:12.5px;">2. Dinamik Kampanya Bannerı (#95)</div>
            <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="set-camp-on" ${camp.enabled !== false ? 'checked' : ''} style="width:16px;height:16px;">
              <span>Kampanya Bannerı Görünsün</span>
            </label>
            <div class="form-grid-2">
              <div><label class="form-label">Üst Rozet</label><input id="set-camp-badge" class="input-field" value="${esc(camp.badge || '')}"></div>
              <div><label class="form-label">Fırsat Rozeti</label><input id="set-camp-subbadge" class="input-field" value="${esc(camp.subBadge || '')}"></div>
            </div>
            <div><label class="form-label">Banner Başlığı</label><input id="set-camp-title" class="input-field" value="${esc(camp.title || '')}"></div>
            <div><label class="form-label">Banner Alt Metni</label><input id="set-camp-sub" class="input-field" value="${esc(camp.subtitle || '')}"></div>
            <div><label class="form-label">Geri Sayım Hedef Tarihi (ISO)</label><input id="set-camp-date" class="input-field" value="${esc(camp.targetDate || '2027-01-01T00:00:00+03:00')}"></div>
          </div>

          <!-- #84 & #85 GitHub bağlantısı (token yalnız giriş ekranında, doğrulanarak değiştirilir) -->
          <div class="form-section" style="background:#fffbeb;border-color:#fde68a;">
            <div style="font-weight:800;font-size:12.5px;">3. GitHub Canlı Yayın</div>
            <div style="font-size:12px;">Bağlı depo: <b>${esc(gh.owner)}/${esc(gh.repo)}</b> — Token: <b>bu oturumda (sessionStorage)</b>; şifreli kasa: <b id="set-vault-state">${hasVault ? 'bu cihazda kayıtlı' : 'yok'}</b></div>
            ${hasVault ? '<button type="button" id="set-forget-vault" class="btn btn-danger" style="min-height:32px;font-size:12px;align-self:flex-start;">Şifreli kasayı bu cihazdan unut</button>' : ''}
            <div style="font-size:12px;color:#78350f;line-height:1.45;background:#fef3c7;padding:8px 10px;border-radius:10px;">
              Depo veya token değiştirmek için <b>Çıkış</b> yapıp giriş ekranında "Başka token gir" seçin; yeni token GitHub üzerinden doğrulanır.
              Şifre yalnız bu tarayıcıda token'ı korur; zayıf şifre, cihazınıza erişen biri tarafından denenebilir.
              <b>Güvenlik İpucu (#85):</b> GitHub → Settings → Developer settings → <b>Fine-grained tokens</b> bölümünden <u>yalnızca bu depo</u> için <b>Contents: Read and write</b> yetkili, kısa ömürlü token oluşturun.
            </div>
          </div>
          <button type="submit" class="btn btn-accent" style="width:100%;">Ayarları Kaydet</button>
        </form>
      </div>`;

    dlg.querySelector('#set-forget-vault')?.addEventListener('click', ev => {
      if (!confirm('Bu cihazdaki şifreli token kasası silinsin mi? Mevcut oturum çıkış yapana kadar sürer.')) return;
      try { localStorage.removeItem(VAULT_KEY); localStorage.removeItem(FAIL_KEY); } catch (e) {}
      const st = document.getElementById('set-vault-state');
      if (st) st.textContent = 'yok';
      ev.currentTarget.remove();
      showToast('Şifreli kasa bu cihazdan silindi.');
    });
    dlg.querySelector('#admin-settings-form').addEventListener('submit', async e => {
      e.preventDefault();
      const anInp = document.getElementById('set-analytics');
      const anErr = document.getElementById('set-analytics-error');
      const anMsg = analyticsCodeError(anInp.value);
      if (anMsg) {
        anErr.textContent = anMsg;
        anErr.classList.remove('hidden');
        anInp.setAttribute('aria-invalid', 'true');
        anInp.focus();
        return;
      }
      anErr.textContent = '';
      anErr.classList.add('hidden');
      anInp.removeAttribute('aria-invalid');
      S.siteConfig.storeName = document.getElementById('set-store').value.trim() || 'MIREVÉ | PARFUM';
      S.siteConfig.whatsapp = S.normalizeWaPhone(document.getElementById('set-wa').value);
      S.siteConfig.instagram = document.getElementById('set-ig').value.trim();
      S.siteConfig.layout = document.getElementById('set-layout').value;
      S.siteConfig.snowEffect = document.getElementById('set-snow').checked;
      S.siteConfig.analyticsCode = document.getElementById('set-analytics').value.trim();

      S.siteConfig.campaign = {
        enabled: document.getElementById('set-camp-on').checked,
        badge: document.getElementById('set-camp-badge').value.trim(),
        subBadge: document.getElementById('set-camp-subbadge').value.trim(),
        title: document.getElementById('set-camp-title').value.trim(),
        subtitle: document.getElementById('set-camp-sub').value.trim(),
        targetDate: document.getElementById('set-camp-date').value.trim()
      };

      S.switchTheme(S.siteConfig.layout, false);
      S.renderHeader();
      S.renderCampaignBanner();
      if (window.setSnowActive) window.setSnowActive(S.siteConfig.snowEffect);
      markChanged();
      dlg.close();
      showToast('✓ Ayarlar kaydedildi');
    });

    dlg.showModal();
  }

  /* Sayaç kodu doğrulaması (app.js loadAnalytics ile aynı kural). Geçerliyse '' döner, değilse Türkçe hata metni. */
  function analyticsCodeError(raw) {
    const v = String(raw || '').trim();
    if (!v) return '';
    if (/^cf:/i.test(v)) return 'Cloudflare sayacı ("cf:") artık desteklenmiyor. GoatCounter için "gc:siteadi" yazın veya alanı boş bırakın.';
    if (!v.startsWith('gc:')) return 'Sayaç kodu "gc:" ile başlamalı (ör. gc:mireve).';
    if (!(S.GC_SITE_RE || /^[a-z0-9-]{1,63}$/).test(v.slice(3))) {
      return 'GoatCounter site adı geçersiz: yalnız küçük harf (a-z), rakam ve tire kullanın; en fazla 63 karakter, boşluk/nokta/eğik çizgi olmadan (ör. gc:mireve).';
    }
    return '';
  }

  /* --- #91 TOPLU FİYAT & İNDİRİM GÜNCELLEME --- */
  function openBulkPriceModal() {
    const dlg = document.getElementById('admin-bulk-dialog');
    dlg.innerHTML = `
      <div class="dialog-sheet">
        <div class="sheet-handle"></div>
        <div class="dialog-header">
          <h3 class="editorial-font" style="margin:0;font-size:18px;">💰 Toplu Fiyat Güncelleme</h3>
          <button type="button" class="btn btn-subtle btn-icon" style="min-height:34px;width:34px;" aria-label="Kapat" data-action="close-dialog" data-target="admin-bulk-dialog">✕</button>
        </div>
        <form id="bulk-price-form" class="dialog-body" style="display:flex;flex-direction:column;gap:10px;">
          <div>
            <label class="form-label">Hangi Fiyat Güncellensin?</label>
            <select id="bp-target" class="input-field">
              <option value="price">Satış Fiyatları (₺)</option>
              <option value="marketPrice">Üstü Çizili Piyasa Fiyatları (₺)</option>
            </select>
          </div>
          <div>
            <label class="form-label">Değişim Oranı (% — Örn: 10 veya -15)</label>
            <input type="number" id="bp-pct" required value="5" step="1" class="input-field">
          </div>
          <p style="margin:0;font-size:12px;color:#6e5547;">Fiyatlar en yakın 5 TL'ye yuvarlanır (0 TL olan ürünler etkilenmez).</p>
          <button type="submit" class="btn btn-accent" style="width:100%;">Tüm Ürünlere Uygula</button>
        </form>
      </div>`;
    dlg.querySelector('#bulk-price-form').addEventListener('submit', e => {
      e.preventDefault();
      const target = document.getElementById('bp-target').value;
      const pct = Number(document.getElementById('bp-pct').value);
      if (!pct) return;
      let count = 0;
      S.products.forEach(p => {
        if (p[target] > 0) {
          p[target] = Math.max(5, Math.round((p[target] * (1 + pct / 100)) / 5) * 5);
          count++;
        }
      });
      markChanged();
      S.render();
      dlg.close();
      showToast(`✓ ${count} ürünün fiyatı %${pct > 0 ? '+' : ''}${pct} güncellendi`);
    });
    dlg.showModal();
  }

  /* --- #82 YİNELENEN ÜRÜN KONTROLÜ --- */
  function checkDuplicates() {
    const seen = new Map();
    const dups = [];
    S.products.forEach(p => {
      const k = `${p.brand.toLowerCase().trim()}|${p.name.toLowerCase().trim()}`;
      if (p.brand !== 'Etiketlenecek' && seen.has(k)) dups.push(p);
      else seen.set(k, p.id);
    });
    if (!dups.length) {
      showToast('✓ Yinelenen ürün bulunamadı!');
      return;
    }
    if (confirm(`${dups.length} adet yinelenen kayıt bulundu (${dups.map(d => '#' + d.id + ' ' + d.name).join(', ')}). Tekilleştirilsin mi?`)) {
      const dupIds = new Set(dups.map(d => d.id));
      S.products = S.products.filter(p => !dupIds.has(p.id));
      markChanged();
      S.render();
      showToast(`✓ ${dups.length} yinelenen ürün temizlendi.`);
    }
  }

  /* --- #99 TARİHLİ YEDEK İNDİRME --- */
  function downloadBackup() {
    const today = new Date().toISOString().slice(0, 10);
    const payload = JSON.stringify({ config: exportConfig(), products: S.products }, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `products_backup_${today}.json`;
    a.click();
    showToast(`✓ products_backup_${today}.json indirildi`);
  }

  /* --- #98 DEĞİŞİKLİK ÖZETİ (DIFF) & GITHUB YAYINLAMA --- */
  function openDiffModal() {
    if (navigator.onLine === false) {
      showToast('İnternet bağlantısı yok — canlıya yayınlama yapılamaz.', true);
      return;
    }
    const initMap = new Map((S.initialProductsSnapshot || []).map(p => [p.id, p]));
    const curMap = new Map(S.products.map(p => [p.id, p]));
    let added = 0, removed = 0, priceChanged = 0, edited = 0;
    S.products.forEach(p => {
      const old = initMap.get(p.id);
      if (!old) added++;
      else if (old.price !== p.price || old.marketPrice !== p.marketPrice) priceChanged++;
      else if (JSON.stringify(old) !== JSON.stringify(p)) edited++;
    });
    (S.initialProductsSnapshot || []).forEach(p => { if (!curMap.has(p.id)) removed++; });

    const dlg = document.getElementById('admin-diff-dialog');
    dlg.innerHTML = `
      <div class="dialog-sheet">
        <div class="sheet-handle"></div>
        <div class="dialog-header">
          <h3 class="editorial-font" style="margin:0;font-size:18px;">🚀 Canlıya Yayınla — Değişiklik Özeti</h3>
          <button type="button" class="btn btn-subtle btn-icon" style="min-height:34px;width:34px;" aria-label="Kapat" data-action="close-dialog" data-target="admin-diff-dialog">✕</button>
        </div>
        <div class="dialog-body" style="display:flex;flex-direction:column;gap:10px;font-size:13px;">
          <div class="form-section">
            <div>➕ Yeni eklenen ürün: <b>${added}</b></div>
            <div>💰 Fiyatı güncellenen ürün: <b>${priceChanged}</b></div>
            <div>✏️ Diğer düzenlenen ürün: <b>${edited}</b></div>
            <div>🗑 Silinen ürün: <b>${removed}</b></div>
            <div>📦 Toplam ürün sayısı: <b>${S.products.length}</b></div>
          </div>
          <button type="button" class="btn btn-subtle" id="diff-backup-btn">💾 Önce Tarihli Yedek İndir (#99)</button>
          <button type="button" class="btn btn-wa" id="diff-publish-btn">✓ Onayla ve GitHub'a Yayınla</button>
        </div>
      </div>`;
    dlg.querySelector('#diff-backup-btn').addEventListener('click', downloadBackup);
    dlg.querySelector('#diff-publish-btn').addEventListener('click', async () => {
      dlg.close();
      await publishToGitHub();
    });
    dlg.showModal();
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  async function publishToGitHub() {
    const { owner, repo, token } = getGhCreds();
    if (!owner || !repo || !token) {
      showToast('GitHub oturumu bulunamadı — lütfen token ile yeniden doğrulayın.', true);
      openLoginDialog(); // değişiklikler bellekte korunur
      return;
    }
    if (navigator.onLine === false) {
      showToast('İnternet bağlantısı yok — canlıya yayınlama yapılamaz.', true);
      return;
    }
    const btn = document.getElementById('btn-publish');
    if (btn) btn.disabled = true;
    showToast('GitHub\'a yükleniyor...');
    try {
      const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/products.json`;
      const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
      // 1) Görseller önce (products.json hiçbir zaman henüz var olmayan dosyaya işaret etmesin)
      const uploaded = await uploadPendingImages(owner, repo, headers);
      // 2) products.json en son
      let sha = '';
      const getRes = await fetch(apiUrl, { headers, cache: 'no-store' });
      if (getRes.ok) {
        const meta = await getRes.json();
        sha = meta.sha || '';
      }
      const content = utf8ToBase64(JSON.stringify({ config: exportConfig(), products: S.products }));
      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
        body: JSON.stringify({ message: 'MIREVÉ katalog güncelleme (v28)', content, sha: sha || undefined })
      });
      if (!putRes.ok) {
        const errData = await putRes.json().catch(() => ({}));
        throw new Error(ghHttpMessage(putRes.status, errData.message) + (uploaded ? ` (${uploaded} görsel yüklendi, katalog yayınlanamadı; tekrar denemeniz yeterli.)` : ''));
      }
      S.hasUnsavedChanges = false;
      S.initialProductsSnapshot = JSON.parse(JSON.stringify(S.products));
      const st = document.getElementById('publish-status');
      if (st) st.textContent = '✓ Canlıya yayınlandı! (GitHub Pages ~1 dk içinde güncellenir)';
      showToast(uploaded ? `✓ Canlıya yayınlandı (${uploaded} görsel dosyası dahil)` : '✓ Başarıyla canlıya yayınlandı!');
    } catch (err) {
      const net = err instanceof TypeError;
      showToast('Yayınlama hatası: ' + (net ? 'GitHub\'a ulaşılamadı (ağ hatası). Bağlantınızı kontrol edip tekrar deneyin.' : err.message), true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* --- #97 GÖRSEL KÜÇÜLTME: base64 JSON'a gömülmez; dosya olarak gorsel/ klasörüne yüklenir ---
     Seçilen görsel tarayıcıda küçültülür (tam ~800px + küçük ~400px, webp; olmazsa jpeg).
     Yayına kadar bellekte (Blob) tutulur; "Canlıya Yayınla" önce dosyaları, en son products.json'u gönderir. */
  S.localImages = S.localImages || {};      // yol -> blob: URL (yalnız yönetici oturumunda önizleme için)
  const pendingUploads = new Map();          // yol -> Blob (henüz GitHub'a gönderilmedi)

  function canvasToBlob(canvas, type, q) {
    return new Promise(resolve => canvas.toBlob(b => resolve(b), type, q));
  }

  async function resizeToBlob(img, maxW, q) {
    const scale = Math.min(1, maxW / img.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    let blob = await canvasToBlob(canvas, 'image/webp', q);
    if (!blob || blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg', Math.min(0.85, q + 0.02));
    if (!blob) throw new Error('Tarayıcı görseli dönüştüremedi.');
    return blob;
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Dosya geçerli bir görsel değil.')); };
      img.src = url;
    });
  }

  /* Görseli küçültür, bellekte bekletir; ürüne yazılacak { img, thumb } yollarını döndürür. */
  async function stageImage(file) {
    const img = await loadImageFromFile(file);
    const full = await resizeToBlob(img, 800, 0.80);
    const small = await resizeToBlob(img, 400, 0.78);
    const ext = full.type === 'image/webp' ? 'webp' : 'jpg';
    const extT = small.type === 'image/webp' ? 'webp' : 'jpg';
    const base = 'urun_y' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const imgPath = `./gorsel/${base}.${ext}`;
    const thumbPath = `./gorsel/${base}_t.${extT}`;
    [[imgPath, full], [thumbPath, small]].forEach(([path, blob]) => {
      pendingUploads.set(path, blob);
      S.localImages[path] = URL.createObjectURL(blob);
    });
    return { img: imgPath, thumb: thumbPath };
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = () => reject(new Error('Dosya okunamadı.'));
      r.readAsDataURL(blob);
    });
  }

  function ghHttpMessage(status, apiMsg) {
    if (status === 401) return 'Token geçersiz veya süresi dolmuş (401). Yeniden giriş yapın.';
    if (status === 403) return 'GitHub erişimi reddetti veya istek limiti aşıldı (403). Biraz sonra tekrar deneyin.';
    if (status === 404) return 'Depo bulunamadı ya da token\'ın erişimi yok (404).';
    if (status === 409) return 'Depo başka bir değişiklikle çakıştı (409). Sayfayı yenilemeden tekrar deneyin.';
    if (status === 413) return 'Dosya GitHub için çok büyük (413).';
    return (apiMsg || 'HTTP ' + status);
  }

  /* Yayında kullanılan bekleyen görselleri gorsel/ altına yükler. Hata olursa Error fırlatır (products.json gönderilmez). */
  async function uploadPendingImages(owner, repo, headers) {
    const used = new Set();
    S.products.forEach(p => { used.add(p.img); if (p.thumb) used.add(p.thumb); });
    // Artık hiçbir üründe kullanılmayan bekleyenleri at
    for (const path of Array.from(pendingUploads.keys())) { if (!used.has(path)) pendingUploads.delete(path); }
    const list = Array.from(pendingUploads.entries());
    let done = 0;
    for (const [path, blob] of list) {
      const rel = path.replace(/^\.\//, '');
      const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${rel.split('/').map(encodeURIComponent).join('/')}`;
      showToast(`Görsel yükleniyor (${done + 1}/${list.length})...`);
      let content;
      try { content = await blobToBase64(blob); } catch (e) { throw new Error(`Görsel okunamadı (${rel}).`); }
      const put = sha => fetch(url, {
        method: 'PUT',
        headers: Object.assign({ 'Content-Type': 'application/json' }, headers),
        body: JSON.stringify({ message: 'MIREVÉ görsel yükleme: ' + rel, content, sha: sha || undefined })
      });
      let res;
      try {
        res = await put('');
        if (res.status === 422) { // dosya zaten var (önceki yarım kalan deneme): sha ile üzerine yaz
          const g = await fetch(url, { headers, cache: 'no-store' });
          if (g.ok) { const meta = await g.json(); res = await put(meta.sha); }
        }
      } catch (e) {
        throw new Error(`Görsel yüklenemedi (${rel}): ağ hatası, GitHub'a ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin. Katalog (products.json) yayınlanmadı.`);
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(`Görsel yüklenemedi (${rel}): ${ghHttpMessage(res.status, errData.message)} Katalog (products.json) yayınlanmadı.`);
      }
      pendingUploads.delete(path);
      done++;
    }
    return done;
  }

  function loadJSZip() {
    return new Promise((resolve, reject) => {
      if (window.JSZip) { resolve(window.JSZip); return; }
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      s.onload = () => resolve(window.JSZip);
      s.onerror = () => reject(new Error('JSZip yüklenemedi'));
      document.head.appendChild(s);
    });
  }

  function openStudioModal(editId) {
    const p = editId ? S.products.find(x => x.id === editId) : null;
    pendingSingle = null;
    const dlg = document.getElementById('admin-studio-dialog');
    dlg.innerHTML = `
      <div class="dialog-sheet">
        <div class="sheet-handle"></div>
        <div class="dialog-header">
          <h3 class="editorial-font" style="margin:0;font-size:18px;">${p ? '✏️ Ürünü Düzenle' : '➕ Yeni Ürün Ekle'}</h3>
          <button type="button" class="btn btn-subtle btn-icon" style="min-height:34px;width:34px;" aria-label="Kapat" data-action="close-dialog" data-target="admin-studio-dialog">✕</button>
        </div>
        <form id="studio-form" class="dialog-body" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;gap:12px;align-items:center;">
            <img id="st-preview" src="${safeImg(p ? (p.thumb || p.img) : '')}" alt="Önizleme" width="72" height="90" style="width:72px;height:90px;object-fit:cover;border-radius:10px;border:1px solid #d8c3b0;">
            <div style="flex:1;">
              <label class="form-label">Fotoğraf (Tarayıcıda 800px WebP; dosya olarak yüklenir)</label>
              <input type="file" id="st-file" accept="image/*" class="input-field" style="padding:6px;">
            </div>
          </div>
          <div class="form-grid-2">
            <div><label class="form-label">Marka</label><input id="st-brand" class="input-field" value="${esc(p?.brand || '')}" required></div>
            <div><label class="form-label">Parfüm Adı</label><input id="st-name" class="input-field" value="${esc(p?.name || '')}" required></div>
          </div>
          <div class="form-grid-3">
            <div><label class="form-label">Cinsiyet</label>
              <select id="st-gender" class="input-field">
                ${['Kadın','Erkek','Unisex'].map(g => `<option value="${g}" ${p?.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </div>
            <div><label class="form-label">Koku Tonu</label>
              <select id="st-tone" class="input-field">
                ${Object.keys(S.TONE_THEMES).map(t => `<option value="${t}" ${p?.tone === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            <div><label class="form-label">Hacim</label><input id="st-ml" class="input-field" value="${esc(p?.ml || '100 ml')}"></div>
          </div>
          <div class="form-grid-3">
            <div><label class="form-label">Satış Fiyatı (₺)</label><input type="number" id="st-price" class="input-field" value="${p?.price ?? 2345}" min="0"></div>
            <div><label class="form-label">Piyasa Fiyatı (₺)</label><input type="number" id="st-mprice" class="input-field" value="${p?.marketPrice ?? 8500}" min="0"></div>
            <div><label class="form-label">Stok</label><input type="number" id="st-stock" class="input-field" value="${p?.stock ?? 5}" min="0"></div>
          </div>
          <div class="form-grid-3">
            <div><label class="form-label">Üst Notalar</label><input id="st-ntop" class="input-field" value="${esc(p?.notes?.top || '')}"></div>
            <div><label class="form-label">Orta Notalar</label><input id="st-nmid" class="input-field" value="${esc(p?.notes?.mid || '')}"></div>
            <div><label class="form-label">Alt Notalar</label><input id="st-nbase" class="input-field" value="${esc(p?.notes?.base || '')}"></div>
          </div>
          <div><label class="form-label">Açıklama</label><input id="st-desc" class="input-field" value="${esc(p?.desc || '')}"></div>
          <div style="display:flex;gap:8px;">
            <button type="submit" class="btn btn-accent" style="flex:1;">Kaydet</button>
            ${p ? `<button type="button" id="st-delete" class="btn btn-danger">Sil</button>` : ''}
          </div>
          ${!p ? `
          <div style="border-top:1px dashed #d8c3b0;padding-top:10px;margin-top:4px;">
            <label class="form-label">Veya Çoklu Fotoğraf / .ZIP Yükle (#37 Lazy JSZip)</label>
            <input type="file" id="st-zip" multiple accept="image/*,.zip" class="input-field" style="padding:6px;">
          </div>` : ''}
        </form>
      </div>`;

    dlg.querySelector('#st-file').addEventListener('change', async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        pendingSingle = await stageImage(f);
        dlg.querySelector('#st-preview').src = S.localImages[pendingSingle.thumb];
        showToast('✓ Fotoğraf küçültüldü; "Canlıya Yayınla" ile gorsel/ klasörüne yüklenecek');
      } catch (err) { showToast('Fotoğraf işlenemedi: ' + (err && err.message ? err.message : 'bilinmeyen hata'), true); }
    });

    dlg.querySelector('#st-zip')?.addEventListener('change', async e => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      let added = 0;
      for (const f of files) {
        if (f.name.toLowerCase().endsWith('.zip')) {
          try {
            const JSZip = await loadJSZip();
            const zip = await JSZip.loadAsync(f);
            for (const [name, entry] of Object.entries(zip.files)) {
              if (!entry.dir && /\.(jpe?g|png|webp)$/i.test(name)) {
                const blob = await entry.async('blob');
                const st = await stageImage(blob);
                const nextId = Math.max(0, ...S.products.map(x => x.id)) + 1;
                S.products.unshift(normalizeProduct({ id: nextId, brand: 'Etiketlenecek', name: name.replace(/\.[^.]+$/, ''), img: st.img, thumb: st.thumb, price: 2345 }, nextId));
                added++;
              }
            }
          } catch (err) { showToast('ZIP okunamadı: ' + err.message, true); }
        } else if (f.type.startsWith('image/')) {
          try {
            const st = await stageImage(f);
            const nextId = Math.max(0, ...S.products.map(x => x.id)) + 1;
            S.products.unshift(normalizeProduct({ id: nextId, brand: 'Etiketlenecek', name: f.name.replace(/\.[^.]+$/, ''), img: st.img, thumb: st.thumb, price: 2345 }, nextId));
            added++;
          } catch (err) { showToast(`"${f.name}" işlenemedi: ${err.message}`, true); }
        }
      }
      if (added) { markChanged(); S.render(); dlg.close(); showToast(`✓ ${added} fotoğraf eklendi (yayında gorsel/ klasörüne yüklenecek)`); }
    });

    dlg.querySelector('#st-delete')?.addEventListener('click', () => {
      if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
      S.products = S.products.filter(x => x.id !== p.id);
      markChanged(); S.render(); dlg.close();
      showToast('Ürün silindi');
    });

    dlg.querySelector('#studio-form').addEventListener('submit', e => {
      e.preventDefault();
      const obj = {
        id: p ? p.id : (Math.max(0, ...S.products.map(x => x.id)) + 1),
        brand: document.getElementById('st-brand').value.trim(),
        name: document.getElementById('st-name').value.trim(),
        gender: document.getElementById('st-gender').value,
        tone: document.getElementById('st-tone').value,
        ml: document.getElementById('st-ml').value.trim() || '100 ml',
        price: Number(document.getElementById('st-price').value) || 0,
        marketPrice: Number(document.getElementById('st-mprice').value) || 0,
        stock: Number(document.getElementById('st-stock').value) || 0,
        img: pendingSingle ? pendingSingle.img : (p?.img || ''),
        notes: {
          top: document.getElementById('st-ntop').value.trim(),
          mid: document.getElementById('st-nmid').value.trim(),
          base: document.getElementById('st-nbase').value.trim()
        },
        desc: document.getElementById('st-desc').value.trim()
      };
      const newThumb = pendingSingle ? pendingSingle.thumb : (p?.thumb || '');
      if (newThumb) obj.thumb = newThumb;
      if (p) { if (!newThumb) delete p.thumb; Object.assign(p, normalizeProduct(obj, p.id)); }
      else S.products.unshift(normalizeProduct(obj, obj.id));
      markChanged(); S.render(); dlg.close();
      showToast('✓ Ürün kaydedildi');
    });

    dlg.showModal();
  }

  /* --- #74 KARE (1:1) & HİKAYE (9:16) PAYLAŞIM KARTI (SADECE YÖNETİCİ MODUNDA!) --- */
  async function renderAdminShareCanvas(p, format) {
    const W = 1080;
    const H = format === '1:1' ? 1080 : 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Lüks koyu arka plan gradyanı
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#18110d');
    grad.addColorStop(0.5, '#3b151d');
    grad.addColorStop(1, '#140f0c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Altın çerçeve
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Üst Marka Başlığı
    ctx.fillStyle = '#f7df94';
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(S.siteConfig.storeName || 'MIREVÉ | PARFUM', W / 2, format === '1:1' ? 115 : 145);

    ctx.fillStyle = 'rgba(254, 243, 199, 0.78)';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText('HAUTE PARFUMERIE • ÖZEL KOLEKSİYON', W / 2, format === '1:1' ? 152 : 188);

    // Ürün görseli
    const imgSize = format === '1:1' ? 470 : 780;
    const imgY = format === '1:1' ? 190 : 250;
    const imgX = (W - imgSize) / 2;

    try {
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = safeImg(p.img);
      });
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgSize, imgSize, 28);
      ctx.clip();
      const ratio = Math.max(imgSize / img.width, imgSize / img.height);
      const dw = img.width * ratio, dh = img.height * ratio;
      ctx.drawImage(img, imgX + (imgSize - dw) / 2, imgY + (imgSize - dh) / 2, dw, dh);
      ctx.restore();
      ctx.strokeStyle = 'rgba(212,175,55,0.6)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgSize, imgSize, 28);
      ctx.stroke();
    } catch (e) {}

    const disc = getDiscountInfo(p);
    const textBaseY = imgY + imgSize + (format === '1:1' ? 70 : 120);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillText(`${p.brand.toUpperCase()}  •  ${p.ml}`, W / 2, textBaseY);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText(p.name.slice(0, 28), W / 2, textBaseY + 64);

    // Fiyat
    ctx.fillStyle = '#fde68a';
    ctx.font = '900 66px Inter, sans-serif';
    const priceStr = `₺${p.price.toLocaleString('tr-TR')}`;
    ctx.fillText(priceStr, W / 2, textBaseY + 150);

    if (disc.has) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 140, textBaseY + 178, 280, 48, 24);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px Inter, sans-serif';
      ctx.fillText(`-%${disc.pct} YENİ YIL FIRSATI`, W / 2, textBaseY + 211);
    }

    if (format === '9:16') {
      const notes = [p.notes.top, p.notes.mid, p.notes.base].filter(Boolean).join(' • ');
      if (notes) {
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = '500 26px Inter, sans-serif';
        ctx.fillText(notes.slice(0, 58), W / 2, textBaseY + 290);
      }
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 30px Inter, sans-serif';
      ctx.fillText('Sipariş için DM veya WhatsApp 📲', W / 2, H - 110);
    }

    return canvas;
  }

  async function openAdminShareModal(id) {
    const p = S.products.find(x => x.id === id);
    if (!p) return;
    shareProductId = id;
    const dlg = document.getElementById('admin-share-dialog');
    dlg.innerHTML = `
      <div class="dialog-sheet">
        <div class="sheet-handle"></div>
        <div class="dialog-header">
          <h3 class="editorial-font" style="margin:0;font-size:17px;">📸 Yönetici Paylaşım Kartı (#74)</h3>
          <button type="button" class="btn btn-subtle btn-icon" style="min-height:34px;width:34px;" aria-label="Kapat" data-action="close-dialog" data-target="admin-share-dialog">✕</button>
        </div>
        <div class="dialog-body" style="text-align:center;">
          <div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px;">
            <button type="button" id="fmt-916" class="btn ${shareFormat === '9:16' ? 'btn-accent' : 'btn-subtle'}">📱 Hikaye (9:16)</button>
            <button type="button" id="fmt-11" class="btn ${shareFormat === '1:1' ? 'btn-accent' : 'btn-subtle'}">🖼 Gönderi (1:1 Kare)</button>
          </div>
          <div id="share-canvas-preview" style="display:flex;justify-content:center;margin-bottom:12px;">
            <span style="font-size:12px;color:#6e5547;">Görsel hazırlanıyor...</span>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" id="btn-dl-card" class="btn btn-accent" style="flex:1;">⬇ PNG İndir</button>
            <button type="button" id="btn-native-card" class="btn btn-wa" style="flex:1;">📤 Paylaş</button>
          </div>
        </div>
      </div>`;

    let currentCanvas = null;
    const drawNow = async () => {
      dlg.querySelector('#fmt-916').className = 'btn ' + (shareFormat === '9:16' ? 'btn-accent' : 'btn-subtle');
      dlg.querySelector('#fmt-11').className = 'btn ' + (shareFormat === '1:1' ? 'btn-accent' : 'btn-subtle');
      currentCanvas = await renderAdminShareCanvas(p, shareFormat);
      const url = currentCanvas.toDataURL('image/png');
      dlg.querySelector('#share-canvas-preview').innerHTML = `<img src="${url}" style="max-height:360px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,0.22);">`;
    };

    dlg.querySelector('#fmt-916').addEventListener('click', () => { shareFormat = '9:16'; drawNow(); });
    dlg.querySelector('#fmt-11').addEventListener('click', () => { shareFormat = '1:1'; drawNow(); });
    dlg.querySelector('#btn-dl-card').addEventListener('click', () => {
      if (!currentCanvas) return;
      const a = document.createElement('a');
      a.href = currentCanvas.toDataURL('image/png');
      a.download = `mireve_${p.id}_${shareFormat.replace(':', 'x')}.png`;
      a.click();
      showToast('✓ Kart indirildi!');
    });
    dlg.querySelector('#btn-native-card').addEventListener('click', async () => {
      if (!currentCanvas) return;
      currentCanvas.toBlob(async blob => {
        const file = new File([blob], `mireve_${p.id}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], title: `${p.brand} — ${p.name}` }); return; } catch (e) {}
        }
        showToast('Bu cihazda doğrudan dosya paylaşımı yok, PNG İndir kullanın.');
      }, 'image/png');
    });

    dlg.showModal();
    await drawNow();
  }

  /* --- AKSİYON YÖNLENDİRİCİ --- */
  function handleAction(act, btn) {
    const id = Number(btn?.dataset?.id);
    // Token doğrulanmadan (yönetici modu kapalıyken) hiçbir yönetici işlemi çalışmasın
    if (!S.isAdmin) { openLoginDialog(); return; }
    if (act === 'admin-open-settings') openSettingsModal();
    else if (act === 'admin-open-bulk-price') openBulkPriceModal();
    else if (act === 'admin-check-dups') checkDuplicates();
    else if (act === 'admin-backup') downloadBackup();
    else if (act === 'admin-open-diff') openDiffModal();
    else if (act === 'admin-open-studio') openStudioModal(null);
    else if (act === 'admin-edit-product') openStudioModal(id);
    else if (act === 'admin-open-share') openAdminShareModal(id);
    else if (act === 'admin-exit') exitAdminMode();
  }

  window.MIREVE_ADMIN = {
    initAdminPage,
    enableAdminMode,
    exitAdminMode,
    markChanged,
    updateKPI,
    bindDragDrop,
    handleAction
  };
})();

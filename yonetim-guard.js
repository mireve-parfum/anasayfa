/* Yönetim sayfası çerçeve kırma (clickjacking koruması).
   GitHub Pages HTTP başlığı (X-Frame-Options / CSP frame-ancestors) ayarlatmadığı ve
   <meta> CSP'de frame-ancestors yok sayıldığı için koruma betikle yapılır.
   CSP uyumlu: harici dosya, satır içi betik yok. <head> içinde, defer OLMADAN yüklenir. */
(function () {
  'use strict';
  var framed;
  try { framed = window.top !== window.self; } catch (e) { framed = true; }
  if (!framed) return;
  /* Çerçevede içerik hiç görünmesin ve etkileşilemesin */
  document.documentElement.style.setProperty('display', 'none', 'important');
  try { window.top.location.replace(window.self.location.href); } catch (e) { /* korumalı çerçeve: gizli kalır */ }
})();

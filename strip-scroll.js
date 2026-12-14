/* MIREVÉ | PARFUM v36 — Yatay şeritler: masaüstü ok düğmeleri, kenar solması, sürükle & shift+tekerlek */
(function () {
  const SCROLLER = '.chips-row, .story-row, .bio-shortcuts, .recent-row';
  const reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const CHEV_L = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 5 8 12 15 19"/></svg>';
  const CHEV_R = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 5 16 12 9 19"/></svg>';

  function mkArrow(dir) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'strip-arrow ' + dir;
    b.setAttribute('aria-label', dir === 'prev' ? 'Sola kaydır' : 'Sağa kaydır');
    b.innerHTML = dir === 'prev' ? CHEV_L : CHEV_R;
    return b;
  }

  function init(wrap) {
    if (wrap._strip) return;
    wrap._strip = true;
    const prev = mkArrow('prev');
    const next = mkArrow('next');
    wrap.appendChild(prev);
    wrap.appendChild(next);
    let sc = null;
    let raf = 0;
    const ro = window.ResizeObserver ? new ResizeObserver(schedule) : null;

    function schedule() {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; update(); });
    }

    function update() {
      if (!prev.isConnected || !next.isConnected) { wrap.appendChild(prev); wrap.appendChild(next); } // innerHTML ile silindiyse geri ekle
      const cur = wrap.querySelector(SCROLLER);
      if (cur !== sc) { // şerit yeniden oluşturulduysa (ör. marka yuvarlakları) yeniden bağla
        if (sc) sc.removeEventListener('scroll', schedule);
        if (sc && ro) ro.unobserve(sc);
        sc = cur;
        if (sc) {
          sc.addEventListener('scroll', schedule, { passive: true });
          sc.addEventListener('dragstart', e => e.preventDefault());
          if (ro) ro.observe(sc);
        }
      }
      if (!sc) return;
      const max = sc.scrollWidth - sc.clientWidth;
      const canL = sc.scrollLeft > 1;
      const canR = sc.scrollLeft < max - 1;
      wrap.classList.toggle('has-overflow', max > 2);
      wrap.classList.toggle('can-left', canL);
      wrap.classList.toggle('can-right', canR);
      prev.disabled = !canL;
      next.disabled = !canR;
    }

    function go(dir) {
      if (!sc) return;
      sc.scrollBy({ left: dir * sc.clientWidth * 0.8, behavior: reduce && reduce.matches ? 'auto' : 'smooth' });
    }
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));

    // Shift + tekerlek: dikey tekerlek hareketini yatay kaydırmaya çevir (sayfa kaydırması etkilenmez)
    wrap.addEventListener('wheel', e => {
      if (!sc || !e.shiftKey || !e.deltaY || sc.scrollWidth <= sc.clientWidth) return;
      e.preventDefault();
      sc.scrollLeft += e.deltaY;
    }, { passive: false });

    // Fare ile sürükleyerek kaydırma (dokunmatik yerel kaydırmaya bırakılır)
    let drag = null;
    wrap.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || !sc || !sc.contains(e.target)) return;
      if (sc.scrollWidth <= sc.clientWidth) return;
      drag = { x: e.clientX, left: sc.scrollLeft, moved: false, id: e.pointerId };
    });
    window.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 5) return;
      if (!drag.moved) {
        drag.moved = true;
        sc.classList.add('is-dragging');
        try { sc.setPointerCapture(e.pointerId); } catch (_) { /* yoksay */ }
      }
      sc.scrollLeft = drag.left - dx;
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      if (!sc) return;
      sc.classList.remove('is-dragging');
      if (moved) { // sürükleme sonrası oluşan tıklamayı (ör. çip seçimi) yut
        const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
        wrap.addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => wrap.removeEventListener('click', eat, { capture: true }), 0);
      }
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    new MutationObserver(schedule).observe(wrap, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('load', schedule);
    update();
  }

  function boot() { document.querySelectorAll('.scroll-fade-wrap').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

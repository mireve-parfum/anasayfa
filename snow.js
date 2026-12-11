/* MIREVÉ | PARFUM v28 — Modüler Kar Yağışı Efekti (#86) */
(function () {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let rafId = null;
  let running = false;
  let flakes = [];
  let w = 0, h = 0;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }

  function makeFlakes() {
    const isMob = window.matchMedia && window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
    const count = isMob ? 24 : 52;
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.4 + Math.random() * 2.6,
      vy: 0.5 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.45,
      a: 0.45 + Math.random() * 0.45
    }));
  }

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    const theme = document.documentElement.getAttribute('data-theme');
    const col = theme === 'paris-editorial' ? '140,140,140' : '255,250,245';
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.y * 0.012) * 0.25;
      if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
      if (f.x > w + 6) f.x = -6;
      if (f.x < -6) f.x = w + 6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${col},${f.a})`;
      ctx.fill();
    }
    rafId = requestAnimationFrame(frame);
  }

  window.setSnowActive = function (on) {
    running = Boolean(on);
    if (running) {
      canvas.style.display = 'block';
      resize();
      makeFlakes();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
    } else {
      canvas.style.display = 'none';
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  window.addEventListener('resize', () => { if (running) resize(); });
})();

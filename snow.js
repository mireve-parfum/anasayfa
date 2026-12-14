/* MIREVÉ | PARFUM v38 — Kar Yağışı Efekti (#86): sprite tabanlı, katmanlı, gerçekçi taneler */
(function () {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let rafId = null;
  let running = false;
  let flakes = [];
  let w = 0, h = 0, dpr = 1;
  let sprites = null;
  let spriteCol = '';
  let t = 0;

  // Katman tanımları: far = küçük/soluk/yavaş, mid = orta, near = büyük/net, blur = büyük/odak dışı, crystal = altı kollu
  const LAYERS = {
    far:     { size: 7,  alpha: [0.35, 0.6],  vy: [0.5, 0.95], sway: [0.12, 0.25] },
    mid:     { size: 11, alpha: [0.55, 0.8],  vy: [0.8, 1.35], sway: [0.18, 0.35] },
    near:    { size: 16, alpha: [0.75, 0.95], vy: [1.1, 1.7],  sway: [0.25, 0.5] },
    blur:    { size: 26, alpha: [0.22, 0.38], vy: [1.3, 1.8],  sway: [0.3, 0.55] },
    crystal: { size: 30, alpha: [0.8, 0.95],  vy: [0.55, 0.95], sway: [0.2, 0.4] }
  };

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function isMobile() {
    return Boolean(window.matchMedia && window.matchMedia('(max-width: 768px), (pointer: coarse)').matches);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function mkCanvas(px) {
    const c = document.createElement('canvas');
    c.width = c.height = Math.max(2, Math.ceil(px * dpr));
    return c;
  }

  // Yumuşak kenarlı radial gradient tane: çekirdek netliği (core) ve hale (halo) ayarlı
  function softDot(px, col, core, halo) {
    const c = mkCanvas(px);
    const g = c.getContext('2d');
    const r = c.width / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, `rgba(${col},1)`);
    grad.addColorStop(core, `rgba(${col},0.85)`);
    grad.addColorStop(Math.min(0.98, core + (1 - core) * 0.45), `rgba(${col},${halo})`);
    grad.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  // Altı kollu kristal: dallı kollar + yumuşak parıltı
  function crystal(px, col) {
    const c = mkCanvas(px);
    const g = c.getContext('2d');
    const s = c.width, cx = s / 2, R = s * 0.42;
    const glow = g.createRadialGradient(cx, cx, 0, cx, cx, s / 2);
    glow.addColorStop(0, `rgba(${col},0.55)`);
    glow.addColorStop(0.5, `rgba(${col},0.12)`);
    glow.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = glow;
    g.fillRect(0, 0, s, s);
    g.translate(cx, cx);
    g.strokeStyle = `rgba(${col},0.95)`;
    g.lineCap = 'round';
    g.shadowColor = `rgba(${col},0.9)`;
    g.shadowBlur = s * 0.05;
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((Math.PI / 3) * i);
      g.lineWidth = s * 0.05;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(R, 0); g.stroke();
      g.lineWidth = s * 0.032;
      [0.5, 0.78].forEach((p, k) => {
        const bl = R * (k ? 0.18 : 0.3);
        g.beginPath();
        g.moveTo(R * p, 0); g.lineTo(R * p + bl * Math.cos(Math.PI / 3), bl * Math.sin(Math.PI / 3));
        g.moveTo(R * p, 0); g.lineTo(R * p + bl * Math.cos(Math.PI / 3), -bl * Math.sin(Math.PI / 3));
        g.stroke();
      });
      g.restore();
    }
    g.fillStyle = `rgba(${col},1)`;
    g.beginPath(); g.arc(0, 0, s * 0.045, 0, Math.PI * 2); g.fill();
    return c;
  }

  function buildSprites(col) {
    spriteCol = col;
    sprites = {
      far:     softDot(LAYERS.far.size, col, 0.2, 0.28),
      mid:     softDot(LAYERS.mid.size, col, 0.3, 0.35),
      near:    softDot(LAYERS.near.size, col, 0.5, 0.45),
      blur:    softDot(LAYERS.blur.size, col, 0.05, 0.3),
      crystal: crystal(LAYERS.crystal.size, col)
    };
  }

  function makeFlakes() {
    const mob = isMobile();
    const count = mob ? 24 : 52;
    const nCrystal = mob ? 2 : 4;
    const nBlur = mob ? 2 : 5;
    const nNear = mob ? 4 : 8;
    const nMid = Math.round((count - nCrystal - nBlur - nNear) * 0.42);
    const plan = [];
    const push = (k, n) => { for (let i = 0; i < n; i++) plan.push(k); };
    push('crystal', nCrystal); push('blur', nBlur); push('near', nNear); push('mid', nMid);
    push('far', count - plan.length);
    flakes = plan.map(kind => {
      const L = LAYERS[kind];
      const scale = rnd(0.8, 1.2);
      return {
        kind,
        x: Math.random() * w,
        y: Math.random() * h,
        size: L.size * scale,
        vy: rnd(L.vy[0], L.vy[1]),
        vx: (Math.random() - 0.5) * 0.3,
        a: rnd(L.alpha[0], L.alpha[1]),
        sway: rnd(L.sway[0], L.sway[1]),
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vr: kind === 'crystal' ? (Math.random() < 0.5 ? -1 : 1) * rnd(0.004, 0.01) : 0
      };
    });
  }

  function frame() {
    if (!running) return;
    t += 1;
    const theme = document.documentElement.getAttribute('data-theme');
    const col = theme === 'paris-editorial' ? '140,140,140' : '255,250,245';
    if (col !== spriteCol) buildSprites(col);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const wind = Math.sin(t * 0.004) * 0.35 + Math.sin(t * 0.0013) * 0.2; // yavaş rüzgâr salınımı
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const m = f.size * 0.5 + 4;
      f.y += f.vy;
      f.x += f.vx + wind * (f.size / 16 + 0.3) * 0.5 + Math.sin(f.y * 0.012 + f.phase) * f.sway;
      if (f.y > h + m) { f.y = -m; f.x = Math.random() * w; }
      if (f.x > w + m) f.x = -m;
      if (f.x < -m) f.x = w + m;
      f.rot += f.vr;
      const c = Math.cos(f.rot) * dpr, s = Math.sin(f.rot) * dpr;
      ctx.setTransform(c, s, -s, c, f.x * dpr, f.y * dpr);
      ctx.globalAlpha = f.a;
      ctx.drawImage(sprites[f.kind], -f.size / 2, -f.size / 2, f.size, f.size);
    }
    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    canvas.style.display = 'none';
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  let wanted = false;
  function apply() {
    if (wanted && !(reduceMq && reduceMq.matches)) {
      running = true;
      canvas.style.display = 'block';
      resize();
      buildSprites(spriteCol || '255,250,245');
      makeFlakes();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
    } else {
      stop();
    }
  }

  window.setSnowActive = function (on) {
    wanted = Boolean(on);
    apply();
  };

  window.addEventListener('resize', () => {
    if (!running) return;
    resize();
    buildSprites(spriteCol);
  });
  if (reduceMq && reduceMq.addEventListener) reduceMq.addEventListener('change', apply);

  // Sekme gizliyken animasyonu durdur (pil/CPU), görününce kaldığı yerden devam ettir
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else if (running && !rafId) {
      rafId = requestAnimationFrame(frame);
    }
  });
})();

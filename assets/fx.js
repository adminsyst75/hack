/* BREACH//LAB — effets visuels : pluie matrix, carte réseau, particules, sons */
(function () {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FX = { RM, rainColor: '#00ff9c', soundOn: true };
  window.FX = FX;

  /* ---------- Pluie matrix ---------- */
  FX.rain = function (canvas) {
    const ctx = canvas.getContext('2d');
    const size = 16;
    const chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF<>/\\{}$#%';
    let w, h, drops;
    function resize() {
      w = canvas.width = innerWidth;
      h = canvas.height = innerHeight;
      drops = Array.from({ length: Math.ceil(w / size) }, () => (Math.random() * -60) | 0);
    }
    function draw() {
      ctx.fillStyle = 'rgba(3,8,6,.13)';
      ctx.fillRect(0, 0, w, h);
      ctx.font = size + 'px monospace';
      for (let i = 0; i < drops.length; i++) {
        const ch = chars[(Math.random() * chars.length) | 0];
        const y = drops[i] * size;
        ctx.fillStyle = Math.random() > 0.975 ? '#eafff6' : FX.rainColor;
        ctx.fillText(ch, i * size, y);
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    }
    resize();
    addEventListener('resize', resize);
    if (RM) { for (let i = 0; i < 80; i++) draw(); return; }
    let last = 0;
    (function frame(t) {
      requestAnimationFrame(frame);
      if (document.hidden || t - last < 48) return;
      last = t;
      draw();
    })(0);
  };

  /* ---------- Particules / confettis ---------- */
  const pc = () => document.getElementById('fx');
  let parts = [], running = false;
  function loop() {
    const cv = pc(), ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(p => p.life > 0 && p.y < cv.height + 40);
    for (const p of parts) {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.rot += p.vr; p.life--;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 30);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, cv.width, cv.height); }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
  const COLORS = ['#00ff9c', '#27e1ff', '#ff2e63', '#ffd23f', '#ffffff'];
  FX.burst = function (x, y, n = 70) {
    if (RM) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 9;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, g: 0.28, life: 60 + Math.random() * 50,
        s: 4 + Math.random() * 7, c: COLORS[(Math.random() * COLORS.length) | 0], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 });
    }
    kick();
  };
  FX.confetti = function () {
    if (RM) return;
    const w = innerWidth;
    for (let i = 0; i < 160; i++) {
      parts.push({ x: Math.random() * w, y: -20 - Math.random() * 300, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, g: 0.05,
        life: 200 + Math.random() * 100, s: 6 + Math.random() * 8, c: COLORS[(Math.random() * COLORS.length) | 0], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 });
    }
    kick();
  };
  function sizeFx() { const c = pc(); if (c) { c.width = innerWidth; c.height = innerHeight; } }
  addEventListener('resize', sizeFx);
  document.addEventListener('DOMContentLoaded', sizeFx);

  /* ---------- Sons (WebAudio, aucun fichier) ---------- */
  let ac;
  function tone(f, d, type = 'square', v = 0.05, when = 0) {
    if (!FX.soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when;
      o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.03);
    } catch (e) { /* audio indisponible */ }
  }
  FX.beep = {
    click: () => tone(880, 0.05, 'square', 0.03),
    key: () => tone(1100 + Math.random() * 500, 0.02, 'square', 0.012),
    ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.05, i * 0.09)),
    fail: () => { tone(160, 0.25, 'sawtooth', 0.07); tone(110, 0.3, 'sawtooth', 0.07, 0.12); },
    rank: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.1)),
  };

  /* ---------- Utilitaires ---------- */
  FX.type = (el, text, speed = 22) => new Promise(res => {
    if (RM) { el.textContent = text; return res(); }
    el.textContent = ''; let i = 0;
    (function step() {
      el.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(step, speed + Math.random() * speed); else res();
    })();
  });
  FX.count = (el, to, ms = 1200) => {
    if (RM) { el.textContent = to; return; }
    const t0 = performance.now();
    (function s(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(s); })(t0);
  };
  FX.glow = function () {
    const g = document.getElementById('cursor-glow');
    if (!g || matchMedia('(pointer: coarse)').matches) return;
    addEventListener('pointermove', e => { g.style.transform = `translate(${e.clientX - 200}px,${e.clientY - 200}px)`; }, { passive: true });
  };

  /* ---------- Carte réseau animée ---------- */
  FX.NetMap = class {
    constructor(canvas, nodes, opts) {
      this.cv = canvas; this.ctx = canvas.getContext('2d'); this.nodes = nodes; this.opts = opts;
      this.packets = []; this.rings = []; this.hover = null; this.visible = true; this.t = 0;
      this.resize();
      addEventListener('resize', () => this.resize());
      canvas.addEventListener('pointermove', e => this.move(e));
      canvas.addEventListener('pointerleave', () => { this.hover = null; canvas.style.cursor = 'default'; opts.onHover && opts.onHover(null); });
      canvas.addEventListener('click', e => { const n = this.hit(e); if (n) opts.onClick(n.id); });
      if ('IntersectionObserver' in window) new IntersectionObserver(en => { this.visible = en[0].isIntersecting; }).observe(canvas);
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }
    resize() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      this.w = this.cv.clientWidth; this.h = this.cv.clientHeight;
      this.cv.width = this.w * dpr; this.cv.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.cx = this.w / 2; this.cy = this.h / 2;
      const N = this.nodes.length, small = this.w < 600;
      const rx = Math.min(this.w * 0.4, 520), ry = this.h * 0.36;
      this.nodes.forEach((n, i) => {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? 1 : 0.62;
        n.x = this.cx + Math.cos(a) * rx * k; n.y = this.cy + Math.sin(a) * ry * k; n.r = small ? 15 : 19;
      });
    }
    hit(e) {
      const r = this.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      return this.nodes.find(n => Math.hypot(n.x - x, n.y - y) < n.r + 10) || null;
    }
    move(e) {
      const n = this.hit(e); this.hover = n;
      this.cv.style.cursor = n ? 'pointer' : 'default';
      if (this.opts.onHover) { const r = this.cv.getBoundingClientRect(); this.opts.onHover(n, n ? n.x : 0, n ? n.y : 0, r); }
    }
    pulse(id) {
      const n = this.nodes.find(x => x.id === id); if (!n) return;
      for (let i = 0; i < 3; i++) this.rings.push({ x: n.x, y: n.y, r: n.r, a: 1, d: i * 8, c: '255,46,99' });
    }
    loop(ts) {
      requestAnimationFrame(this.loop);
      if (document.hidden || !this.visible) return;
      this.t = ts / 1000; this.draw();
    }
    draw() {
      const { ctx, w, h, cx, cy, t } = this;
      const solvedN = this.nodes.filter(n => this.opts.solved(n.id)).length, ratio = solvedN / this.nodes.length, done = ratio === 1;
      ctx.clearRect(0, 0, w, h);

      // cercles radar
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        ctx.strokeStyle = `rgba(0,255,156,${0.07})`;
        ctx.beginPath(); ctx.ellipse(cx, cy, (Math.min(w * 0.4, 520) * i) / 3.2, (h * 0.36 * i) / 3.2, 0, 0, 7); ctx.stroke();
      }
      // balayage radar
      if (!RM) {
        const ang = t * 0.9;
        if (ctx.createConicGradient) {
          const g = ctx.createConicGradient(ang, cx, cy);
          g.addColorStop(0, 'rgba(0,255,156,.22)'); g.addColorStop(0.12, 'rgba(0,255,156,0)'); g.addColorStop(1, 'rgba(0,255,156,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, Math.min(w * 0.46, 580), h * 0.44, 0, 0, 7); ctx.fill();
        }
      }
      // liens
      this.nodes.forEach((n, i) => {
        const s = this.opts.solved(n.id);
        ctx.setLineDash([5, 7]); ctx.lineDashOffset = RM ? 0 : (s ? 1 : -1) * t * 22;
        ctx.strokeStyle = s ? 'rgba(255,46,99,.55)' : 'rgba(39,225,255,.22)'; ctx.lineWidth = s ? 1.6 : 1;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(n.x, n.y); ctx.stroke();
        const m = this.nodes[(i + 1) % this.nodes.length];
        ctx.strokeStyle = 'rgba(39,225,255,.08)'; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
      });
      ctx.setLineDash([]);
      // paquets
      if (!RM && this.packets.length < 46 && Math.random() < 0.35) {
        const i = (Math.random() * this.nodes.length) | 0, s = this.opts.solved(this.nodes[i].id);
        this.packets.push({ i, p: s ? 1 : 0, dir: s ? -1 : 1, v: 0.006 + Math.random() * 0.012, s });
      }
      this.packets = this.packets.filter(k => (k.p += k.dir * k.v) >= 0 && k.p <= 1);
      for (const k of this.packets) {
        const n = this.nodes[k.i], x = cx + (n.x - cx) * k.p, y = cy + (n.y - cy) * k.p;
        ctx.fillStyle = k.s ? '#ff2e63' : '#27e1ff'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
      }
      ctx.shadowBlur = 0;

      // noyau ROOT
      const base = Math.min(w, h) * 0.075 + 12, pr = base + Math.sin(t * 2) * 2.5;
      const col = done ? '255,210,63' : '0,255,156';
      const gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, pr * 2.4);
      gr.addColorStop(0, `rgba(${col},.35)`); gr.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, pr * 2.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#04100b'; ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, pr, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = `rgba(${col},.9)`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, pr + 7, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgb(${col})`; ctx.font = 'bold 13px ui-monospace,Menlo,Consolas,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ROOT', cx, cy - 6); ctx.font = '11px ui-monospace,Menlo,Consolas,monospace'; ctx.fillText(`${solvedN}/${this.nodes.length}`, cx, cy + 9);

      // ondes de choc
      this.rings = this.rings.filter(r => r.a > 0.02);
      for (const r of this.rings) {
        if (r.d > 0) { r.d--; continue; }
        r.r += 2.4; r.a *= 0.95;
        ctx.strokeStyle = `rgba(${r.c},${r.a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke();
      }

      // nœuds
      this.nodes.forEach((n, i) => {
        const s = this.opts.solved(n.id), hov = this.hover === n, R = n.r * (hov ? 1.28 : 1) + (s ? Math.sin(t * 3 + i) * 1.2 : 0);
        const c = s ? '255,46,99' : '39,225,255';
        const g = ctx.createRadialGradient(n.x, n.y, 2, n.x, n.y, R * 2.4);
        g.addColorStop(0, `rgba(${c},${s ? 0.45 : 0.22})`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(n.x, n.y, R * 2.4, 0, 7); ctx.fill();
        ctx.fillStyle = s ? '#2a0713' : '#041418'; ctx.strokeStyle = `rgb(${c})`; ctx.lineWidth = hov ? 3 : 2;
        ctx.beginPath(); ctx.arc(n.x, n.y, R, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = `rgb(${c})`; ctx.font = `bold ${R * 0.78}px ui-monospace,Menlo,Consolas,monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(s ? '✓' : String(i + 1).padStart(2, '0'), n.x, n.y + 1);
        ctx.font = '11px ui-monospace,Menlo,Consolas,monospace'; ctx.fillStyle = s ? '#ff7a9a' : '#8fe9f7';
        ctx.fillText(n.label, n.x, n.y + R + 14);
      });
    }
  };
})();

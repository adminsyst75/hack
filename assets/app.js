/* BREACH//LAB — logique du jeu : état, rangs, XP, modales, partage */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const CH = window.CHALLENGES, KEY = 'breachlab.v1';
  const RANKS = [
    { n: 'SCRIPT KIDDIE', xp: 0 }, { n: 'APPRENTI', xp: 250 }, { n: 'PENTESTER', xp: 700 },
    { n: 'BLACK HAT', xp: 1200 }, { n: 'ELITE', xp: 1600 }, { n: 'ROOT', xp: Infinity },
  ];
  const HINT_COST = 20;
  const TOTAL_XP = CH.reduce((a, c) => a + c.xp, 0);

  /* ---------- État ---------- */
  let S = load();
  function load() {
    const def = { solved: {}, hints: {}, tries: {}, bonus: false, sound: true };
    try { return Object.assign(def, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return def; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } }
  const xp = () => Object.values(S.solved).reduce((a, b) => a + b, 0) + (S.bonus ? window.BONUS.xp : 0);
  const solvedN = () => Object.keys(S.solved).length;
  function rankIdx() {
    if (solvedN() === CH.length) return RANKS.length - 1;
    let r = 0; RANKS.slice(0, -1).forEach((k, i) => { if (xp() >= k.xp) r = i; }); return r;
  }
  FX.soundOn = !!S.sound;

  /* ---------- SHA-256 (WebCrypto + repli JS pur pour file://) ---------- */
  function sha256js(str) {
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const bytes = Array.from(new TextEncoder().encode(str)), l = bytes.length * 8;
    bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
    bytes.push(0, 0, 0, 0, (l >>> 24) & 255, (l >>> 16) & 255, (l >>> 8) & 255, l & 255);
    const K = [], H = []; let n = 2, cnt = 0;
    while (cnt < 64) {
      let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; }
      if (p) { if (cnt < 8) H[cnt] = (Math.pow(n, 0.5) % 1) * 4294967296 | 0; K[cnt] = (Math.pow(n, 1 / 3) % 1) * 4294967296 | 0; cnt++; }
      n++;
    }
    for (let i = 0; i < bytes.length; i += 64) {
      const w = [];
      for (let j = 0; j < 16; j++) w[j] = (bytes[i + j * 4] << 24) | (bytes[i + j * 4 + 1] << 16) | (bytes[i + j * 4 + 2] << 8) | bytes[i + j * 4 + 3];
      for (let j = 16; j < 64; j++) {
        const s0 = rr(w[j - 15], 7) ^ rr(w[j - 15], 18) ^ (w[j - 15] >>> 3), s1 = rr(w[j - 2], 17) ^ rr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let j = 0; j < 64; j++) {
        const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[j] + w[j]) | 0;
        const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  async function sha256(str) {
    if (window.crypto && crypto.subtle) {
      try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { /* repli */ }
    }
    return sha256js(str);
  }
  window.__sha256js = sha256js; // exposé pour les tests
  const normFlag = s => s.trim().replace(/^breach\{/i, 'BREACH{');

  /* ---------- Toasts / ticker ---------- */
  function toast(html, bad) {
    const t = Sim.el('div', 'toast' + (bad ? ' bad' : ''), html); $('#toasts').appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .4s'; setTimeout(() => t.remove(), 450); }, 3200);
  }
  const FAKE_USERS = ['admin', 'root', 'test', 'guest', 'oracle', 'ubuntu', 'postgres'], PATHS = ['/login', '/wp-admin', '/.env', '/api/v1/users', '/phpmyadmin', '/.git/config', '/admin'];
  const rip = () => `${(Math.random() * 223 + 1) | 0}.${(Math.random() * 255) | 0}.${(Math.random() * 255) | 0}.${(Math.random() * 255) | 0}`;
  const clock = () => new Date().toLocaleTimeString('fr-FR');
  function tick(html, real) {
    const box = $('#ticker'); const d = Sim.el('div', real ? 'real' : '', `<span class="t">[${clock()}]</span> ${html}`);
    box.appendChild(d); while (box.children.length > 7) box.firstChild.remove();
    const wrap = box.parentElement; wrap.scrollTop = wrap.scrollHeight;
  }
  function fakeTick() {
    const k = Math.random(), ip = rip(), u = FAKE_USERS[(Math.random() * FAKE_USERS.length) | 0];
    if (k < 0.4) tick(`${ip} → ssh: tentative <b>${u}:${Math.random().toString(36).slice(2, 8)}</b> ✖`);
    else if (k < 0.7) tick(`${ip} → GET ${PATHS[(Math.random() * PATHS.length) | 0]} 404`);
    else if (k < 0.9) tick(`${ip} → scan de ports 1-1024 détecté`);
    else tick(`IDS : payload suspect <b>' OR 1=1--</b> bloqué (ou pas)`);
  }

  /* ---------- HUD & cartes ---------- */
  function renderHUD() {
    const r = rankIdx(), cur = RANKS[r], nxt = RANKS[r + 1];
    $('#hud-rank').textContent = cur.n;
    $('#hud-flags').textContent = `${solvedN()}/${CH.length}`;
    let pct = 100, label = `${xp()} XP`;
    if (nxt) {
      const target = nxt.xp === Infinity ? TOTAL_XP : nxt.xp;
      pct = Math.max(2, Math.min(100, ((xp() - cur.xp) / (target - cur.xp)) * 100));
      label = `${xp()} / ${nxt.xp === Infinity ? 'ROOT' : nxt.xp + ' XP'}`;
    }
    $('#hud-bar').style.width = pct + '%'; $('#hud-xp').textContent = label;
    $('#btn-sound').textContent = S.sound ? '🔊' : '🔇';
  }
  let filter = 'Tous';
  function renderChips() {
    const cats = ['Tous', ...new Set(CH.map(c => c.cat))];
    $('#chips').innerHTML = cats.map(c => `<button class="chip ${c === filter ? 'on' : ''}" data-c="${c}" type="button">${c}</button>`).join('');
  }
  function renderCards() {
    $('#grid').innerHTML = CH.map((c, i) => ({ c, i })).filter(({ c }) => filter === 'Tous' || c.cat === filter).map(({ c, i }) => {
      const sol = S.solved[c.id] !== undefined;
      return `<button class="card ${sol ? 'solved' : ''}" data-id="${c.id}" style="animation-delay:${i * 50}ms" type="button">
        <div class="row1"><span>#${String(i + 1).padStart(2, '0')}</span><span>${c.cat.toUpperCase()}</span></div>
        <h4>${c.title}</h4>
        <div class="meta"><span class="skulls">${'▰'.repeat(c.diff)}<i>${'▰'.repeat(4 - c.diff)}</i></span><span>${c.xp} XP</span></div>
        <div class="st">${sol ? '☠ COMPROMIS · +' + S.solved[c.id] + ' XP' : '▸ CIBLE ACTIVE'}</div></button>`;
    }).join('');
  }

  /* ---------- Carte réseau ---------- */
  let netmap;
  function initMap() {
    const tip = $('#map-tip');
    netmap = new FX.NetMap($('#map'), CH.map(c => ({ id: c.id, label: c.n, title: c.title })), {
      solved: id => S.solved[id] !== undefined,
      onClick: id => { FX.beep.click(); openChallenge(id); },
      onHover: (n, x, y) => {
        if (!n) { tip.classList.add('hidden'); return; }
        const c = CH.find(k => k.id === n.id), sol = S.solved[c.id] !== undefined;
        tip.innerHTML = `<b>${c.n}</b> · ${c.title}<br>${sol ? '<em>COMPROMIS</em>' : c.cat + ' · ' + c.xp + ' XP'}`;
        tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.remove('hidden');
      },
    });
  }

  /* ---------- Modale défi ---------- */
  let cur = null, lastFocus = null;
  function openChallenge(id, push = true) {
    const c = CH.find(k => k.id === id); if (!c) return;
    cur = c; lastFocus = document.activeElement;
    $('#m-cat').textContent = c.cat.toUpperCase();
    $('#m-diff').textContent = ['', 'FACILE', 'MOYEN', 'DIFFICILE', 'EXPERT'][c.diff];
    $('#m-xp').textContent = c.xp + ' XP';
    $('#m-title').textContent = c.title; $('#m-story').innerHTML = c.story;
    const sim = $('#m-sim'); sim.innerHTML = ''; c.build(sim);
    $('#m-hints').innerHTML = ''; $('#m-flag').value = '';
    const sol = S.solved[c.id] !== undefined;
    for (let i = 0; i < (S.hints[c.id] || 0); i++) addHint(i);
    updateHintBtn();
    $('#m-flag').placeholder = sol ? 'Déjà compromis ✓ (tu peux rejouer)' : 'BREACH{...}';
    $('#modal').classList.remove('hidden'); document.body.style.overflow = 'hidden';
    $('#modal').scrollTop = 0;
    if (push) { try { history.replaceState(null, '', '#' + c.id); } catch (e) { /* ignore */ } }
    const first = sim.querySelector('input,textarea'); if (first && !matchMedia('(pointer: coarse)').matches) setTimeout(() => first.focus(), 60);
  }
  function closeChallenge() {
    $('#modal').classList.add('hidden'); $('#m-sim').innerHTML = ''; cur = null; document.body.style.overflow = '';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function addHint(i) { $('#m-hints').appendChild(Sim.el('div', 'hint', `💡 Indice ${i + 1} : ${cur.hints[i]}`)); }
  function updateHintBtn() {
    const used = S.hints[cur.id] || 0, b = $('#m-hint');
    if (used >= cur.hints.length) { b.style.display = 'none'; return; }
    b.style.display = ''; b.textContent = S.solved[cur.id] !== undefined ? `Voir l'indice ${used + 1}` : `Indice ${used + 1}/${cur.hints.length} (−${HINT_COST} XP)`;
  }

  async function submitFlag(e) {
    e.preventDefault(); if (!cur) return;
    const val = normFlag($('#m-flag').value); if (!val) return;
    const ok = (await sha256(val)) === cur.hash, box = $('#modal-box');
    S.tries[cur.id] = (S.tries[cur.id] || 0) + 1; save();
    box.classList.remove('shake', 'ok'); void box.offsetWidth;
    if (!ok) {
      box.classList.add('shake'); FX.beep.fail();
      toast('✖ Flag incorrect. Relis la sortie de la simulation.', true);
      tick(`<b>ALERTE</b> : tentative de flag invalide sur ${cur.n}`, true); return;
    }
    const first = S.solved[cur.id] === undefined;
    if (!first) { toast('Déjà validé ✓ — aucun XP supplémentaire.'); return; }
    const gain = Math.max(10, cur.xp - HINT_COST * (S.hints[cur.id] || 0));
    const before = rankIdx(); S.solved[cur.id] = gain; save();
    box.classList.add('ok'); const st = $('#m-stamp'); st.classList.remove('show'); void st.offsetWidth; st.classList.add('show');
    const r = $('#modal-box .flagform button').getBoundingClientRect();
    FX.burst(r.left + r.width / 2, r.top + r.height / 2, 90); FX.beep.ok();
    netmap.pulse(cur.id);
    toast(`☠ ${cur.title} compromis ! <b>+${gain} XP</b>`);
    tick(`<b>${cur.n}</b> COMPROMIS — exfiltration en cours (+${gain} XP)`, true);
    renderHUD(); renderCards(); updateHintBtn();
    const after = rankIdx();
    const cid = cur.id, shut = () => { if (cur && cur.id === cid) closeChallenge(); };
    if (solvedN() === CH.length) setTimeout(() => { shut(); showOverlay(RANKS[after].n, 'TOUS LES SERVEURS SONT COMPROMIS', true); }, 1700);
    else if (after > before) setTimeout(() => { shut(); showOverlay(RANKS[after].n, 'NOUVEAU RANG DÉBLOQUÉ', false); }, 1700);
  }

  /* ---------- Overlay rang ---------- */
  function showOverlay(name, small, gold) {
    const o = $('#overlay');
    o.innerHTML = `<div><div class="small">${small}</div><div class="big glitch ${gold ? 'gold' : ''}" data-text="${name}">${name}</div>
      <div class="subt">${xp()} XP · ${solvedN()}/${CH.length} flags</div><button class="btn" id="ov-share" type="button">Partager ma progression</button></div>`;
    o.classList.remove('hidden'); FX.beep.rank(); FX.confetti(); if (gold) { FX.rainColor = '#ffd23f'; setTimeout(FX.confetti, 1400); }
    const off = () => o.classList.add('hidden');
    o.onclick = ev => { if (ev.target.id === 'ov-share') { off(); openShare(); } else off(); };
  }

  /* ---------- Partage ---------- */
  const siteUrl = () => location.origin.startsWith('http') ? location.origin + location.pathname : 'https://github.com';
  const shareText = () => `Je viens d'atteindre le rang ${RANKS[rankIdx()].n} sur BREACH//LAB 💀 ${solvedN()}/${CH.length} serveurs compromis (${xp()} XP). Tu fais mieux ? ${siteUrl()} #cybersecurity #CTF #infosec`;
  function drawCard() {
    const cv = $('#card'), g = cv.getContext('2d'), W = 1200, H = 630, r = rankIdx(), done = solvedN() === CH.length;
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#02100a'); grd.addColorStop(1, '#0a0210');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(0,255,156,.08)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = done ? '#ffd23f' : '#00ff9c'; g.lineWidth = 4; g.strokeRect(24, 24, W - 48, H - 48);
    g.textBaseline = 'alphabetic'; g.font = 'bold 54px ui-monospace,Menlo,Consolas,monospace';
    g.fillStyle = '#00ff9c'; g.shadowColor = '#00ff9c'; g.shadowBlur = 18; g.fillText('BREACH', 70, 120);
    const bw = g.measureText('BREACH').width; g.fillStyle = '#ff2e63'; g.shadowColor = '#ff2e63'; g.fillText('//', 70 + bw, 120);
    const sw = g.measureText('//').width; g.fillStyle = '#00ff9c'; g.shadowColor = '#00ff9c'; g.fillText('LAB', 70 + bw + sw, 120); g.shadowBlur = 0;
    g.font = '24px ui-monospace,Menlo,Consolas,monospace'; g.fillStyle = '#5f8a7a'; g.fillText('RANG ATTEINT', 70, 230);
    g.font = 'bold 96px ui-monospace,Menlo,Consolas,monospace'; g.fillStyle = done ? '#ffd23f' : '#c8ffe9'; g.shadowColor = g.fillStyle; g.shadowBlur = 24;
    g.fillText(RANKS[r].n, 70, 330); g.shadowBlur = 0;
    g.font = '34px ui-monospace,Menlo,Consolas,monospace'; g.fillStyle = '#27e1ff'; g.fillText(`${xp()} XP  ·  ${solvedN()}/${CH.length} flags`, 70, 400);
    // mini carte
    const cx = 930, cy = 400, N = CH.length;
    CH.forEach((c, i) => {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? 1 : 0.62, x = cx + Math.cos(a) * 190 * k, y = cy + Math.sin(a) * 140 * k, s = S.solved[c.id] !== undefined;
      g.strokeStyle = s ? 'rgba(255,46,99,.6)' : 'rgba(39,225,255,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
      g.fillStyle = s ? '#ff2e63' : '#0a2a30'; g.strokeStyle = s ? '#ff2e63' : '#27e1ff'; g.shadowColor = g.strokeStyle; g.shadowBlur = s ? 16 : 6;
      g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
    });
    g.fillStyle = '#04100b'; g.strokeStyle = done ? '#ffd23f' : '#00ff9c'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fill(); g.stroke();
    g.fillStyle = g.strokeStyle; g.font = 'bold 15px ui-monospace,Menlo,Consolas,monospace'; g.textAlign = 'center'; g.fillText('ROOT', cx, cy + 5); g.textAlign = 'left';
    g.font = '26px ui-monospace,Menlo,Consolas,monospace'; g.fillStyle = '#c8ffe9'; g.fillText('Tu fais mieux ? 😈', 70, 540);
    g.font = '22px ui-monospace,Menlo,Consolas,monospace'; g.fillStyle = '#5f8a7a'; g.fillText(siteUrl().replace(/^https?:\/\//, ''), 70, 580);
  }
  function openShare() {
    drawCard(); const t = shareText(), u = siteUrl();
    $('#s-x').href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(t);
    $('#s-li').href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(u);
    $('#share').classList.remove('hidden'); document.body.style.overflow = 'hidden';
  }
  function closeShare() { $('#share').classList.add('hidden'); if (!cur) document.body.style.overflow = ''; }

  /* ---------- Boot & hero ---------- */
  function boot() {
    const b = $('#boot'); if (FX.RM || sessionStorage.getItem('bl.boot')) return;
    sessionStorage.setItem('bl.boot', '1'); b.classList.remove('hidden');
    const lines = ['[ OK ] initialisation du noyau BREACH//LAB', '[ OK ] chargement des exploits (simulés, promis)', '[ .. ] contournement du pare-feu', '[ OK ] 11 cibles détectées sur le réseau', '[ !! ] ACCÈS ACCORDÉ — bonne chasse, recrue.'];
    const pre = $('#boot-text'); let i = 0, done = false;
    const end = () => { if (done) return; done = true; b.style.transition = 'opacity .5s'; b.style.opacity = '0'; setTimeout(() => b.classList.add('hidden'), 520); };
    (function next() { if (done) return; if (i >= lines.length) return setTimeout(end, 500); pre.textContent += lines[i++] + '\n'; FX.beep.key(); setTimeout(next, 330); })();
    $('#boot-skip').onclick = end; addEventListener('keydown', end, { once: true });
  }
  async function hero() {
    const phrases = ['Exploite une injection SQL.', 'Vole un cookie de session.', 'Forge un JWT.', 'Trouve le port fantôme.', 'Escalade tes privilèges.', 'Deviens ROOT.'];
    const el = $('#typed'); let i = 0;
    for (;;) { await FX.type(el, phrases[i++ % phrases.length], 38); await Sim.sleep(1400); if (FX.RM) await Sim.sleep(2000); }
  }
  function countUp() {
    const els = [...document.querySelectorAll('[data-count]')];
    const io = new IntersectionObserver(en => en.forEach(x => { if (x.isIntersecting) { FX.count(x.target, +x.target.dataset.count); io.unobserve(x.target); } }));
    els.forEach(e => io.observe(e));
  }
  function repoLinks() {
    let url = 'https://github.com';
    const m = location.hostname.match(/^(.+)\.github\.io$/);
    if (m) { const repo = location.pathname.split('/')[1]; url = 'https://github.com/' + m[1] + (repo ? '/' + repo : ''); }
    ['#repo-link', '#repo-link2'].forEach(s => { $(s).href = url; });
  }

  /* ---------- Init ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    FX.rain($('#rain')); FX.glow(); boot(); hero(); countUp(); repoLinks();
    renderChips(); renderCards(); renderHUD(); initMap();
    for (let i = 0; i < 5; i++) fakeTick(); setInterval(() => { if (!document.hidden) fakeTick(); }, 1900);

    $('#chips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { filter = c.dataset.c; renderChips(); renderCards(); } });
    $('#grid').addEventListener('click', e => { const c = e.target.closest('.card'); if (c) { FX.beep.click(); openChallenge(c.dataset.id); } });
    $('#grid').addEventListener('pointermove', e => {
      const c = e.target.closest('.card'); if (!c || FX.RM) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', (x - 0.5) * 10 + 'deg'); c.style.setProperty('--rx', (0.5 - y) * 10 + 'deg'); c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
    });
    $('#grid').addEventListener('pointerleave', e => { document.querySelectorAll('.card').forEach(c => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }); }, true);

    $('#m-close').onclick = closeChallenge;
    $('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeChallenge(); });
    $('#m-form').addEventListener('submit', submitFlag);
    $('#m-hint').onclick = () => {
      const used = S.hints[cur.id] || 0; if (used >= cur.hints.length) return;
      S.hints[cur.id] = used + 1; save(); addHint(used); updateHintBtn(); FX.beep.click();
      if (S.solved[cur.id] === undefined) toast(`Indice utilisé : <b>−${HINT_COST} XP</b> sur ce défi`);
    };
    addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!$('#share').classList.contains('hidden')) closeShare(); else if (!$('#modal').classList.contains('hidden')) closeChallenge(); }
    });
    $('#btn-sound').onclick = () => { S.sound = !S.sound; FX.soundOn = S.sound; save(); renderHUD(); FX.beep.click(); };
    $('#btn-share').onclick = openShare; $('#s-close').onclick = closeShare;
    $('#share').addEventListener('mousedown', e => { if (e.target.id === 'share') closeShare(); });
    $('#s-dl').onclick = () => { const a = document.createElement('a'); a.download = 'breach-lab-score.png'; a.href = $('#card').toDataURL('image/png'); a.click(); };
    $('#s-copy').onclick = async () => { try { await navigator.clipboard.writeText(shareText()); toast('Texte copié ✓'); } catch (e) { toast('Copie impossible, sélectionne le texte à la main.', true); } };
    $('#btn-reset').onclick = () => { if (confirm('Effacer toute ta progression ?')) { localStorage.removeItem(KEY); S = { solved: {}, hints: {}, tries: {}, bonus: false, sound: S.sound }; save(); FX.rainColor = '#00ff9c'; renderHUD(); renderCards(); toast('Progression réinitialisée.'); } };

    $('#bonus').addEventListener('submit', async e => {
      e.preventDefault(); const v = normFlag($('#bonus-in').value); if (!v) return;
      if ((await sha256(v)) === window.BONUS.hash) {
        if (S.bonus) return toast('Bonus déjà récupéré 😉');
        const before = rankIdx(); S.bonus = true; save(); FX.burst(innerWidth / 2, innerHeight - 80, 120); FX.beep.ok();
        toast(`🕵 Secret découvert ! <b>+${window.BONUS.xp} XP</b>`); tick('<b>BONUS</b> : un curieux a trouvé la console 👀', true); renderHUD();
        if (rankIdx() > before) setTimeout(() => showOverlay(RANKS[rankIdx()].n, 'NOUVEAU RANG DÉBLOQUÉ', false), 1200);
      } else { FX.beep.fail(); toast('Ce n\'est pas ça…', true); }
      $('#bonus-in').value = '';
    });

    // easter egg : taper "root" change la couleur de la pluie
    let buf = ''; addEventListener('keydown', e => {
      if (/input|textarea/i.test(e.target.tagName)) return; buf = (buf + e.key).slice(-4).toLowerCase();
      if (buf === 'root') { FX.rainColor = FX.rainColor === '#ff2e63' ? '#00ff9c' : '#ff2e63'; toast('root@lab:~# mode rouge activé'); }
    });

    // lien direct vers un défi : /#sqli
    const open = () => { const id = location.hash.slice(1); if (id && CH.some(c => c.id === id)) openChallenge(id, false); };
    open(); addEventListener('hashchange', open);

    console.log('%cBREACH//LAB', 'color:#00ff9c;font:bold 30px monospace;text-shadow:0 0 8px #00ff9c');
    console.log('%cCurieux, hein ? Voici ton flag bonus (à coller dans le champ « secret » en bas de page) :\n' + Sim.dec('QlJFQUNIe2YxMl9jX2VzdF9sZV9kZWJ1dF9kZV90b3V0fQ=='), 'color:#27e1ff;font:14px monospace');
  });
})();

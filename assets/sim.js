/* BREACH//LAB — briques de simulation : terminal, mini-navigateur, shell virtuel, mini-SQL.
   Tout est simulé dans le navigateur. Rien ne touche un vrai système. */
(function () {
  'use strict';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const dec = b64 => atob(b64);
  function rng(seed) { // mulberry32
    return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------- Terminal ---------- */
  class Terminal {
    constructor(root, opts) {
      this.opts = opts; this.hist = []; this.hi = 0; this.busy = false;
      root.classList.add('term');
      this.out = el('div', 'term-out');
      this.form = el('form', 'term-in');
      this.prompt = el('span', 'term-prompt');
      this.input = el('input');
      this.input.setAttribute('autocomplete', 'off'); this.input.setAttribute('autocapitalize', 'off');
      this.input.setAttribute('spellcheck', 'false'); this.input.setAttribute('aria-label', 'terminal');
      this.form.append(this.prompt, this.input);
      root.append(this.out, this.form);
      this.refreshPrompt();
      this.form.addEventListener('submit', e => { e.preventDefault(); this.run(this.input.value); });
      this.input.addEventListener('keydown', e => {
        if (window.FX && e.key.length === 1) FX.beep.key();
        if (e.key === 'ArrowUp') { e.preventDefault(); this.hi = Math.max(0, this.hi - 1); this.input.value = this.hist[this.hi] || ''; }
        if (e.key === 'ArrowDown') { e.preventDefault(); this.hi = Math.min(this.hist.length, this.hi + 1); this.input.value = this.hist[this.hi] || ''; }
      });
      root.addEventListener('click', () => { if (!getSelection().toString()) this.input.focus(); });
      if (opts.banner) this.print(opts.banner, 'dim');
    }
    refreshPrompt() { this.prompt.textContent = this.opts.prompt() + ' '; }
    print(html, cls) { const d = el('div', 'line ' + (cls || ''), html); this.out.appendChild(d); this.out.scrollTop = this.out.scrollHeight; }
    printText(t, cls) { this.print(esc(t), cls); }
    async run(line) {
      if (this.busy) return;
      this.print(`<span class="p">${esc(this.prompt.textContent)}</span>${esc(line)}`);
      this.input.value = '';
      if (!line.trim()) return;
      this.hist.push(line); this.hi = this.hist.length;
      if (line.trim() === 'clear') { this.out.innerHTML = ''; return; }
      this.busy = true;
      try {
        const res = await this.opts.handler(line.trim(), this);
        if (res !== undefined && res !== null && res !== '') this.printText(res);
      } finally { this.busy = false; this.refreshPrompt(); this.input.focus(); }
    }
  }

  /* ---------- Mini navigateur ---------- */
  class MiniBrowser {
    constructor(root, { host, start, routes, scheme = 'https', onNav }) {
      this.routes = routes; this.onNav = onNav;
      root.classList.add('mb');
      root.innerHTML = `<form class="mb-bar"><span class="mb-host">${esc(scheme + '://' + host)}</span><input class="mb-url" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="URL"><button class="btn sm" type="submit">GO</button></form><div class="mb-view"></div>`;
      this.url = root.querySelector('.mb-url'); this.view = root.querySelector('.mb-view');
      root.querySelector('form').addEventListener('submit', e => { e.preventDefault(); this.go(this.url.value); });
      this.view.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); this.go(a.getAttribute('data-go')); } });
      this.go(start);
    }
    go(path) {
      path = String(path || '/').trim(); if (!path.startsWith('/')) path = '/' + path;
      this.url.value = path;
      const r = this.routes(path) || { status: 404, html: '<p>404 — page introuvable.</p>' };
      this.view.innerHTML = `<div class="mb-status s${r.status}">HTTP ${r.status}</div><div class="mb-body">${r.html}</div>`;
      if (this.onNav) this.onNav(path, r);
    }
  }

  /* ---------- Système de fichiers virtuel + shell ---------- */
  function vfsResolve(path, cwd) {
    const out = [];
    for (const p of (path.startsWith('/') ? path : cwd + '/' + path).split('/')) {
      if (!p || p === '.') continue;
      if (p === '..') out.pop(); else out.push(p);
    }
    return '/' + out.join('/');
  }
  function vfsGet(fs, abs) {
    let n = fs;
    for (const p of abs.split('/').filter(Boolean)) {
      if (typeof n !== 'object' || n === null || !Object.prototype.hasOwnProperty.call(n, p)) return undefined;
      n = n[p];
    }
    return n;
  }
  function shell(line, st) {
    const t = line.trim().split(/\s+/), cmd = t[0], args = t.slice(1);
    const abs = p => vfsResolve(p.replace(/^~/, st.home), st.cwd);
    const denied = a => st.user !== 'root' && (st.denied || []).some(d => a === d || a.startsWith(d + '/'));
    switch (cmd) {
      case 'help': return st.help;
      case 'pwd': return st.cwd;
      case 'whoami': return st.user;
      case 'hostname': return st.host;
      case 'echo': return args.join(' ');
      case 'id': return st.user === 'root' ? 'uid=0(root) gid=0(root) groups=0(root)' : `uid=33(${st.user}) gid=33(${st.user}) groups=33(${st.user})`;
      case 'ls': {
        const flags = args.filter(a => a.startsWith('-')).join(''), p = args.find(a => !a.startsWith('-'));
        const a = abs(p || '.');
        if (denied(a)) return `ls: cannot open directory '${p}': Permission denied`;
        const n = vfsGet(st.fs, a);
        if (n === undefined) return `ls: cannot access '${p}': No such file or directory`;
        if (typeof n === 'string') return p;
        let names = Object.keys(n).sort();
        const all = flags.includes('a');
        if (!all) names = names.filter(x => !x.startsWith('.'));
        const label = names.map(x => typeof n[x] === 'object' ? x + '/' : x);
        if (all) label.unshift('./', '../');
        return label.join('  ');
      }
      case 'cat': {
        if (!args.length) return 'cat: missing operand';
        return args.map(p => {
          const a = abs(p);
          if (denied(a)) return `cat: ${p}: Permission denied`;
          const n = vfsGet(st.fs, a);
          if (n === undefined) return `cat: ${p}: No such file or directory`;
          if (typeof n === 'object') return `cat: ${p}: Is a directory`;
          return n;
        }).join('\n');
      }
      case 'cd': {
        const a = abs(args[0] || '~'), n = vfsGet(st.fs, a);
        if (n === undefined) return `cd: ${args[0]}: No such file or directory`;
        if (typeof n !== 'object') return `cd: ${args[0]}: Not a directory`;
        if (denied(a)) return `cd: ${args[0]}: Permission denied`;
        st.cwd = a; return '';
      }
      case 'sudo': return st.sudo ? st.sudo(args, st) : `sudo: ${st.user} is not in the sudoers file.`;
      default: return `${cmd}: command not found`;
    }
  }

  /* ---------- Mini évaluateur SQL (WHERE …) pour l'injection SQL ---------- */
  function sqlMatch(where, row) {
    const toks = []; let i = 0;
    while (i < where.length) {
      const ch = where[i];
      if (/\s|;/.test(ch)) { i++; continue; }
      if (where.startsWith('--', i) || ch === '#') break;                       // commentaire de fin de ligne
      if (where.startsWith('/*', i)) { const e = where.indexOf('*/', i + 2); if (e < 0) break; i = e + 2; continue; }
      if (ch === "'") {
        let j = i + 1, s = '';
        for (;;) {
          if (j >= where.length) throw new Error(`chaîne non terminée près de '${where.slice(i, i + 14)}'`);
          if (where[j] === "'") { if (where[j + 1] === "'") { s += "'"; j += 2; continue; } break; }
          s += where[j++];
        }
        toks.push({ t: 'str', v: s }); i = j + 1; continue;
      }
      if (/[0-9]/.test(ch)) { let j = i; while (j < where.length && /[0-9.]/.test(where[j])) j++; toks.push({ t: 'num', v: parseFloat(where.slice(i, j)) }); i = j; continue; }
      if (/[A-Za-z_]/.test(ch)) { let j = i; while (j < where.length && /[A-Za-z0-9_]/.test(where[j])) j++; toks.push({ t: 'id', v: where.slice(i, j) }); i = j; continue; }
      if (where.startsWith('<>', i) || where.startsWith('!=', i)) { toks.push({ t: 'op', v: '!=' }); i += 2; continue; }
      if ('=()'.includes(ch)) { toks.push({ t: 'op', v: ch }); i++; continue; }
      throw new Error(`caractère inattendu '${ch}'`);
    }
    let p = 0;
    const peek = () => toks[p], next = () => toks[p++];
    const isKw = (t, w) => t && t.t === 'id' && t.v.toUpperCase() === w;
    const truthy = v => typeof v === 'string' ? (parseFloat(v) || 0) !== 0 : !!v;
    const num = v => typeof v === 'boolean' ? +v : (typeof v === 'string' ? (parseFloat(v) || 0) : v);
    const eq = (a, b) => (typeof a === 'string' && typeof b === 'string') ? a.toLowerCase() === b.toLowerCase() : num(a) === num(b);
    function primary() {
      const t = next();
      if (!t) throw new Error("expression incomplète à la fin de la requête");
      if (t.t === 'str' || t.t === 'num') return t.v;
      if (t.t === 'op' && t.v === '(') { const v = orE(); const c = next(); if (!c || c.v !== ')') throw new Error("parenthèse ')' attendue"); return v; }
      if (t.t === 'id') {
        const u = t.v.toUpperCase();
        if (u === 'TRUE') return true; if (u === 'FALSE') return false; if (u === 'NULL') return null;
        if (u === 'NOT') return !truthy(primary());
        const low = t.v.toLowerCase(); if (low in row) return row[low];
        throw new Error(`erreur de syntaxe près de '${t.v}'`);
      }
      throw new Error(`erreur de syntaxe près de '${t.v}'`);
    }
    function cmp() {
      const l = primary(), t = peek();
      if (t && t.t === 'op' && (t.v === '=' || t.v === '!=')) { next(); const r = primary(); return t.v === '=' ? eq(l, r) : !eq(l, r); }
      return l;
    }
    function andE() { let v = cmp(); while (isKw(peek(), 'AND')) { next(); const r = cmp(); v = truthy(v) && truthy(r); } return v; }
    function orE() { let v = andE(); while (isKw(peek(), 'OR')) { next(); const r = andE(); v = truthy(v) || truthy(r); } return v; }
    const res = orE();
    if (p < toks.length) throw new Error(`erreur de syntaxe près de '${toks[p].v}'`);
    return truthy(res);
  }

  window.Sim = { esc, el, sleep, dec, rng, Terminal, MiniBrowser, vfsResolve, vfsGet, shell, sqlMatch };
})();

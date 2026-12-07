(() => {
    let L = {}, S = { ...DEF };
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => [...document.querySelectorAll(s)];
    const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
    const safe = (s) => (/^(https?:\/\/|\/(?![\/\\]))/.test(String(s || '').trim()) ? e(String(s).trim()) : '#');
    const norm = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    // Theme (Dark Terminal default, Day paper optional)
    const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
    const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    let theme = 'dark';
    try { theme = localStorage.getItem('tcfx_theme') || 'dark'; } catch {}

    function applyTheme(t) {
      theme = t === 'day' ? 'day' : 'dark';
      document.body.classList.toggle('dark', theme === 'dark');
      const cs = document.querySelector('meta[name="color-scheme"]');
      if (cs) cs.content = theme === 'dark' ? 'dark' : 'light';
      try { localStorage.setItem('tcfx_theme', theme); } catch {}
      const b = $('#thb');
      if (b) {
        b.innerHTML = (theme === 'dark' ? SUN : MOON) + `<span class="th-lbl">${theme === 'dark' ? 'Day' : 'Dark'}</span>`;
        b.title = theme === 'dark' ? 'Switch to Day mode' : 'Switch to Dark mode';
      }
      const b2 = $('#thb2');
      if (b2) b2.textContent = theme === 'dark' ? 'Day' : 'Dark';
    }

    applyTheme(theme);
    $('#thb').onclick = () => { applyTheme(theme === 'dark' ? 'day' : 'dark'); toast(theme === 'dark' ? 'Dark mode' : 'Day mode'); };
    $('#thb2').onclick = () => { applyTheme(theme === 'dark' ? 'day' : 'dark'); toast(theme === 'dark' ? 'Dark mode' : 'Day mode'); };

    const toast = (m) => {
      const t = $('#toast');
      t.textContent = m;
      t.classList.add('on');
      clearTimeout(toast.t);
      toast.t = setTimeout(() => t.classList.remove('on'), 1900);
    };

    function syncLogos(v) {
      const fallback = '/assets/logo.png';
      const setAll = (url) => {
        ['#lg', '#lg2', '#lg3'].forEach((id) => {
          const el = $(id);
          if (el) {
            el.onerror = () => { el.onerror = null; el.src = fallback; };
            el.src = url;
          }
        });
        if ($('#fav')) $('#fav').href = url;
      };
      setAll(fallback);
      if (typeof Image === 'undefined') return;
      const probe = new Image();
      probe.onload = () => { if (probe.naturalWidth > 0) setAll('/api/logo' + v); };
      probe.src = '/api/logo' + v;
    }

    function applySettings() {
      const r = document.documentElement.style;
      r.setProperty('--day-paper', S.paper || '#f4f1ea');
      r.setProperty('--day-ink', S.ink || '#141414');
      document.title = S.title;
      L = { discord: S.discord, ig: S.ig, x: S.x, mail: S.mail };

      $('#wmt').innerHTML = e(S.wm1) + (S.wm2 ? '<br>' + e(S.wm2) : '');
      const fullName = [S.wm1, S.wm2].filter(Boolean).join(' ') || 'Trader Capital FX';
      if ($('#nav-brand')) $('#nav-brand').textContent = fullName;
      if ($('#foot-brand')) $('#foot-brand').textContent = fullName;

      $('#wm').classList.toggle('nl', S.showLogo === '0');
      syncLogos('?v=' + encodeURIComponent(S.logoV || ''));

      $('#h1a').textContent = S.h1a;
      $('#h1b').textContent = S.h1b;
      $('#h1c').textContent = S.h1c;
      $('#sub').textContent = S.sub;
      $('#ctal').textContent = mode === 'grid' ? S.cta2 : S.cta;

      $$('[data-l]').forEach((a) => {
        const k = a.dataset.l;
        const url = k === 'mail' ? (S.mail ? `mailto:${S.mail}` : '') : S[k];
        if (!url) {
          if (a.classList.contains('hd') || a.closest('.closing-btns')) a.style.display = 'none';
        } else {
          a.style.display = '';
          a.href = url;
          if (k !== 'mail') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        }
      });

      const j = document.querySelector('.rt a.k');
      if (j) j.style.display = S.showJoin === '0' || !S.discord ? 'none' : '';

      const lk = [
        ['Discord', S.discord], ['Instagram', S.ig], ['X', S.x],
        ['YouTube', S.yt], ['TikTok', S.tt], ['Telegram', S.tg]
      ].filter((x) => x[1]).map((x) => `<a href="${safe(x[1])}" target="_blank" rel="noopener">${x[0]}</a>`);
      if (S.mail) lk.push(`<a href="mailto:${e(S.mail)}">${e(S.mail)}</a>`);
      if ($('#foot-links')) $('#foot-links').innerHTML = lk.join('');
      $('#legal').textContent = S.legal || '';
      if ($('#yr')) $('#yr').textContent = new Date().getFullYear();
    }

    // ============================================================
    // 3D BOOK-ORBIT HERO ENGINE
    // ============================================================
    const PAL = [
      ['#ecebe6', '#cfccc4', '#1a1a1a'], ['#f26b1d', '#c9520f', '#141414'],
      ['#efe6d4', '#1f4fd6', '#f26b1d'], ['#1f4a3a', '#163629', '#efe6d4'],
      ['#c9b8ee', '#a995d8', '#f7d23e'], ['#1d4fd6', '#153ba3', '#f4f1ea'],
      ['#f0491f', '#c23612', '#141414'], ['#b9b7b2', '#8f8d88', '#141414'],
      ['#ec3d8c', '#bf2a6c', '#ffe066'], ['#121212', '#000000', '#d7ff3a'],
      ['#f4f0e6', '#d8d2c3', '#d62b20'], ['#f5e72d', '#d6c61b', '#141414']
    ];
    let TILT = [-16, 12, -8, 15, -13, 9, -18, 11, -6, 17, -12, 7];
    const CATS = ['Prop Firms', 'Payouts', 'Trades', 'Server'];
    const KS = { x: [120, 17], y: [120, 17], z: [140, 20], rx: [160, 18], ry: [160, 18], rz: [120, 15], s: [170, 21], o: [90, 19], open: [110, 20] };
    const keys = Object.keys(KS);
    const PERKS = [
      ['Free Analysis', 'Server', 'Shared with the community, free', 'Market breakdowns shared with the whole community, free of charge.'],
      ['Prop Firm Codes', 'Server', 'Discounts on firms we trust', 'Discount codes for the prop firms we trust, kept up to date.'],
      ['Free Giveaways', 'Server', 'Regular drops in the server', 'Free giveaways run in the Discord on a regular basis.'],
      ['P2P Available', 'Server', 'Crypto and INR', 'Trusted P2P for crypto and INR is available inside our Discord server.'],
      ['Join the Discord', 'Server', 'Where it all happens', 'Analysis, giveaways, codes and P2P all live in the server. Come in.'],
      ['Trade. Grow. Conquer.', 'Server', 'Trader Capital FX', 'Empowering traders. Funding futures.'],
      ['Community', 'Server', 'Traders helping traders', 'A trading community: talk markets and setups with other members in the Discord.'],
      ['Funding Futures', 'Server', 'Empowering traders', 'Empowering traders. Funding futures.']
    ];

    // Discord User Auth + Shelf Persistence
    const DISC_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.2 18.2 0 0 0-5.6 0L8.6 3a19.8 19.8 0 0 0-4.9 1.4C.6 9.1-.2 13.7.2 18.2a20 20 0 0 0 6 3l1.3-2.1a13 13 0 0 1-2-.9l.5-.4a14 14 0 0 0 12 0l.5.4a13 13 0 0 1-2 .9l1.3 2.1a20 20 0 0 0 6-3c.5-5.2-.8-9.7-3.5-13.8ZM8.1 15.4c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm7.8 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z"/></svg>';
    let currentUser = null;
    let savedTitles = new Set();
    try {
      const rawSh = localStorage.getItem('tcfx_shelf');
      if (rawSh) JSON.parse(rawSh).forEach((t) => savedTitles.add(String(t)));
    } catch {}

    function persistShelf() {
      const arr = [...shelf].map((i) => B[i]?.title).filter(Boolean);
      savedTitles = new Set(arr);
      try { localStorage.setItem('tcfx_shelf', JSON.stringify(arr)); } catch {}
      if (currentUser) {
        fetch('/api/user/shelf', {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ shelf: arr })
        }).catch(() => {});
      }
    }

    function restoreShelfFromTitles(serverList = []) {
      serverList.forEach((t) => savedTitles.add(String(t)));
      if (!B.length) return;
      B.forEach((b, i) => { if (savedTitles.has(b.title)) shelf.add(i); });
      drawShelf();
    }

    function renderAuthSlot() {
      const slot = $('#auth-slot'), udd = $('#udd');
      if (!slot || !udd) return;
      if (!currentUser) {
        slot.innerHTML = `<a class="pill u-in" href="/api/auth/discord" title="Sign in with Discord">${DISC_SVG}<span>Sign in</span></a>`;
        udd.classList.remove('on');
        udd.innerHTML = '';
        return;
      }
      slot.innerHTML = `<button class="pill u-pill" id="ubtn" type="button" aria-label="Discord account"><img src="${safe(currentUser.avatarUrl)}" alt=""><span>${e(currentUser.name)}</span></button>`;
      udd.innerHTML = `
        <div class="u-head">
          <b>${e(currentUser.name)}</b>
          <small>@${e(currentUser.username)}</small>
          <div><span class="u-badge ${currentUser.inServer ? 'ok' : ''}">${currentUser.inServer ? 'Discord Member ✓' : 'Signed in via Discord'}</span></div>
        </div>
        <button type="button" class="u-out" id="u-logout">Sign out</button>`;
      $('#ubtn').onclick = () => { $('#sdd').classList.remove('on'); udd.classList.toggle('on'); };
      $('#u-logout').onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => {});
        currentUser = null;
        renderAuthSlot();
        toast('Signed out');
      };
    }

    try {
      const uQ = new URLSearchParams(location.search).get('auth');
      if (uQ) {
        if (uQ === 'ok') toast('Signed in with Discord ✓');
        else if (uQ === 'unconfigured') toast('Discord OAuth secrets not configured yet');
        else toast('Discord sign-in failed');
        history.replaceState(null, '', location.pathname);
      }
    } catch {}
    renderAuthSlot();

    const heroWrap = $('#hero-wrap'), st = $('#stage');
    let W, H, BW, BH, mob, ring = [], RL = 0, B = [], act = [], mode = 'orbit', cat = new Set(), qs = '', ph = 0, pv = 0, hov = -1, foc = -1, mx = .5, my = .5, drag = null, ringDrag = null, shelf = new Set(), sel = -1, mem = 0;

    function size() {
      W = heroWrap.clientWidth || innerWidth;
      H = heroWrap.clientHeight || innerHeight;
      mob = W < 760;
      BW = mob ? Math.min(W * .23, 108) : Math.min(Math.max(130, W * .128), 230);
      BH = BW * 1.327;
      const ra = W * (mob ? .51 : .42), rb = H * (mob ? .43 : .43);
      ring = []; RL = 0;
      let px, py;
      for (let i = 0; i <= 720; i++) {
        const a = i / 720 * 6.2832, c = Math.cos(a), s = Math.sin(a);
        const x = W / 2 + ra * Math.sign(c) * Math.abs(c) ** .5;
        const y = H * (mob ? .54 : .53) + rb * Math.sign(s) * Math.abs(s) ** .5;
        if (i) RL += Math.hypot(x - px, y - py);
        ring.push([x, y, RL]);
        px = x; py = y;
      }
    }

    function at(u) {
      const d = ((u % 1) + 1) % 1 * RL;
      let lo = 0, hi = 720;
      while (hi - lo > 1) { const m = lo + hi >> 1; ring[m][2] < d ? lo = m : hi = m; }
      const a = ring[lo], b = ring[hi], f = (d - a[2]) / ((b[2] - a[2]) || 1);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }

    const palOf = (b, i) => {
      const c = b.color;
      if (/^#[0-9a-f]{6}$/i.test(c || '')) {
        const n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, bl = n & 255;
        const sh = (x) => Math.round(x * .8).toString(16).padStart(2, '0');
        return [c, '#' + sh(r) + sh(g) + sh(bl), (.299 * r + .587 * g + .114 * bl) < 150 ? '#f4f1ea' : '#141414'];
      }
      return PAL[i % 12];
    };
    const pal = (i) => palOf(B[i] || {}, i);

    function bookHTML(b, i) {
      const p = palOf(b, i);
      return `<div class="b3d"><div class="f front"><div class="cv" style="background:${p[0]};color:${p[2]}"><i class="m m${i % 4}" style="background:${p[2]}"></i><small>${e(b.cat)}</small><div class="tt"><h3>${e(b.title)}</h3><em>${e(b.author)}</em></div></div><div class="inside" style="background:${p[2]}"></div></div>
      <div class="f page1"><b>${e(b.cat)}</b><h4>${e(b.title)}</h4><p>${e(b.note)}</p><u>${e(b.author)}${b.year ? ' · ' + e(b.year) : ''}</u></div><div class="f back" style="background:${p[1]}"></div>
      <div class="f spine" style="background:linear-gradient(90deg,${p[1]},${p[0]} 60%,${p[1]})"></div><div class="f fore"></div><div class="f tp"></div><div class="f bt"></div></div>`;
    }

    function refilter() {
      act = B.map((_, i) => i).filter((i) => {
        const b = B[i];
        return (!qs || norm(b.title + ' ' + b.author + ' ' + b.cat).includes(qs)) && (!cat.size || cat.has(b.cat));
      });
    }

    function build(list) {
      B = list.map((b, i) => {
        const bk = document.createElement('div'), sh = document.createElement('div');
        bk.className = 'bk';
        bk.innerHTML = bookHTML(b, i);
        sh.className = 'sh';
        st.append(sh, bk);
        bk.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation();
          drag = { i, sx: ev.clientX, sy: ev.clientY, m: 0, lx: ev.clientX, ly: ev.clientY, lt: performance.now(), vx: 0, vy: 0 };
        });
        bk.addEventListener('pointerenter', () => { hov = i; });
        bk.addEventListener('pointerleave', () => { if (hov === i) hov = -1; $('#tip').style.opacity = 0; });
        const p = { x: W / 2, y: H * .53, z: 0, rx: 0, ry: 0, rz: 0, s: .15, o: 0, open: 0 }, v = {};
        keys.forEach((k) => { v[k] = 0; });
        return { ...b, el: bk, sh, p, v, rel: performance.now() / 1e3 + .25 + i * .07, seed: Math.sin(i * 91.7) * .5 + .5, openT: 0 };
      });
      $('#chips').innerHTML = CATS.map((c) => `<button class="chip" type="button" data-c="${c}">${c}<b>${B.filter((b) => b.cat === c).length}</b></button>`).join('');
      refilter();
      $('#cnt').innerHTML = S.showCounter === '0' ? '' : `<b>${B.length}</b> books &middot; <b id="mn">${mem ? mem.toLocaleString() : 'live'}</b> members`;
    }

    function target(i, t) {
      const s = B[i], j = act.indexOf(i), dp = .6 + s.seed * .8, base = TILT[i % 12];
      if (t < s.rel) return { x: W / 2, y: H * .53, z: 0, rx: 0, ry: 0, rz: 0, s: .15, o: 0, open: 0 };
      if (foc >= 0) {
        if (i === foc) {
          const sc = Math.min(1.6, .56 * H / BH);
          return mob
            ? { x: W / 2, y: H * .34, z: 120, rx: 0, ry: -12, rz: 0, s: Math.min(sc, 1.1), o: 1, open: s.openT }
            : { x: Math.max(BW * sc * 1.5 + 30, .53 * W - BW * sc / 2 - 24), y: H * .5, z: 120, rx: (my - .5) * -6, ry: -12 + (mx - .5) * 8, rz: 0, s: sc, o: 1, open: s.openT };
        }
        const q = at((j < 0 ? i : j) / Math.max(1, act.length) + ph), a = Math.atan2(q[1] - H / 2, q[0] - W / 2);
        return { x: W / 2 + Math.cos(a) * W * .62, y: H / 2 + Math.sin(a) * H * .62, z: -120, rx: 0, ry: 0, rz: base, s: .7, o: 0, open: 0 };
      }
      if (j < 0) return { x: s.p.x, y: H + 1.2 * BH, z: -60, rx: 0, ry: 0, rz: base + 50, s: .7, o: 0, open: 0 };
      if (mode === 'grid') {
        const cols = mob ? 3 : 6, n = act.length, rows = Math.ceil(n / cols), r = Math.floor(j / cols), c = j % cols, inRow = Math.min(cols, n - r * cols);
        const sc = mob ? Math.min(.72, (.48 * H) / (rows * BH * 1.14)) : Math.min(.78, .24 * H / BH);
        const gw = BW * sc * (mob ? 1.18 : 1.28), gh = BH * sc * (mob ? 1.12 : 1.1);
        return { x: W / 2 + (c - (inRow - 1) / 2) * gw + (mx - .5) * -20 * dp, y: H * (mob ? .62 : .66) + (r - (rows - 1) / 2) * gh + (my - .5) * -14 * dp, z: 0, rx: (my - .5) * -12, ry: (mx - .5) * 16, rz: 0, s: sc, o: 1, open: hov === i ? .06 : 0 };
      }
      const q = at(j / act.length + ph);
      let x = q[0] + (mx - .5) * -38 * dp, y = q[1] + (my - .5) * -26 * dp + Math.sin(t * .7 + i * 1.7) * 5, sc = 1, z = 0, rz = base + Math.sin(t * .5 + i) * 3, rx = (my - .5) * -16, ry = (mx - .5) * 22, op = 0;
      const dx = Math.abs(q[0] - W / 2);
      if (dx < .2 * W && q[1] < H * .5) { const f = Math.min(1, (1 - dx / (.2 * W)) * 1.6); y -= f * (.17 * H + .35 * BH); sc -= .25 * f; }
      if (mob) {
        // Keep central copy zone clear on narrow phones
        const cx = W * .5, cy = H * .53, rxZ = W * .44, ryZ = H * .25;
        const ex = (x - cx) / rxZ, ey = (y - cy) / ryZ, ed = Math.hypot(ex, ey);
        if (ed < 1 && ed > .01) {
          const push = (1 - ed);
          x += (ex / ed) * push * rxZ * .45;
          y += (ey / ed) * push * ryZ * .45;
          sc *= 1 - push * .18;
        }
      }
      if (hov === i && !drag) { z = 70; sc *= 1.07; rz *= .45; op = .06; }
      else {
        const px = mx * W, py = my * H, d = Math.hypot(x - px, y - py);
        if (d < 1.25 * BW && d > 1) { const f = (1 - d / (1.25 * BW)) * .35 * BW; x += (x - px) / d * f; y += (y - py) / d * f; }
      }
      return { x, y, z, rx, ry, rz, s: sc, o: 1, open: op };
    }

    let last = performance.now() / 1e3;
    function frame() {
      const now = performance.now() / 1e3, dt = Math.min(.033, now - last);
      last = now;
      if (foc < 0) { ph += dt * .035 / 6.2832 + pv; pv *= .93; }
      B.forEach((s, i) => {
        let tg = target(i, now);
        if (drag && drag.i === i && drag.px != null) tg = { x: drag.px, y: drag.py, z: 110, rx: -drag.vy * .003, ry: drag.vx * .003, rz: TILT[i % 12] * .4 + drag.vx * .0022, s: 1.1, o: 1, open: 0 };
        const n = 4, h = dt / n;
        for (let a = 0; a < n; a++) keys.forEach((k) => { const [K, D] = KS[k]; s.v[k] += (K * (tg[k] - s.p[k]) - D * s.v[k]) * h; s.p[k] += s.v[k] * h; });
        const p = s.p;
        s.el.style.transform = `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateZ(${p.rz}deg) rotateX(${p.rx}deg) rotateY(${p.ry}deg) scale(${Math.max(.01, p.s)})`;
        s.el.style.setProperty('--open', Math.max(0, p.open));
        s.el.style.opacity = Math.max(0, Math.min(1, p.o));
        s.el.style.zIndex = Math.round(p.z + 500);
        s.el.style.pointerEvents = p.o > .4 ? 'auto' : 'none';
        s.sh.style.transform = `translate(${p.x + p.z * .12}px,${p.y + BH * .55 * p.s + p.z * .35}px) scale(${Math.max(.01, p.s) * (1 + p.z * .002)})`;
        s.sh.style.opacity = Math.max(0, Math.min(1, p.o)) * Math.max(0, 1 - p.z / 260) * .9;
        s.sh.style.zIndex = Math.round(p.z + 499);
      });
      st.style.setProperty('--gx', (mx - .5) * 80 + '%');
      requestAnimationFrame(frame);
    }

    function metaHTML(b) { return b.meta.map((m) => `<div><small>${e(m[0])}</small><b>${e(m[1])}</b></div>`).join(''); }

    function openBook(i) {
      if (window.scrollY > 10) window.scrollTo({ top: 0, behavior: 'smooth' });
      foc = i;
      const b = B[i];
      document.body.classList.add('fc');
      $('#sdd').classList.remove('on');
      b.openT = 0;
      clearTimeout(openBook.t);
      openBook.t = setTimeout(() => { if (foc === i) b.openT = .92; }, 650);
      const on = shelf.has(i);
      const act1 = b.kind === 'firm'
        ? `<button class="cta" id="a1" type="button">Copy code</button>`
        : b.kind === 'perk'
          ? `<a class="cta" href="${safe(L.discord)}" target="_blank" rel="noopener">Join Discord</a>`
          : (b.image ? `<button class="cta" id="a1-img" type="button">View proof</button>` : '');
      $('#panel').innerHTML = `<div class="ct">${e(b.cat)}${b.year ? ' · ' + e(b.year) : ''}</div><h2>${e(b.title)}</h2><div class="by">${e(b.author)}</div><div class="meta">${metaHTML(b)}</div><p class="note">${e(b.note)}</p><div class="btns">${act1}<button class="pill ${on ? 'ok' : ''}" id="a2" type="button">${on ? 'On your shelf ✓' : 'Add to shelf'}</button><button class="pill" id="a3" type="button">Peek inside</button>${b.kind === 'firm' && b.url ? `<a class="pill" href="${safe(b.url)}" target="_blank" rel="noopener">Visit firm</a>` : ''}</div>`;
      const a1 = $('#a1');
      if (a1) a1.onclick = async () => { try { await navigator.clipboard.writeText(b.code); a1.textContent = 'Copied ✓'; toast(`Copied code ${b.code}`); } catch { a1.textContent = b.code; } };
      const a1Img = $('#a1-img');
      if (a1Img) a1Img.onclick = () => openLightbox(b.image, b.title);
      $('#a3').onclick = () => { b.openT = b.openT > .5 ? .08 : .92; };
      $('#a2').onclick = (ev) => {
        if (shelf.has(i)) return;
        shelf.add(i);
        ev.target.textContent = 'On your shelf ✓';
        ev.target.classList.add('ok');
        fly(i);
        drawShelf();
        persistShelf();
      };
    }

    function fly(i) {
      const b = B[i], r = b.el.querySelector('.cv').getBoundingClientRect(), t = $('#shb').getBoundingClientRect(), p = pal(i), d = document.createElement('div');
      d.style.cssText = `position:fixed;z-index:85;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:${p[0]};border-radius:3px;box-shadow:0 10px 30px rgba(0,0,0,.25)`;
      document.body.append(d);
      const dx = t.left + t.width / 2 - (r.left + r.width / 2), dy = t.top + t.height / 2 - (r.top + r.height / 2);
      d.animate([
        { transform: 'none' },
        { transform: `translate(${dx * .5}px,${dy * .5 - 120}px) rotate(14deg) scale(.5)`, offset: .5 },
        { transform: `translate(${dx}px,${dy}px) rotate(28deg) scale(.08)`, opacity: .8 }
      ], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => {
        d.remove();
        const n = $('#shn');
        n.classList.add('bump');
        setTimeout(() => n.classList.remove('bump'), 300);
      };
    }

    function drawShelf() {
      $('#shn').textContent = shelf.size;
      $('#sdd').innerHTML = shelf.size
        ? [...shelf].map((i) => `<button class="it" type="button" data-i="${i}"><i style="background:${pal(i)[0]}"></i><span>${e(B[i].title)}<small style="display:block;color:var(--mute)">${e(B[i].author)}</small></span></button>`).join('')
        : '<p>Your shelf is empty. Open a book and add it.</p>';
    }

    function closeBook() { foc = -1; document.body.classList.remove('fc'); B.forEach((b) => { b.openT = 0; }); }
    function stepBook(d) { if (foc < 0 || !act.length) return; const k = act.indexOf(foc); B[foc].openT = 0; openBook(act[(k + d + act.length) % act.length]); }

    function res() {
      const q = norm($('#q').value.trim()), r = $('#res');
      if (!q) { r.classList.remove('on'); return; }
      const m = B.map((_, i) => i).filter((i) => norm(B[i].title + ' ' + B[i].author + ' ' + B[i].cat).includes(q)).slice(0, 6);
      sel = m.length ? 0 : -1;
      const hl = (t) => { const n = norm(t), k = n.indexOf(q); return k < 0 ? e(t) : e(t.slice(0, k)) + '<mark>' + e(t.slice(k, k + q.length)) + '</mark>' + e(t.slice(k + q.length)); };
      r.innerHTML = m.length
        ? m.map((i, k) => `<button type="button" data-i="${i}" class="${k ? '' : 'sel'}"><i style="background:${pal(i)[0]}"></i><span>${hl(B[i].title)}<small>${e(B[i].cat)} &middot; ${e(B[i].author)}</small></span></button>`).join('')
        : '<p>No books match…</p>';
      r.classList.add('on');
    }

    $('#q').addEventListener('input', () => { qs = norm($('#q').value.trim()); refilter(); res(); });
    $('#q').addEventListener('keydown', (ev) => {
      const bs = [...$('#res').querySelectorAll('button')];
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (!bs.length) return;
        sel = (sel + (ev.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length;
        bs.forEach((b, k) => b.classList.toggle('sel', k === sel));
      } else if (ev.key === 'Enter' && bs[sel]) {
        openBook(+bs[sel].dataset.i);
        $('#res').classList.remove('on');
        $('#q').blur();
      } else if (ev.key === 'Escape') {
        $('#res').classList.remove('on');
        $('#q').blur();
      }
    });

    document.addEventListener('click', (ev) => {
      const r = ev.target.closest('#res button');
      if (r) { openBook(+r.dataset.i); $('#res').classList.remove('on'); }
      const it = ev.target.closest('#sdd .it');
      if (it) openBook(+it.dataset.i);
      if (!ev.target.closest('.sw')) $('#res').classList.remove('on');
      if (!ev.target.closest('.rt')) { $('#sdd').classList.remove('on'); if ($('#udd')) $('#udd').classList.remove('on'); }
      if (foc >= 0 && !ev.target.closest('#panel,.bk,.rb,.top,.seg,dialog')) closeBook();
    });

    $('#shb').onclick = () => { if ($('#udd')) $('#udd').classList.remove('on'); $('#sdd').classList.toggle('on'); };
    $('#xx').onclick = closeBook;
    $('#pv').onclick = () => stepBook(-1);
    $('#nx').onclick = () => stepBook(1);
    $('#chips').onclick = (ev) => {
      const b = ev.target.closest('.chip');
      if (!b) return;
      const c = b.dataset.c;
      cat.has(c) ? cat.delete(c) : cat.add(c);
      b.classList.toggle('on');
      refilter();
    };

    function setMode(m) {
      mode = m;
      document.body.classList.toggle('gr', m === 'grid');
      $('#ctal').textContent = m === 'grid' ? S.cta2 : S.cta;
      document.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
      B.forEach((b) => { b.v.rz += (Math.random() - .5) * 200; b.v.z += -300; });
    }
    $('#cta').onclick = () => setMode(mode === 'grid' ? 'orbit' : 'grid');
    document.querySelector('.seg').onclick = (ev) => { const b = ev.target.closest('button'); if (b) setMode(b.dataset.m); };

    st.addEventListener('pointerdown', (ev) => {
      if (foc < 0 && mode === 'orbit' && !ev.target.closest('.bk')) ringDrag = { lx: ev.clientX };
    });

    addEventListener('pointermove', (ev) => {
      const rect = heroWrap.getBoundingClientRect();
      mx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, W)));
      my = Math.max(0, Math.min(1, (ev.clientY - rect.top) / Math.max(1, H)));
      const tp = $('#tip');
      if (hov >= 0 && !drag && foc < 0) {
        const b = B[hov];
        tp.innerHTML = e(b.title) + '<small>' + e(b.author) + '</small>';
        tp.style.left = ev.clientX + 16 + 'px';
        tp.style.top = ev.clientY + 16 + 'px';
        tp.style.opacity = 1;
      } else tp.style.opacity = 0;

      if (drag) {
        const d = drag, n = performance.now(), dtm = Math.max(8, n - d.lt);
        d.m = Math.max(d.m, Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy));
        d.vx = d.vx * .6 + (ev.clientX - d.lx) / dtm * 400;
        d.vy = d.vy * .6 + (ev.clientY - d.ly) / dtm * 400;
        d.lx = ev.clientX; d.ly = ev.clientY; d.lt = n;
        if (d.m >= 6) { d.px = ev.clientX - rect.left; d.py = ev.clientY - rect.top; }
      } else if (ringDrag) {
        pv += (ev.clientX - ringDrag.lx) * .00045;
        ringDrag.lx = ev.clientX;
      }
    });

    addEventListener('pointerup', () => {
      ringDrag = null;
      if (!drag) return;
      const d = drag, s = B[d.i];
      drag = null;
      if (d.m < 6) openBook(d.i);
      else { s.v.x += d.vx * .15; s.v.y += d.vy * .15; toast(['Nice throw.', 'It always comes back.', 'Gravity: optional.'][Math.random() * 3 | 0]); }
    });

    heroWrap.addEventListener('wheel', (ev) => {
      if (foc >= 0 || mode !== 'orbit') return;
      if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) pv += ev.deltaX * .00009;
      else if (ev.shiftKey) { ev.preventDefault(); pv += ev.deltaY * .00009; }
    }, { passive: false });

    addEventListener('keydown', (ev) => {
      if (ev.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) { ev.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); $('#q').focus(); }
      else if (ev.key === 'Escape') closeBook();
      else if (foc >= 0 && ev.key === 'ArrowRight') stepBook(1);
      else if (foc >= 0 && ev.key === 'ArrowLeft') stepBook(-1);
    });
    addEventListener('resize', size);

    let mi = 0, rot = 0;
    const mb = $('#mb');
    function paintMb() { const p = pal(mi); mb.style.background = p[0]; mb.firstElementChild.style.background = p[2]; }
    setInterval(() => { rot += 360; mb.style.transform = `rotateY(${-9 + rot}deg)`; setTimeout(() => { mi++; paintMb(); }, 450); }, 2600);
    mb.onclick = () => {
      TILT = TILT.map(() => Math.random() * 36 - 18 | 0);
      B.forEach((b) => { b.v.rz += (Math.random() - .5) * 260; b.v.z += -340; b.v.x += (Math.random() - .5) * 600; });
      ph += Math.random();
      toast('Shelf shuffled');
    };

    // ============================================================
    // SECOND HALF: FLOATING NAV, 3D FOLIO SHEET, 3D PASSES, DIALOG
    // ============================================================
    const floatNav = $('#float-nav');
    function checkFloatNav() {
      if (!floatNav) return;
      floatNav.classList.toggle('vis', window.scrollY > Math.max(360, (heroWrap.clientHeight || 700) * .72));
    }
    addEventListener('scroll', checkFloatNav, { passive: true });
    checkFloatNav();

    const menuToggle = $('#menu-toggle'), mobileMenu = $('#mobile-menu');
    if (menuToggle && mobileMenu) {
      menuToggle.addEventListener('click', () => {
        const open = mobileMenu.classList.toggle('open');
        menuToggle.setAttribute('aria-expanded', String(open));
      });
      mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      }));
    }

    // Real-time FX Session Clock (UTC)
    const SESSIONS = [
      { name: 'SYD', open: 22, close: 7 },
      { name: 'TYO', open: 0, close: 9 },
      { name: 'LDN', open: 8, close: 17 },
      { name: 'NYC', open: 13, close: 22 }
    ];
    function isSessionOpen(s, day, hour) {
      if (day === 6 || (day === 5 && hour >= 22) || (day === 0 && hour < 22)) return false;
      return s.open < s.close ? (hour >= s.open && hour < s.close) : (hour >= s.open || hour < s.close);
    }
    function updateClock() {
      const now = new Date(), h = now.getUTCHours(), d = now.getUTCDay();
      const pad = (n) => String(n).padStart(2, '0');
      if ($('#utc-clock')) $('#utc-clock').textContent = `${pad(h)}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`;
      const bar = $('#sessions-bar');
      if (bar) {
        bar.innerHTML = SESSIONS.map((s) => {
          const open = isSessionOpen(s, d, h);
          return `<span class="sess ${open ? 'open' : ''}"><span class="sess-dot"></span><span class="sess-name">${s.name}</span><span class="sess-state">${open ? 'OPEN' : 'CLOSED'}</span></span>`;
        }).join('');
      }
    }
    updateClock();
    setInterval(updateClock, 1000);

    // Chapter Folio Sheet (replaces generic dashboard boxes)
    const CHAPTERS = [
      {
        k: 'Chapter 01 · Breakdowns',
        h: 'Pre-Session Analysis',
        p: 'Daily directional bias, liquidity draws, and invalidation zones shared ahead of London and New York open across FX majors, Gold, and US Indices.',
        rows: [['Pairs', 'XAUUSD · EURUSD · NAS100'], ['Cadence', 'Daily Pre-Open'], ['Access', 'Free in Discord']],
        cta: 'Read in Discord',
        href: () => safe(S.discord)
      },
      {
        k: 'Chapter 02 · Prop Intelligence',
        h: 'Verified Partner Codes',
        p: 'One live vault of vetted prop firm discounts maintained by the desk—so you never test expired coupons at evaluation checkout.',
        rows: [['Coverage', 'Active Partner Firms'], ['Savings', 'Tier Estimator Below'], ['Updates', 'Maintained Live']],
        cta: 'Jump to Codes ↓',
        anchor: '#codes'
      },
      {
        k: 'Chapter 03 · Community Drops',
        h: 'Regular Giveaways',
        p: 'Funded evaluation accounts and member rewards dropped directly inside Discord announcements with transparent winner logs.',
        rows: [['Prizes', 'Funded Challenges'], ['Entry', 'Open to Members'], ['Channel', 'Discord Drops']],
        cta: 'Enter Discord',
        href: () => safe(S.discord)
      },
      {
        k: 'Chapter 04 · Liquidity Desk',
        h: 'Crypto ↔ INR P2P',
        p: 'Clean USDT and INR settlements inside our Discord server with structured ticket tracking, locked rates, and logged escrow receipts.',
        rows: [['Step 01', 'Open P2P ticket'], ['Step 02', 'Confirm rate & rails'], ['Step 03', 'Verified settlement']],
        cta: 'Open P2P Ticket',
        href: () => safe(S.discord)
      }
    ];
    let chIdx = 0;
    const sheetEl = $('#folio-sheet');

    function renderChapter(idx) {
      chIdx = idx;
      const c = CHAPTERS[idx];
      $$('#ed-index .ed-row').forEach((r, k) => r.classList.toggle('on', k === idx));
      if (!sheetEl) return;
      sheetEl.classList.add('flip');
      setTimeout(() => {
        const actionHTML = c.anchor
          ? `<a class="cta" href="${c.anchor}">${e(c.cta)}</a>`
          : `<a class="cta" href="${c.href()}" target="_blank" rel="noopener">${e(c.cta)}</a>`;
        sheetEl.innerHTML = `
          <div>
            <div class="sh-k">${e(c.k)}</div>
            <h3 class="sh-h">${e(c.h)}</h3>
            <p class="sh-p">${e(c.p)}</p>
          </div>
          <div class="sh-list">
            ${c.rows.map((r) => `<div class="sh-li"><span>${e(r[0])}</span><b>${e(r[1])}</b></div>`).join('')}
          </div>
          <div class="sh-foot">
            <span class="mono" style="font-size:11px;color:var(--mute);">TCFX // FOLIO 0${idx + 1}</span>
            ${actionHTML}
          </div>`;
        sheetEl.classList.remove('flip');
      }, 140);
    }
    if (sheetEl) {
      renderChapter(0);
      $$('#ed-index .ed-row').forEach((btn) => {
        const pick = () => { const n = Number(btn.dataset.ch); if (n !== chIdx) renderChapter(n); };
        btn.addEventListener('click', pick);
        btn.addEventListener('pointerenter', pick);
      });
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        sheetEl.addEventListener('pointermove', (ev) => {
          const r = sheetEl.getBoundingClientRect();
          const px = (ev.clientX - r.left) / Math.max(1, r.width) - .5;
          const py = (ev.clientY - r.top) / Math.max(1, r.height) - .5;
          sheetEl.style.setProperty('--rx', `${(-py * 10).toFixed(2)}deg`);
          sheetEl.style.setProperty('--ry', `${(px * 14).toFixed(2)}deg`);
          sheetEl.style.setProperty('--gx', `${(px * 70).toFixed(1)}%`);
        });
        sheetEl.addEventListener('pointerleave', () => {
          sheetEl.style.setProperty('--rx', '1.5deg');
          sheetEl.style.setProperty('--ry', '-4deg');
          sheetEl.style.setProperty('--gx', '-25%');
        });
      }
    }

    // Bind 3D tilt + specular sheen to tactile pass books
    function bindPassTilt() {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      $$('.pass-book').forEach((el) => {
        if (el.dataset.tb) return;
        el.dataset.tb = '1';
        el.addEventListener('pointermove', (ev) => {
          const r = el.getBoundingClientRect();
          const px = (ev.clientX - r.left) / Math.max(1, r.width) - .5;
          const py = (ev.clientY - r.top) / Math.max(1, r.height) - .5;
          el.style.setProperty('--rx', `${(-py * 12).toFixed(2)}deg`);
          el.style.setProperty('--ry', `${(px * 16).toFixed(2)}deg`);
          el.style.setProperty('--rz', '0deg');
          el.style.setProperty('--tz', '18px');
          el.style.setProperty('--gx', `${(px * 80).toFixed(1)}%`);
        });
        el.addEventListener('pointerleave', () => {
          el.style.setProperty('--rx', '0deg');
          el.style.setProperty('--ry', '-4deg');
          el.style.setProperty('--rz', el.dataset.tilt || '-1.5deg');
          el.style.setProperty('--tz', '0px');
          el.style.setProperty('--gx', '-30%');
        });
      });
    }

    // Prop Firms Passes
    let firmsData = [];
    let selectedTier = { size: 50000, fee: 299 };
    let firmQuery = '';

    function parseDiscountPct(text) {
      const m = String(text || '').match(/(\d+(?:\.\d+)?)\s*%/);
      return m ? parseFloat(m[1]) : null;
    }

    function renderFirms() {
      const box = $('#firms');
      if (!box) return;
      const q = norm(firmQuery.trim());
      const list = firmsData.filter((f) => !q || norm(f.name + ' ' + f.code + ' ' + f.discount).includes(q));
      if (!firmsData.length) {
        box.style.display = 'block';
        box.innerHTML = `<div class="ed-empty"><span>Partner discount codes are managed from the desk vault and Discord.</span><a class="pill k" href="${safe(S.discord)}" target="_blank" rel="noopener">Open Discord Codes</a></div>`;
        return;
      }
      if (!list.length) {
        box.style.display = 'block';
        box.innerHTML = `<div class="ed-empty"><span>No matching firms for &ldquo;${e(firmQuery)}&rdquo;.</span></div>`;
        return;
      }
      box.style.display = '';
      box.innerHTML = list.map((f, idx) => {
        const pct = parseDiscountPct(f.discount);
        const saved = pct ? Math.round((selectedTier.fee * pct) / 100) : null;
        const tierLabel = `$${selectedTier.size / 1000}K`;
        const bIdx = B.findIndex((b) => b.kind === 'firm' && b.title === f.name);
        const p = palOf(f, idx);
        const tilt = ((idx % 2 ? 1 : -1) * (1.2 + (idx % 3) * .7)).toFixed(1) + 'deg';
        return `
          <div class="pass-wrap">
            <button type="button" class="pass-book" data-copy="${e(f.code)}" data-tilt="${tilt}" style="background:${p[0]};color:${p[2]};--rz:${tilt}" aria-label="Copy discount code ${e(f.code)} for ${e(f.name)}">
              <div class="pass-top">
                <span>${e(f.discount || 'Partner')}</span>
                <span>${tierLabel}</span>
              </div>
              <div class="pass-mid">
                <h3>${e(f.name)}</h3>
                <p>${saved !== null ? `Est. ~$${saved} off` : 'Verified evaluation code'}</p>
              </div>
              <div class="pass-code">
                <span>${e(f.code)}</span>
                <span class="code-hint">Copy</span>
              </div>
            </button>
            <div class="pass-meta">
              ${bIdx >= 0 ? `<button type="button" data-open-book="${bIdx}">Open 3D book &uarr;</button>` : `<span>Tap cover to copy</span>`}
              ${f.url ? `<a href="${safe(f.url)}" target="_blank" rel="noopener">Visit firm &rarr;</a>` : ''}
            </div>
          </div>`;
      }).join('');
      bindPassTilt();
    }

    const sizePicker = $('#size-picker');
    if (sizePicker) {
      const tabs = [...sizePicker.querySelectorAll('.t-tab')];
      tabs.forEach((btn) => btn.addEventListener('click', () => {
        tabs.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
        selectedTier = { size: Number(btn.dataset.size), fee: Number(btn.dataset.fee) };
        renderFirms();
      }));
    }
    if ($('#firm-search')) $('#firm-search').addEventListener('input', (ev) => { firmQuery = ev.target.value; renderFirms(); });

    document.addEventListener('click', async (ev) => {
      const jb = ev.target.closest('[data-open-book]');
      if (jb) { openBook(Number(jb.dataset.openBook)); return; }
      const btn = ev.target.closest('[data-copy]');
      if (!btn) return;
      const code = btn.dataset.copy, hint = btn.querySelector('.code-hint');
      try {
        await navigator.clipboard.writeText(code);
        if (hint) { hint.textContent = 'Copied ✓'; setTimeout(() => { hint.textContent = 'Copy'; }, 1400); }
        toast(`Copied code ${code}`);
      } catch { toast(`Code: ${code}`); }
    });

    // Payouts & Trades Editorial Ledger
    let postsData = [];
    const postTabs = $('#post-tabs');
    function renderPosts(kind) {
      if (postTabs) {
        postTabs.querySelectorAll('.t-tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.k === kind)));
      }
      const box = $('#posts');
      if (!box) return;
      const filtered = kind === 'all' ? postsData.filter((p) => p.type !== 'perk') : postsData.filter((p) => p.type === kind);
      if (!filtered.length) {
        const label = kind === 'all' ? 'entries' : `${kind}s`;
        box.innerHTML = `<div class="ed-empty"><span>No ${label} posted on the web ledger yet—live payouts and trade breakdowns are shared daily in Discord.</span><a class="pill k" href="${safe(S.discord)}" target="_blank" rel="noopener">View in Discord</a></div>`;
        return;
      }
      box.innerHTML = `<div class="ledger-list">${filtered.map((p) => {
        const imgUrl = p.image ? safe(p.image) : '';
        const bIdx = B.findIndex((b) => (b.kind === 'trade' || b.kind === 'payout') && b.title === p.title);
        return `
          <div class="ledger-row">
            <div class="l-date">${e(p.date || p.type || '')}</div>
            <div>
              <div class="l-title">${e(p.title)}</div>
              ${p.detail ? `<span class="l-detail">${e(p.detail)}</span>` : ''}
            </div>
            <div class="l-amt">${e(p.amount || '')}</div>
            <div class="l-acts">
              ${imgUrl && imgUrl !== '#' ? `<button type="button" class="l-thumb" data-lb-src="${imgUrl}" data-lb-title="${e(p.title)}"><img src="${imgUrl}" alt="${e(p.title)}" loading="lazy"></button>` : ''}
              ${bIdx >= 0 ? `<button type="button" class="pill" style="height:32px;padding:0 12px;font-size:12px;" data-open-book="${bIdx}">Book &uarr;</button>` : ''}
            </div>
          </div>`;
      }).join('')}</div>`;
    }
    if (postTabs) postTabs.querySelectorAll('.t-tab').forEach((b) => b.addEventListener('click', () => renderPosts(b.dataset.k)));

    // Native <dialog closedby="any"> Lightbox + Safari fallback
    const lb = $('#lightbox'), lbImg = $('#lb-img'), lbTitle = $('#lb-title');
    function openLightbox(src, title) {
      if (!lb || !lbImg || !src) return;
      lbImg.src = src; lbImg.alt = title || 'Proof image';
      if (lbTitle) lbTitle.textContent = title || 'Proof Viewer';
      if (typeof lb.showModal === 'function') lb.showModal();
    }
    function closeLightbox() {
      if (!lb) return;
      if (lb.open && typeof lb.close === 'function') lb.close();
      if (lbImg) lbImg.src = '';
    }
    if (lb && !('closedBy' in HTMLDialogElement.prototype)) {
      lb.addEventListener('click', (ev) => {
        if (ev.target !== lb) return;
        const r = lb.getBoundingClientRect();
        if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) closeLightbox();
      });
    }
    document.addEventListener('click', (ev) => {
      const tr = ev.target.closest('[data-lb-src]');
      if (tr) openLightbox(tr.dataset.lbSrc, tr.dataset.lbTitle);
    });
    if ($('#lb-close')) $('#lb-close').addEventListener('click', closeLightbox);

    // Editorial heading line-mask reveal (with IntersectionObserver)
    const heads = $$('.ed-h');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting || en.boundingClientRect.top < innerHeight) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: .05, rootMargin: '0px 0px 40px 0px' });
      heads.forEach((el) => io.observe(el));
    } else heads.forEach((el) => el.classList.add('in'));

    // ============================================================
    // DATA HYDRATION FROM WORKER / PAGES API
    // ============================================================
    fetch('/api/stats')
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => {
        if (d.members) {
          mem = d.members;
          if ($('#mn')) $('#mn').textContent = mem.toLocaleString();
        }
        if (d.online && $('#online-pill')) {
          $('#online-pill').textContent = `${d.online.toLocaleString()} Online in Discord`;
        }
      })
      .catch(() => {});

    Promise.all([
      fetch('/api/firms').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch('/api/posts').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch('/api/settings').then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      fetch('/api/user').then((r) => (r.ok ? r.json() : { user: null, shelf: [] })).catch(() => ({ user: null, shelf: [] }))
    ]).then(([f, p, cfg, uRes]) => {
      S = { ...DEF, ...(cfg && typeof cfg === 'object' ? cfg : {}) };
      applySettings();
      if (uRes && uRes.user) {
        currentUser = uRes.user;
        renderAuthSlot();
      }

      firmsData = Array.isArray(f) ? f : [];
      postsData = Array.isArray(p) ? p : [];

      const mk = (q) => ({ kind: 'perk', cat: 'Server', title: q[0], author: q[2] || '', year: '', note: q[3] || '', color: q[4], meta: [['In the server', 'Yes'], ['Cost', 'Free'], ['Where', 'Discord']] });
      const pk = postsData.filter((x) => x.type === 'perk').map((x) => [x.title, 'Server', x.amount, x.detail, x.color]);
      const list = [
        ...firmsData.map((x) => ({ kind: 'firm', cat: 'Prop Firms', title: x.name, author: x.discount || 'Discount code', year: '', code: x.code, url: x.url, color: x.color, note: `Use code ${x.code}${x.discount ? ' for ' + x.discount : ''} at ${x.name}. Affiliate code: we may earn a commission at no cost to you.`, meta: [['Discount', x.discount || '-'], ['Code', x.code], ['Type', 'Affiliate']] })),
        ...postsData.filter((x) => x.type !== 'perk').map((x) => ({ kind: x.type === 'trade' ? 'trade' : 'payout', cat: x.type === 'trade' ? 'Trades' : 'Payouts', title: x.title, author: x.amount || '', year: (x.date || '').slice(0, 4), image: x.image, color: x.color, note: x.detail || '', meta: [[x.type === 'trade' ? 'Result' : 'Amount', x.amount || '-'], ['Date', x.date || '-'], ['Type', x.type === 'trade' ? 'Trade' : 'Payout']] })),
        ...pk.map(mk)
      ].slice(0, 14);

      const have = new Set(list.map((b) => b.title)), defs = PERKS.filter((q) => !have.has(q[0])), src = defs.length ? defs : PERKS;
      if (S.fill !== '0') for (let i = 0; list.length < 12; i++) list.push(mk(src[i % src.length]));

      size();
      build(list);
      restoreShelfFromTitles(uRes?.shelf || []);
      renderFirms();
      renderPosts('payout');
      paintMb();
      drawShelf();
      requestAnimationFrame(frame);
    });
  })();

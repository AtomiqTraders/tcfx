const SEC_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY'
};
const J = (d, s = 200, h = {}) => new Response(JSON.stringify(d), {
  status: s,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...SEC_HEADERS, ...h }
});
const enc = new TextEncoder();
const dec = new TextDecoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => {
  if (typeof hex !== 'string' || !/^[a-f0-9]+$/i.test(hex) || hex.length % 2) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
};
const timingSafeEq = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x = enc.encode(a), y = enc.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
};
const hasSecret = (env) => typeof env.AUTH_SECRET === 'string' && env.AUTH_SECRET.length >= 16;
const sig = async (env, m) => {
  if (!hasSecret(env)) return null;
  const k = await crypto.subtle.importKey('raw', enc.encode(env.AUTH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', k, enc.encode(m)));
};
const aesKey = async (env) => {
  const hash = await crypto.subtle.digest('SHA-256', enc.encode('aes-gcm:' + env.AUTH_SECRET));
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
};
const encryptSecret = async (env, plain) => {
  if (!hasSecret(env) || !plain) return '';
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), enc.encode(plain));
  return `enc:${toHex(iv)}:${toHex(ct)}`;
};
const decryptSecret = async (env, val) => {
  if (!val) return '';
  if (!String(val).startsWith('enc:')) return String(val);
  if (!hasSecret(env)) return '';
  try {
    const [, ivHex, ctHex] = String(val).split(':');
    const iv = fromHex(ivHex), ct = fromHex(ctHex);
    if (!iv || !ct) return '';
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await aesKey(env), ct);
    return dec.decode(pt);
  } catch { return ''; }
};
const pbkdf2Hash = async (password, saltHex, iterations = 100000) => {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password || '')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
  return `pbkdf2:${iterations}:${toHex(salt)}:${toHex(bits)}`;
};
const verifyPassword = async (env, input, stored) => {
  if (!stored || typeof input !== 'string') return false;
  if (stored.startsWith('pbkdf2:')) {
    const [, itStr, saltHex] = stored.split(':');
    const it = Math.min(200000, Math.max(10000, parseInt(itStr, 10) || 100000));
    const derived = await pbkdf2Hash(input, saltHex, it);
    return timingSafeEq(derived, stored);
  }
  const h = await sig(env, 'p' + input);
  return !!h && timingSafeEq(h, stored);
};
const parseCookie = (r, name) => {
  const m = (r.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? m[1] : null;
};
const signToken = async (env, payloadObj) => {
  if (!hasSecret(env)) return null;
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payloadObj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const s = await sig(env, b64);
  return s ? `${b64}.${s}` : null;
};
const verifyToken = async (env, raw) => {
  if (!raw || !hasSecret(env)) return null;
  const dot = raw.lastIndexOf('.');
  if (dot <= 0) return null;
  const b64 = raw.slice(0, dot), mac = raw.slice(dot + 1);
  const expected = await sig(env, b64);
  if (!expected || !timingSafeEq(mac, expected)) return null;
  try {
    const pad = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
    const data = JSON.parse(decodeURIComponent(escape(atob(pad))));
    if (!data || (data.exp && data.exp <= Date.now())) return null;
    return data;
  } catch { return null; }
};
const sameOrigin = (r, u) => {
  const org = r.headers.get('origin');
  if (org) return org === u.origin;
  const ref = r.headers.get('referer');
  return !!ref && ref.startsWith(u.origin + '/');
};
const isJsonReq = (r) => (r.headers.get('content-type') || '').toLowerCase().includes('application/json');
const safeHttp = (v) => {
  if (!v) return '';
  const s = String(v).trim();
  const parsed = new URL(s);
  if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) {
    throw new Error('Invalid URL');
  }
  return parsed.toString().slice(0, 500);
};
const safeColor = (v) => (!v ? '' : /^#[0-9a-fA-F]{6}$/.test(String(v).trim()) ? String(v).trim() : '');
const F = {
  firms: ['name', 'code', 'discount', 'url', 'sort', 'active', 'color'],
  posts: ['type', 'title', 'amount', 'detail', 'image', 'date', 'color']
};
const UP = 'INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v';
const ck = (v) => `tc=${v}; Path=/; HttpOnly; Secure; SameSite=Strict`;
const userCk = (v, maxAge = 604800) => `tc_u=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const stateCk = (v, maxAge = 600) => `tc_st=${v}; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

async function checkRateLimit(db, r) {
  if (!db) return true;
  const ip = r.headers.get('cf-connecting-ip') || 'unknown';
  const now = Date.now();
  try {
    const row = await db.prepare('SELECT fails, reset_at FROM auth_limits WHERE ip=?').bind(ip).first();
    if (row && row.reset_at > now && row.fails >= 8) return false;
    return true;
  } catch { return true; }
}
async function recordFail(db, r, clear = false) {
  if (!db) return;
  const ip = r.headers.get('cf-connecting-ip') || 'unknown';
  const now = Date.now();
  try {
    if (clear) {
      await db.prepare('DELETE FROM auth_limits WHERE ip=?').bind(ip).run();
      return;
    }
    const row = await db.prepare('SELECT fails, reset_at FROM auth_limits WHERE ip=?').bind(ip).first();
    const fails = row && row.reset_at > now ? row.fails + 1 : 1;
    const resetAt = row && row.reset_at > now ? row.reset_at : now + 900000;
    await db.prepare('INSERT INTO auth_limits(ip,fails,reset_at) VALUES(?,?,?) ON CONFLICT(ip) DO UPDATE SET fails=excluded.fails,reset_at=excluded.reset_at').bind(ip, fails, resetAt).run();
  } catch {}
}

async function api(r, env, p) {
  const m = r.method, db = env.DB, u = new URL(r.url);
  if (m === 'HEAD') return new Response(null, { status: 405, headers: { ...SEC_HEADERS, allow: 'GET, POST, PUT, DELETE' } });
  try {
    const gs = async (k) => (db ? (await db.prepare('SELECT v FROM settings WHERE k=?').bind(k).first())?.v : null);
    const getSv = async () => (await gs('sv').catch(() => null)) || '1';
    const authed = async () => {
      const raw = parseCookie(r, 'tc');
      const mt = raw && raw.match(/^(\d+)\.([a-zA-Z0-9_-]+)\.([a-f0-9]+)$/);
      if (mt) {
        if (+mt[1] <= Date.now()) return false;
        const sv = await getSv();
        if (!timingSafeEq(mt[2], sv)) return false;
        const expected = await sig(env, `${mt[1]}.${mt[2]}`);
        return !!expected && timingSafeEq(mt[3], expected);
      }
      // Backward compat for legacy 2-part cookie only while sv === '1'
      const legacy = raw && raw.match(/^(\d+)\.([a-f0-9]+)$/);
      if (!legacy || +legacy[1] <= Date.now()) return false;
      if ((await getSv()) !== '1') return false;
      const expected = await sig(env, legacy[1]);
      return !!expected && timingSafeEq(legacy[2], expected);
    };
    const issueAdminCookie = async () => {
      const exp = Date.now() + 6048e5;
      const sv = await getSv();
      const mac = await sig(env, `${exp}.${sv}`);
      return ck(`${exp}.${sv}.${mac}`) + '; Max-Age=604800';
    };

    if (p === 'stats' && m === 'GET') {
      const x = await fetch('https://discord.com/api/v9/invites/QCcYuMHh9A?with_counts=true', { cf: { cacheTtl: 600 } }).then((a) => a.json());
      return J({ members: x.approximate_member_count, online: x.approximate_presence_count });
    }
    if (p === 'firms' && m === 'GET') {
      if (!db) return J([]);
      const all = u.searchParams.get('all') && await authed();
      return J((await db.prepare(`SELECT * FROM firms ${all ? '' : 'WHERE active=1'} ORDER BY sort,id`).all()).results);
    }
    if (p === 'posts' && m === 'GET') {
      if (!db) return J([]);
      const t = u.searchParams.get('type');
      const q = t ? db.prepare('SELECT * FROM posts WHERE type=? ORDER BY date DESC,id DESC LIMIT 100').bind(t) : db.prepare('SELECT * FROM posts ORDER BY date DESC,id DESC LIMIT 100');
      return J((await q.all()).results);
    }
    const getDiscordCfg = async () => ({
      clientId: (await gs('discordClientId').catch(() => null)) || env.DISCORD_CLIENT_ID || '',
      clientSecret: (await decryptSecret(env, await gs('discordSecret').catch(() => null))) || env.DISCORD_CLIENT_SECRET || '',
      guildId: (await gs('discordGuildId').catch(() => null)) || env.DISCORD_GUILD_ID || ''
    });
    const eff = async () => (await gs('pwhash').catch(() => null)) || (env.ADMIN_PASSWORD ? await sig(env, 'p' + env.ADMIN_PASSWORD) : null);

    if (p === 'settings' && m === 'GET') {
      if (!db) return J({});
      try {
        const o = {};
        (await db.prepare("SELECT k,v FROM settings WHERE k NOT IN ('pwhash','logo','sv','discordSecret','discordClientId','discordGuildId')").all()).results.forEach((x) => { o[x.k] = x.k === 'paper' || x.k === 'ink' ? (safeColor(x.v) || x.v) : x.v; });
        return J(o);
      } catch { return J({}); }
    }
    if (p === 'logo' && m === 'GET') {
      const d = await gs('logo').catch(() => null), mm = d && d.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
      if (!mm) return Response.redirect(u.origin + '/assets/logo.png', 302);
      return new Response(Uint8Array.from(atob(mm[2]), (c) => c.charCodeAt(0)), {
        headers: { 'content-type': mm[1], 'cache-control': 'public,max-age=3600', ...SEC_HEADERS }
      });
    }

    // ---- Discord User OAuth ----
    if (p === 'auth/discord' && m === 'GET') {
      const dc = await getDiscordCfg();
      if (!dc.clientId || !dc.clientSecret || !hasSecret(env)) {
        return Response.redirect(`${u.origin}/?auth=unconfigured`, 302);
      }
      const stHex = toHex(crypto.getRandomValues(new Uint8Array(16)));
      const stTok = await signToken(env, { s: stHex, exp: Date.now() + 600000 });
      const authUrl = new URL('https://discord.com/api/oauth2/authorize');
      authUrl.searchParams.set('client_id', dc.clientId);
      authUrl.searchParams.set('redirect_uri', `${u.origin}/api/auth/callback`);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'identify guilds');
      authUrl.searchParams.set('state', stHex);
      return new Response(null, {
        status: 302,
        headers: { location: authUrl.toString(), 'set-cookie': stateCk(stTok), 'cache-control': 'no-store' }
      });
    }
    if (p === 'auth/callback' && m === 'GET') {
      const dc = await getDiscordCfg();
      const code = u.searchParams.get('code'), stParam = u.searchParams.get('state');
      const stData = await verifyToken(env, parseCookie(r, 'tc_st'));
      const clearSt = stateCk('x', 0);
      if (!code || !stParam || !stData || !timingSafeEq(stParam, stData.s) || !dc.clientId || !dc.clientSecret) {
        return new Response(null, { status: 302, headers: { location: `${u.origin}/?auth=error`, 'set-cookie': clearSt } });
      }
      const body = new URLSearchParams({
        client_id: dc.clientId,
        client_secret: dc.clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${u.origin}/api/auth/callback`
      });
      const tokRes = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body
      }).then((x) => x.json()).catch(() => null);
      if (!tokRes || !tokRes.access_token) {
        return new Response(null, { status: 302, headers: { location: `${u.origin}/?auth=error`, 'set-cookie': clearSt } });
      }
      const me = await fetch('https://discord.com/api/users/@me', {
        headers: { authorization: `Bearer ${tokRes.access_token}` }
      }).then((x) => x.json()).catch(() => null);
      if (!me || !/^\d{10,30}$/.test(String(me.id || ''))) {
        return new Response(null, { status: 302, headers: { location: `${u.origin}/?auth=error`, 'set-cookie': clearSt } });
      }
      let inServer = false;
      if (dc.guildId) {
        const gs2 = await fetch('https://discord.com/api/users/@me/guilds', {
          headers: { authorization: `Bearer ${tokRes.access_token}` }
        }).then((x) => (x.ok ? x.json() : [])).catch(() => []);
        inServer = Array.isArray(gs2) && gs2.some((g) => g.id === dc.guildId);
      }
      const avHash = me.avatar && /^[a-zA-Z0-9_-]+$/.test(me.avatar) ? me.avatar : '';
      const avatarUrl = avHash
        ? `https://cdn.discordapp.com/avatars/${me.id}/${avHash}.png?size=128`
        : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(me.id) >> 22n) % 6}.png`;
      const name = String(me.global_name || me.username || 'Trader').slice(0, 64);
      const username = String(me.username || '').slice(0, 64);
      if (db) {
        const nowIso = new Date().toISOString();
        await db.prepare('INSERT INTO users(discord_id,username,global_name,avatar,shelf,created_at,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(discord_id) DO UPDATE SET username=excluded.username,global_name=excluded.global_name,avatar=excluded.avatar,updated_at=excluded.updated_at')
          .bind(me.id, username, name, avatarUrl, '[]', nowIso, nowIso).run().catch(() => {});
      }
      const uTok = await signToken(env, { id: me.id, username, name, avatarUrl, inServer, exp: Date.now() + 604800000 });
      const h = new Headers({ location: `${u.origin}/?auth=ok`, 'cache-control': 'no-store' });
      h.append('set-cookie', clearSt);
      h.append('set-cookie', userCk(uTok, 604800));
      return new Response(null, { status: 302, headers: h });
    }
    if (p === 'user' && m === 'GET') {
      const uData = await verifyToken(env, parseCookie(r, 'tc_u'));
      if (!uData) return J({ user: null, shelf: [] });
      let shelf = [];
      if (db) {
        try {
          const row = await db.prepare('SELECT shelf FROM users WHERE discord_id=?').bind(uData.id).first();
          if (row && row.shelf) shelf = JSON.parse(row.shelf);
        } catch {}
      }
      return J({ user: { id: uData.id, username: uData.username, name: uData.name, avatarUrl: uData.avatarUrl, inServer: !!uData.inServer }, shelf: Array.isArray(shelf) ? shelf : [] });
    }

    // ---- Mutating routes require same-origin CSRF check ----
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(m) && !sameOrigin(r, u)) {
      return J({ error: 'Forbidden origin' }, 403);
    }

    if (p === 'auth/logout' && m === 'POST') {
      return J({ ok: 1 }, 200, { 'set-cookie': userCk('x', 0) });
    }
    if (p === 'user/shelf' && m === 'PUT') {
      if (!isJsonReq(r)) return J({ error: 'JSON required' }, 415);
      const uData = await verifyToken(env, parseCookie(r, 'tc_u'));
      if (!uData) return J({ error: 'Not signed in' }, 401);
      const b = await r.json();
      const clean = Array.isArray(b.shelf) ? [...new Set(b.shelf.map((x) => String(x || '').slice(0, 120)).filter(Boolean))].slice(0, 50) : [];
      if (db) {
        await db.prepare('UPDATE users SET shelf=?, updated_at=? WHERE discord_id=?').bind(JSON.stringify(clean), new Date().toISOString(), uData.id).run().catch(() => {});
      }
      return J({ ok: 1, shelf: clean });
    }

    // ---- Admin Auth ----
    if (p === 'login' && m === 'POST') {
      if (!isJsonReq(r)) return J({ error: 'JSON required' }, 415);
      if (!hasSecret(env)) return J({ error: 'Server auth secret is not configured' }, 503);
      if (!await checkRateLimit(db, r)) return J({ error: 'Too many login attempts. Try again in 15 minutes.' }, 429);
      const b = await r.json();
      const h = await eff();
      if (!await verifyPassword(env, b.password, h)) {
        await recordFail(db, r, false);
        return J({ error: 'Wrong password' }, 401);
      }
      await recordFail(db, r, true);
      return J({ ok: 1 }, 200, { 'set-cookie': await issueAdminCookie() });
    }
    if (p === 'logout' && m === 'POST') return J({ ok: 1 }, 200, { 'set-cookie': ck('x') + '; Max-Age=0' });

    if (!await authed()) return J({ error: 'Not logged in' }, 401);
    if (p === 'me' && m === 'GET') return J({ ok: 1 });
    if (!db) return J({ error: 'Database not configured' }, 503);

    if (p === 'settings' && m === 'PUT') {
      if (!isJsonReq(r)) return J({ error: 'JSON required' }, 415);
      const b = await r.json(), st = [];
      const blocked = new Set(['pwhash', 'logo', 'sv', 'discordSecret', 'discordClientId', 'discordGuildId']);
      for (const [k, v] of Object.entries(b)) {
        if (/^[a-zA-Z0-9]{1,30}$/.test(k) && !blocked.has(k)) {
          st.push(db.prepare(UP).bind(k, String(v).slice(0, 2000)));
        }
      }
      if (st.length) await db.batch(st);
      return J({ ok: 1 });
    }
    if (p === 'discord' && m === 'GET') {
      const dc = await getDiscordCfg();
      return J({ clientId: dc.clientId, guildId: dc.guildId, hasSecret: Boolean(dc.clientSecret) });
    }
    if (p === 'discord' && m === 'PUT') {
      if (!isJsonReq(r)) return J({ error: 'JSON required' }, 415);
      const b = await r.json();
      const cid = String(b.clientId || '').trim().slice(0, 100);
      const gid = String(b.guildId || '').trim().slice(0, 100);
      const csec = String(b.clientSecret || '').trim().slice(0, 300);
      if (cid && !/^\d{10,30}$/.test(cid)) return J({ error: 'Discord Client ID should be a numeric snowflake' }, 400);
      if (gid && !/^\d{10,30}$/.test(gid)) return J({ error: 'Discord Guild ID should be a numeric snowflake' }, 400);
      const st = [
        db.prepare(UP).bind('discordClientId', cid),
        db.prepare(UP).bind('discordGuildId', gid)
      ];
      if (csec) st.push(db.prepare(UP).bind('discordSecret', await encryptSecret(env, csec)));
      await db.batch(st);
      return J({ ok: 1, hasSecret: Boolean(csec || (await getDiscordCfg()).clientSecret) });
    }
    if (p === 'logo' && m === 'PUT') {
      if (!isJsonReq(r)) return J({ error: 'JSON required' }, 415);
      const b = await r.json();
      if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.data || '') || b.data.length > 1.5e6) {
        return J({ error: 'Use a PNG, JPG or WebP under 1MB' }, 400);
      }
      await db.prepare(UP).bind('logo', b.data).run();
      return J({ ok: 1 });
    }
    if (p === 'logo' && m === 'DELETE') { await db.prepare("DELETE FROM settings WHERE k='logo'").run(); return J({ ok: 1 }); }
    if (p === 'password' && m === 'POST') {
      if (!isJsonReq(r)) return J({ error: 'JSON required' }, 415);
      const b = await r.json(), h = await eff();
      if (!await verifyPassword(env, b.current, h)) return J({ error: 'Current password is wrong' }, 401);
      if (String(b.next || '').length < 10) return J({ error: 'Use at least 10 characters' }, 400);
      const newSv = toHex(crypto.getRandomValues(new Uint8Array(8)));
      await db.batch([
        db.prepare(UP).bind('pwhash', await pbkdf2Hash(b.next)),
        db.prepare(UP).bind('sv', newSv)
      ]);
      return J({ ok: 1 }, 200, { 'set-cookie': await issueAdminCookie() });
    }

    const [t, id] = p.split('/'), f = F[t];
    if (f) {
      if (id !== undefined && !/^\d+$/.test(id)) return J({ error: 'Invalid ID' }, 400);
      if (m === 'DELETE' && id) { await db.prepare(`DELETE FROM ${t} WHERE id=?`).bind(Number(id)).run(); return J({ ok: 1 }); }
      if (!isJsonReq(r)) return J({ error: 'JSON required' }, 415);
      const b = await r.json();
      const v = f.map((k) => {
        if (k === 'url' || k === 'image') return safeHttp(b[k]);
        if (k === 'color') return safeColor(b[k]);
        if (k === 'sort') return parseInt(b[k], 10) || 0;
        if (k === 'active') return b[k] ? 1 : 0;
        if (k === 'type') {
          const tp = String(b[k] || '').trim();
          if (!['payout', 'trade', 'perk'].includes(tp)) throw new Error('Invalid post type');
          return tp;
        }
        return b[k] != null ? String(b[k]).slice(0, k === 'detail' ? 4000 : 300) : null;
      });
      if (m === 'POST') { await db.prepare(`INSERT INTO ${t}(${f}) VALUES(${f.map(() => '?')})`).bind(...v).run(); return J({ ok: 1 }); }
      if (m === 'PUT' && id) { await db.prepare(`UPDATE ${t} SET ${f.map((k) => k + '=?')} WHERE id=?`).bind(...v, Number(id)).run(); return J({ ok: 1 }); }
    }
    return J({ error: 'Not found' }, 404);
  } catch (x) { return J({ error: 'Check the fields and try again' }, 400); }
}

export default { fetch(r, env) { const u = new URL(r.url); return u.pathname.startsWith('/api/') ? api(r, env, u.pathname.slice(5)) : env.ASSETS.fetch(r); } };

/* Sign-in service for the site's editor. It keeps the GitHub key, checks the password, and is the only thing that
   writes to the website's repository: the content, the finished pages and pictures, never the code.
   Secrets: GITHUB_TOKEN, PEPPER, PASSWORD ("id:hash", the password setup.mjs was given). */
import { DurableObject } from 'cloudflare:workers';

const DATA = ['content/site.json', 'content/sizes.json'];
const PAGE = /^(?:[A-Za-z0-9][A-Za-z0-9-]{0,120}\/)?index\.html$/, NOT = /^(admin|assets|content|service|tools)\//i;
const PICTURE = /^assets\/(img|obj)\/[\w-][\w.-]{0,150}\.(jpe?g|png|webp)$/;
const DAY = 86400e3, MIN = 60e3, SESSION = 90 * DAY, MAX_SESSIONS = 50;

const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha256 = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
class Say extends Error { constructor(status, message) { super(message); this.status = status; } }

// ------------------------------------------------------------------ the door: password, sessions, pauses
export class Door extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.line = Promise.resolve(); }
  // one at a time, so nobody gets extra guesses by sending many at once
  turn(fn) { const p = this.line.then(fn); this.line = p.catch(() => {}); return p; }

  // Counts a try BEFORE it is checked. Returns 0, or the seconds to wait.
  async tryOnce(name, free, first, cap, forget) {
    const key = 'f:' + name, now = Date.now();
    let f = await this.ctx.storage.get(key) || { n: 0, until: 0, at: now };
    if (now < f.until) return Math.ceil((f.until - now) / 1000);
    if (now - f.at > forget) f = { n: 0, until: 0, at: now };
    f.n++; f.at = now;
    if (f.n >= free) f.until = now + Math.min(cap, first * 2 ** Math.min(20, f.n - free));
    await this.ctx.storage.put(key, f);
    if (!await this.ctx.storage.getAlarm()) await this.ctx.storage.setAlarm(now + DAY);
    return 0;
  }
  async verifier(p) {
    const k = await crypto.subtle.importKey('raw', enc.encode(this.env.PEPPER), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return hex(await crypto.subtle.sign('HMAC', k, enc.encode(p)));
  }
  // the password chosen in the editor, unless setup.mjs has been given a newer one since
  async wanted() {
    const [id, hash] = this.env.PASSWORD.split(':'), own = await this.ctx.storage.get('password');
    if (own && own.id === id) return { id, v: own.v };
    if (await this.ctx.storage.get('seen') !== id) { // a reset by setup.mjs signs everybody out and lifts all pauses
      for (const prefix of ['s:', 'f:']) for (const k of (await this.ctx.storage.list({ prefix })).keys()) await this.ctx.storage.delete(k);
      await this.ctx.storage.put('seen', id);
    }
    return { id, v: await this.verifier(hash) };
  }
  async newSession() {
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    const all = [...await this.ctx.storage.list({ prefix: 's:' })].sort((a, b) => a[1] - b[1]);
    for (const [k] of all.slice(0, Math.max(0, all.length - MAX_SESSIONS + 1))) await this.ctx.storage.delete(k);
    await this.ctx.storage.put('s:' + await sha256(token), Date.now() + SESSION);
    return token;
  }
  login(ip, p, next) {
    return this.turn(async () => {
      const want = await this.wanted(), who = 'ip:' + ip;
      // the pause for everyone only starts after very many wrong tries, from anywhere, in one hour
      let wait = await this.tryOnce(who, 6, MIN, 60 * MIN, DAY);
      if (!wait) wait = await this.tryOnce('all', 200, 10 * MIN, 60 * MIN, 60 * MIN);
      if (wait) return { wait };
      if (!same(await this.verifier(p), want.v)) return { error: next ? 'The old password is not right.' : 'Wrong password.' };
      await this.ctx.storage.delete('f:' + who); await this.ctx.storage.delete('f:all');
      if (next) { // a new password signs every other device out
        await this.ctx.storage.put('password', { id: want.id, v: await this.verifier(next) });
        for (const k of (await this.ctx.storage.list({ prefix: 's:' })).keys()) await this.ctx.storage.delete(k);
      }
      return { token: await this.newSession() };
    });
  }
  check(token) {
    return this.turn(async () => {
      await this.wanted();
      const key = 's:' + await sha256(token), until = await this.ctx.storage.get(key);
      if (!until) return false;
      if (until < Date.now()) { await this.ctx.storage.delete(key); return false; }
      if (until - Date.now() < SESSION - DAY) await this.ctx.storage.put(key, Date.now() + SESSION); // stays signed in while it is used
      return true;
    });
  }
  async logout(token) { await this.ctx.storage.delete('s:' + await sha256(token)); }
  async alarm() { // tidy up old pauses and sessions
    const now = Date.now();
    for (const [k, f] of await this.ctx.storage.list({ prefix: 'f:' })) if (now - f.at > DAY && now > f.until) await this.ctx.storage.delete(k);
    for (const [k, u] of await this.ctx.storage.list({ prefix: 's:' })) if (u < now) await this.ctx.storage.delete(k);
    if ((await this.ctx.storage.list({ prefix: 'f:', limit: 1 })).size) await this.ctx.storage.setAlarm(now + DAY);
  }
}

// ------------------------------------------------------------------ GitHub
async function gh(env, path, opts = {}) {
  const r = await fetch((env.GITHUB_API || 'https://api.github.com') + '/repos/' + env.REPO + path, {
    method: opts.method || 'GET',
    headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, 'User-Agent': 'website-editor', 'X-GitHub-Api-Version': '2022-11-28', Accept: opts.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(opts.body || opts.stream ? { 'Content-Type': 'application/json' } : {}) },
    body: opts.stream || (opts.body ? JSON.stringify(opts.body) : undefined)
  });
  if (r.ok) return opts.raw ? r.text() : opts.keepHeaders ? [await r.json(), r.headers] : r.json();
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Say(502, 'The website’s GitHub key has run out. Tell Gunnar.');
  if (r.status === 403 || r.status === 404) throw new Say(502, 'GitHub refused (' + (j.message || r.status) + '). Tell Gunnar.');
  const e = new Say(502, 'GitHub: ' + (j.message || r.status)); e.github = r.status; throw e;
}
async function headOf(env) {
  const [ref, headers] = await gh(env, '/git/ref/heads/' + env.BRANCH, { keepHeaders: true });
  return [ref.object.sha, headers.get('github-authentication-token-expiration')];
}
async function contentAt(env, sha) {
  const list = await gh(env, '/contents/content?ref=' + sha), out = { shas: {} };
  await Promise.all(list.filter(f => DATA.includes(f.path) || f.path === 'content/build.json').map(async f => {
    out[f.name.slice(0, -5)] = await gh(env, `/contents/${f.path}?ref=${sha}`, { raw: true }); out.shas[f.path] = f.sha;
  }));
  return out;
}
async function load(env) { const [head, expires] = await headOf(env); return { ...await contentAt(env, head), head, expires }; }

async function publish(env, b) {
  const files = b.files || {}, adds = b.adds || {}, dels = b.dels || [];
  const page = p => PAGE.test(p) && !NOT.test(p);
  if (typeof b.sha !== 'string' || typeof files[DATA[0]] !== 'string') throw new Say(400, 'Nothing to publish.');
  for (const [p, t] of Object.entries(files)) {
    if (typeof t !== 'string' || t.length > 2e6 || !(DATA.includes(p) || page(p))) throw new Say(400, 'That file can’t be changed here.');
    if (p.endsWith('.json')) { let v; try { v = JSON.parse(t); } catch { /* below */ } if (!v || (p === DATA[0] ? !Array.isArray(v.works) || !v.name : !v.img || !v.obj)) throw new Say(400, 'The content is damaged; nothing was published.'); }
    else if (!/^<!doctype html>/i.test(t)) throw new Say(400, 'A page is damaged; nothing was published.');
  }
  for (const [p, s] of Object.entries(adds)) if (!PICTURE.test(p) || !/^[0-9a-f]{40}$/.test(s)) throw new Say(400, 'Only pictures can be added.');
  if (!Array.isArray(dels) || !dels.every(p => typeof p === 'string' && page(p) && p !== 'index.html' && p !== 'exhibitions/index.html')) throw new Say(400, 'That can’t be removed.');
  if (Object.keys(adds).length > 400) throw new Say(400, 'Too many pictures at once.');
  const note = String(b.note || 'content').replace(/\s+/g, ' ').slice(0, 150);
  for (let attempt = 1; ; attempt++) {
    const [head] = await headOf(env), now = await contentAt(env, head);
    if (now.shas[DATA[0]] !== b.sha && !b.force) throw new Say(409, 'The website was changed somewhere else since you opened the editor.');
    const commit = await gh(env, '/git/commits/' + head), have = new Set((await gh(env, `/git/trees/${commit.tree.sha}?recursive=1`)).tree.map(x => x.path)), entry = { mode: '100644', type: 'blob' };
    const t = await gh(env, '/git/trees', { method: 'POST', body: { base_tree: commit.tree.sha, tree: [
      ...Object.entries(files).map(([path, content]) => ({ path, ...entry, content })),
      ...Object.entries(adds).map(([path, sha]) => ({ path, ...entry, sha })),
      ...dels.filter(p => have.has(p) && !files[p]).map(path => ({ path, ...entry, sha: null }))] } });
    const c = await gh(env, '/git/commits', { method: 'POST', body: { message: 'Editor: ' + note, tree: t.sha, parents: [head] } });
    try {
      await gh(env, '/git/refs/heads/' + env.BRANCH, { method: 'PATCH', body: { sha: c.sha, force: false } });
      return { commit: c.sha, sha: (await contentAt(env, c.sha)).shas[DATA[0]] };
    } catch (e) { if (!(e.github === 422 || e.github === 409) || attempt === 3) throw e; } // something else landed in between
  }
}
async function history(env) {
  const list = await gh(env, `/commits?sha=${env.BRANCH}&path=content/site.json&per_page=60`);
  return { versions: list.map(c => ({ sha: c.sha, date: c.commit.committer.date, message: c.commit.message.split('\n')[0].replace(/^Editor: /, '') })) };
}

// ------------------------------------------------------------------ the front
function ipOf(req) { const ip = req.headers.get('CF-Connecting-IP') || 'local'; return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip; } // one home = one IPv6 /64
async function json(req, max) {
  const t = await req.text(); if (t.length > max) throw new Say(413, 'That is too big.');
  let v; try { v = JSON.parse(t); } catch { /* below */ }
  if (!v || typeof v !== 'object') throw new Say(400, 'That did not arrive in one piece. Try again.');
  return v;
}
const good = p => { if (!/^[0-9a-f]{64}$/.test(p)) throw new Say(400, 'The password did not arrive in one piece. Try again.'); return p; };
function answer(r) {
  if (r.wait) { const m = Math.ceil(r.wait / 60); throw new Say(429, `Too many tries. Wait ${m} minute${m === 1 ? '' : 's'} and try again.`); }
  if (r.error) throw new Say(403, r.error);
  return r;
}
async function route(req, env) {
  const what = req.method + ' ' + new URL(req.url).pathname;
  for (const s of ['GITHUB_TOKEN', 'PEPPER', 'PASSWORD']) if (!env[s]) throw new Say(503, 'The sign-in service is not set up yet.');
  const door = env.DOOR.get(env.DOOR.idFromName('door'));
  if (what === 'GET /') return { ready: true };
  if (what === 'POST /login') return answer(await door.login(ipOf(req), good((await json(req, 1000)).p)));
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!/^[0-9a-f]{64}$/.test(token) || !await door.check(token)) throw new Say(401, 'Please sign in again.');
  if (what.startsWith('GET /version/')) { const sha = what.slice(13); if (!/^[0-9a-f]{40}$/.test(sha)) throw new Say(400, 'That version is not known.'); return contentAt(env, sha); }
  switch (what) {
    case 'POST /password': { const b = await json(req, 1000); return answer(await door.login(ipOf(req), good(b.p), good(b.next))); }
    case 'POST /logout': await door.logout(token); return {};
    case 'GET /load': return load(env);
    case 'GET /history': return history(env);
    case 'POST /blob': // a picture on its way to GitHub; it is not on the website until it is published
      if (+(req.headers.get('Content-Length') || 0) > 40e6) throw new Say(413, 'That picture is too big.');
      return { sha: (await gh(env, '/git/blobs', { method: 'POST', stream: req.body })).sha };
    case 'POST /publish': return publish(env, await json(req, 15e6));
  }
  throw new Say(404, 'Not found.');
}
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', ok = env.ORIGINS.split(' ').includes(origin);
    const head = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    if (ok) Object.assign(head, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (origin && !ok) return Response.json({ error: 'Not from here.' }, { status: 403, headers: head });
    try { return Response.json(await route(req, env), { headers: head }); }
    catch (e) { if (!(e instanceof Say)) console.error(e.message); return Response.json({ error: e instanceof Say ? e.message : 'Something went wrong. Try again in a minute.' }, { status: e.status || 500, headers: head }); }
  }
};

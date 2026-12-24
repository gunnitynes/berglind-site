/* Talks to the sign-in service (service/worker.js), which keeps the key to the website. */
(() => {
const URL_LIVE = 'https://berglind-admin.gunnitynes.workers.dev', SALT = '2c075018bb7aafe118f23878da80b437', ITER = 600000;
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), url = LOCAL ? new URLSearchParams(location.search).get('service') || '' : URL_LIVE;
const stretch = async pw => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']); const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(SALT.match(/../g).map(x => parseInt(x, 16))), iterations: ITER }, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') };
let memory = ''; const token = () => { try { return localStorage.getItem('berglind.session') || memory } catch { return memory } };
const keep = t => { memory = t || ''; try { t ? localStorage.setItem('berglind.session', t) : localStorage.removeItem('berglind.session') } catch { /* private window */ } };
const S = window.SERVICE = {
  connected: !!url, signedIn: () => !!token(), forget: () => keep(''),
  async call(method, path, body) {
    const headers = {}; if (token()) headers.Authorization = 'Bearer ' + token(); if (body !== undefined) headers['Content-Type'] = 'application/json';
    let r; try { r = await fetch(url + path, { method, headers, cache: 'no-store', body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }) } catch { throw new Error('No connection. Check your internet and try again.') }
    const j = await r.json().catch(() => ({})); if (r.ok) return j; throw Object.assign(new Error(j.error || 'The sign-in service said ' + r.status + '.'), { status: r.status });
  },
  async login(pw) { keep((await S.call('POST', '/login', { p: await stretch(pw) })).token) },
  async change(old, next) { const [p, n] = await Promise.all([stretch(old), stretch(next)]); keep((await S.call('POST', '/password', { p, next: n })).token) },
  async logout() { try { await S.call('POST', '/logout', {}) } catch { /* signed out here anyway */ } keep('') }
};
})();

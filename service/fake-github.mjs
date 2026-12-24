// A pretend GitHub for the tests: one repository in memory, with just the calls worker.js makes.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
export function fakeGitHub(root, key) {
  const blobs = new Map(), trees = new Map(), commits = new Map(); let head;
  const blob = b => { const s = createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex'); blobs.set(s, b); return s }, id = o => createHash('sha1').update(JSON.stringify(o) + Math.random()).digest('hex');
  const commit = (tree, message, parents) => { const s = id([tree, message]); commits.set(s, { tree, message, parents, date: new Date(Date.UTC(2026, 11, 24, 12, commits.size)).toISOString() }); return s };
  const first = new Map(); (function walk(d) { for (const f of fs.readdirSync(path.join(root, d), { withFileTypes: true })) { const p = path.posix.join(d, f.name); if (/^[_.]/.test(f.name) || f.name === 'node_modules' || p === 'service') continue; if (f.isDirectory()) walk(p); else first.set(p, blob(/\.(json|html)$/.test(p) ? fs.readFileSync(path.join(root, p)) : Buffer.from(p))) } })('');
  const t0 = id(0); trees.set(t0, first); head = commit(t0, 'First', []);
  const api = { files: () => trees.get(commits.get(head).tree), read: p => blobs.get(api.files().get(p)), log: () => [...commits.values()], outside(p, t) { const m = new Map(api.files()); m.set(p, blob(Buffer.from(t))); const k = id(1); trees.set(k, m); head = commit(k, 'From somewhere else', [head]) } };
  api.server = http.createServer(async (q, r) => {
    const say = (c, o) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(typeof o === 'string' ? o : JSON.stringify(o)) }; let body = ''; for await (const c of q) body += c; const j = body && JSON.parse(body), u = new URL(q.url, 'http://x'), p = u.pathname.replace(/^\/repos\/[^/]+\/[^/]+/, ''), ref = u.searchParams.get('ref'); let m;
    if (q.headers.authorization !== 'Bearer ' + key) return say(401, { message: 'Bad credentials' });
    if (p === '/git/ref/heads/main') return say(200, { object: { sha: head } });
    if (p === '/contents/content') return say(200, [...trees.get(commits.get(ref).tree)].filter(([k]) => k.startsWith('content/')).map(([k, sha]) => ({ path: k, name: k.slice(8), sha, type: 'file' })));
    if (m = /^\/contents\/(.+)$/.exec(p)) return say(200, String(blobs.get(trees.get(commits.get(ref).tree).get(m[1]))));
    if (m = /^\/git\/commits\/(\w+)$/.exec(p)) return say(200, { tree: { sha: commits.get(m[1]).tree } });
    if (m = /^\/git\/trees\/(\w+)$/.exec(p)) return say(200, { tree: [...trees.get(m[1])].map(([path, sha]) => ({ path, sha, type: 'blob' })) });
    if (p === '/commits') { const l = []; for (let s = head; s; s = commits.get(s).parents[0]) l.push({ sha: s, commit: { message: commits.get(s).message, committer: { date: commits.get(s).date } } }); return say(200, l) }
    if (p === '/git/blobs') return say(201, { sha: blob(Buffer.from(j.content, j.encoding)) });
    if (p === '/git/trees') { const t = new Map(trees.get(j.base_tree)); for (const e of j.tree) { if (e.sha === null) { if (!t.delete(e.path)) return say(422, { message: 'nothing at ' + e.path }) } else { if (e.sha && !blobs.has(e.sha)) return say(422, { message: 'no such blob' }); t.set(e.path, e.sha || blob(Buffer.from(e.content))) } } const s = id(j); trees.set(s, t); return say(201, { sha: s }) }
    if (p === '/git/commits') return say(201, { sha: commit(j.tree, j.message, j.parents) });
    if (p === '/git/refs/heads/main') { if (commits.get(j.sha).parents[0] !== head) return say(422, { message: 'Update is not a fast forward' }); head = j.sha; return say(200, {}) }
    say(404, { message: 'Not Found' });
  }); return api }

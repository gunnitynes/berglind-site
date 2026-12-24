// Starts the real service code on this computer against the pretend GitHub. Used by the tests.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pbkdf2Sync, randomBytes } from 'node:crypto'; import { fakeGitHub } from './fake-github.mjs';
const here = import.meta.dirname;
export async function start(password, origin = 'http://localhost:8811', port = 8790 + Math.floor(Math.random() * 100)) {
  const key = randomBytes(8).toString('hex'), hub = fakeGitHub(path.join(here, '..'), key); await new Promise(r => hub.server.listen(0, '127.0.0.1', r));
  const [, salt, iter] = /SALT = '(\w+)', ITER = (\d+)/.exec(fs.readFileSync(here + '/../admin/service.js', 'utf8')), hash = p => pbkdf2Sync(p, Buffer.from(salt, 'hex'), +iter, 32, 'sha256').toString('hex');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ed-')), cfg = JSON.parse(fs.readFileSync(here + '/wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, '')); cfg.main = path.join(here, 'worker.js');
  cfg.vars = { ...cfg.vars, ORIGINS: origin, GITHUB_API: 'http://127.0.0.1:' + hub.server.address().port, GITHUB_TOKEN: key, PEPPER: 'test', PASSWORD: 'one:' + hash(password) }; fs.writeFileSync(dir + '/wrangler.json', JSON.stringify(cfg));
  const bin = process.env.WRANGLER || here + '/node_modules/.bin/wrangler', w = spawn(bin, ['dev', '--config', dir + '/wrangler.json', '--port', String(port), '--ip', '127.0.0.1', '--persist-to', dir + '/state'], { cwd: dir, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = ''; w.stdout.on('data', d => log += d); w.stderr.on('data', d => log += d); const url = 'http://127.0.0.1:' + port;
  for (let i = 0; ; i++) { try { if ((await fetch(url)).ok) break } catch { /* not up yet */ } if (i > 80) throw new Error('did not start:\n' + log); await new Promise(r => setTimeout(r, 250)) }
  return { url, hub, hash, log: () => log, stop() { try { process.kill(-w.pid) } catch { /* gone */ } hub.server.close(); hub.server.closeAllConnections() } } }

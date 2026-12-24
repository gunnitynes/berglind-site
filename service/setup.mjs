// Connects the editor's password. Run it yourself, in a terminal:  node setup.mjs
//   node setup.mjs            everything (safe to run again; it continues where it stopped)
//   node setup.mjs password   a new password (forgotten the old one)
//   node setup.mjs key        a new GitHub key
// The GitHub key goes straight to Cloudflare; neither it nor the password is saved on this computer.
import { spawnSync } from 'node:child_process'; import { pbkdf2Sync, randomBytes } from 'node:crypto';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import readline from 'node:readline';
process.chdir(import.meta.dirname);
const only = process.argv[2], REPO = 'gunnitynes/berglind-site', JS = '../admin/service.js', env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
const wr = (args, o = {}) => spawnSync('npx', ['wrangler', ...args], { stdio: 'inherit', encoding: 'utf8', env, ...o });
const stop = m => { console.log('\n' + m + '\n'); process.exit(1); }, say = m => console.log('\n\x1b[1m' + m + '\x1b[0m');
function ask(question) { // shows dots instead of what is typed
  return new Promise(res => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true }), w = rl._writeToOutput; let shown = false;
    rl._writeToOutput = s => { if (!shown) { w.call(rl, s); shown = true; } else w.call(rl, s.startsWith(question) ? question + '•'.repeat(s.length - question.length) : s.replace(/[^\r\n]/g, '•')); };
    rl.on('SIGINT', () => process.exit(1)); rl.question(question, a => { rl.close(); console.log(); res(a.trim()); }); });
}
function put(secrets) { const r = wr(['secret', 'bulk'], { input: JSON.stringify(secrets), stdio: ['pipe', 'pipe', 'pipe'] }); if (r.status) stop('Cloudflare did not accept it:\n' + (r.stderr || r.stdout)); }
function have() { const r = wr(['secret', 'list', '--format', 'json'], { stdio: ['ignore', 'pipe', 'pipe'] }); if (r.status) stop('Could not ask Cloudflare:\n' + (r.stderr || r.stdout)); return JSON.parse(r.stdout.slice(r.stdout.indexOf('['))).map(x => x.name); }
async function githubKey() {
  say('The GitHub key');
  console.log(`Open  https://github.com/settings/personal-access-tokens/new  and make a key with:
   Token name          Berglind website
   Expiration          one year (or "No expiration")
   Repository access   Only select repositories -> berglind-site
   Permissions         Repository -> Contents: Read and write
Press "Generate token", copy it, paste it here (Cmd+V) and press Enter. You will see dots instead of the key.`);
  for (;;) {
    const t = await ask('Key: '), r = await fetch('https://api.github.com/repos/' + REPO, { headers: { Authorization: 'Bearer ' + t, 'User-Agent': 'website-editor' } }).catch(() => null);
    if (!r) { console.log('No connection to GitHub. Try again.'); continue; }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) console.log('GitHub did not accept that key. Was it copied whole? Try again.');
    else if (!j.permissions?.push) console.log('That key can’t change the website. Check the repository and "Contents: Read and write", and try again.');
    else { put({ GITHUB_TOKEN: t }); console.log('✓ The key works and is stored at Cloudflare.'); return; }
  }
}
async function password() {
  say('The password for the editor');
  const [, salt, iter] = /SALT = '(\w+)', ITER = (\d+)/.exec(fs.readFileSync(JS, 'utf8'));
  for (;;) {
    const a = await ask('Password: '); if (a.length < 8) { console.log('At least 8 characters, please.'); continue; }
    if (a !== await ask('The same again: ')) { console.log('They are not the same. Try again.'); continue; }
    put({ PASSWORD: randomBytes(6).toString('hex') + ':' + pbkdf2Sync(a.normalize('NFC'), Buffer.from(salt, 'hex'), +iter, 32, 'sha256').toString('hex') }); console.log('✓ That is the password now.'); return;
  }
}
if (!process.stdin.isTTY) stop('Please run this in a terminal.');
if (!fs.existsSync('node_modules/wrangler')) { say('Getting the tools ready…'); if (spawnSync('npm', ['install', '--no-fund', '--no-audit'], { stdio: 'inherit' }).status) stop('The tools could not be installed.'); }
const me = wr(['whoami'], { stdio: ['ignore', 'pipe', 'pipe'] });
if (/not authenticated/i.test(me.stdout + me.stderr)) { say('Signing in to Cloudflare'); console.log('A browser window opens. Sign in and press Allow.'); if (wr(['login']).status) stop('Not signed in to Cloudflare. Run this again when you are ready.'); }
if (only === 'key') { await githubKey(); process.exit(0); }
if (only === 'password') { await password(); process.exit(0); }
say('Putting the service on Cloudflare');
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'berglind-')), 'out.ndjson');
if (wr(['deploy'], { env: { ...env, WRANGLER_OUTPUT_FILE_PATH: out } }).status) stop('That did not work. Nothing on the website has changed.');
const url = (fs.readFileSync(out, 'utf8').match(/https:\/\/[a-z0-9.-]+\.workers\.dev/) || [])[0]; if (!url) stop('The service is up, but its address was not found. Tell Claude.');
const got = have();
if (!got.includes('PEPPER')) put({ PEPPER: randomBytes(32).toString('hex') });
if (!got.includes('PASSWORD')) await password();
if (!got.includes('GITHUB_TOKEN')) await githubKey();
fs.writeFileSync(JS, fs.readFileSync(JS, 'utf8').replace(/URL_LIVE = '[^']*'/, `URL_LIVE = '${url}'`));
const git = (...a) => spawnSync('git', ['-C', '..', ...a], { stdio: 'inherit' }).status;
spawnSync('node', ['../tools/build.mjs'], { stdio: 'inherit' });
say('Telling the website where the service is');
if (git('add', 'admin') || git('commit', '-m', 'Connect the editor') || git('pull', '--rebase') || git('push')) console.log('The service is ready, but the website was not updated. Tell Claude “the setup is done”.\n');
else console.log('\n✓ All set up. In a minute or two you can sign in at https://gunnitynes.github.io/berglind-site/admin/\n');

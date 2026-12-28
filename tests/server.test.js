// Starts the real server on spare ports and checks it over HTTP. No dependencies.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 18787;
const ROOT = path.join(__dirname, '..');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'streamsim-test-'));
const assert = (cond, msg) => { if (!cond) throw new Error(msg); console.log('ok:', msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function req(p, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request({ host: '127.0.0.1', port: PORT, path: p, method, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString();
        let json = null; try { json = JSON.parse(text); } catch {}
        resolve({ status: res.statusCode, text, json });
      });
    });
    r.on('error', reject);
    r.end(body && JSON.stringify(body));
  });
}
const post = (p, body, headers = {}) => req(p, { method: 'POST', body, headers });

// Stands in for ffmpeg: a path that does not exist, so we also test that case
const child = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
  env: { ...process.env, PATH: '/nonexistent', FFMPEG_PATH: '', STREAMSIM_WEB_PORT: PORT, STREAMSIM_DATA_DIR: data,
    STREAMSIM_WEB_BIND: '127.0.0.1', STREAMSIM_TRUST_NETWORK: '', STREAMSIM_ALLOWED_HOSTS: '' },
});
let log = '';
child.stdout.on('data', (d) => { log += d; }); child.stderr.on('data', (d) => { log += d; });

(async () => {
  for (let i = 0; i < 50 && !log.includes('running'); i++) await sleep(100);

  const status = await req('/api/status');
  assert(status.status === 200, 'server answers');
  const app = fs.readFileSync(path.join(ROOT, 'public/app.js'), 'utf8');
  assert(app.includes(`const APP_VERSION = '${status.json.version}'`), 'app and server versions match');
  assert(require('../desktop/package.json').version === status.json.version, 'desktop and server versions match');

  assert((await req('/%')).status === 400, 'malformed url is rejected');
  assert((await req('/api/status')).status === 200, '…and the server survives it');
  assert((await req('/..%2fserver.js')).status === 403, 'files outside public/ are not served');
  assert((await req('/')).text.includes('vendor/hls.min.js'), 'page loads bundled hls.js');
  for (const page of ['index', 'overlay', 'dock', 'mobile', 'channel']) {
    const html = (await req(`/${page}.html`)).text;
    assert(!/<script[^>]+src="https?:/.test(html), `${page}.html needs no internet`);
  }

  // Overlay relay + who may use it
  const msg = { type: 'msg', name: 'a', text: 'hi' };
  assert((await post('/api/overlay/event', msg)).json.id === 1, 'overlay relay accepts events');
  assert((await req('/api/overlay?since=0')).json.events[0].text === 'hi', 'overlay relay returns events');
  assert((await post('/api/overlay/event', null)).status === 400, 'empty event rejected');
  assert((await post('/api/overlay/event', { type: 'msg', text: 'x'.repeat(30000) })).status === 413, 'oversized event rejected');
  assert((await post('/api/overlay/event', { type: 'control', action: 'raid' })).status === 403, 'control needs the token');
  const { token } = (await req('/api/control-token')).json;
  assert((await post('/api/overlay/event', { type: 'control', action: 'raid', token })).status === 200, 'control works with the token');
  assert(!(await req('/api/overlay?since=0')).text.includes(token), 'token is never echoed');
  const evil = { Origin: 'https://evil.example' };
  assert((await post('/api/overlay/event', msg, evil)).status === 403, 'other websites cannot post');
  assert((await post('/api/self-update', {}, evil)).status === 403, 'other websites cannot trigger an update');
  assert((await req('/api/control-token', { headers: { Host: 'evil.example' } })).status === 403, 'dns rebinding blocked');
  assert((await post('/api/overlay/event', msg, { Origin: `http://127.0.0.1:${PORT}` })).status === 200, 'our own page can post');
  assert((await post('/api/ai', { endpoint: 'ftp://x' })).status === 502, 'ai proxy rejects odd endpoints');

  // Simulated-and-labeled is a project rule
  const overlay = fs.readFileSync(path.join(ROOT, 'public/overlay.html'), 'utf8');
  const bar = overlay.match(/<div id="topBar">[\s\S]*?\n<\/div>/)[0];
  assert(overlay.includes('AI SIMULATED CHAT') && !bar.includes('id="label"'), 'overlay label is not inside a hidden box');

  // Missing ffmpeg: reported, and no pile-up of retries
  const st = (await req('/api/status')).json;
  assert(st.ingest === 'error' && /ffmpeg/.test(st.lastError), 'missing ffmpeg is reported');
  await sleep(4000);
  assert(log.split('ffmpeg not found').length === 2, 'missing ffmpeg is logged once');
  assert(child.exitCode === null, 'server still running');

  // Port already taken
  const second = spawn(process.execPath, [path.join(ROOT, 'server.js')], { env: { ...process.env, STREAMSIM_WEB_PORT: PORT, STREAMSIM_DATA_DIR: data } });
  let err = ''; second.stderr.on('data', (d) => { err += d; });
  await new Promise((r) => second.on('exit', r));
  assert(/already in use/.test(err), 'busy port gives a readable message');

  console.log('ALL SERVER TESTS PASSED');
})().catch((e) => { console.error('FAIL:', e.message, '\n' + log); process.exitCode = 1; })
  .finally(() => { child.kill(); fs.rmSync(data, { recursive: true, force: true }); });

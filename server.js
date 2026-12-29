// StreamSim v1.7.0 — local fake-audience server. No npm dependencies.
// - Serves the web UI on http://localhost:8787
// - Listens for an OBS RTMP stream on rtmp://localhost:1935/live (stream key: stream)
// - Turns it into low-latency HLS for the preview + a fresh snapshot per keyframe
//   that the chat bots "watch"
// - Proxies smart chat's AI requests so the browser has no CORS problems
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFile, execFileSync } = require('child_process');
const { once } = require('events');
const { promisify } = require('util');

const VERSION = '1.7.0';
let WEB_PORT = parseInt(process.env.STREAMSIM_WEB_PORT || '8787', 10);
const RTMP_PORT = parseInt(process.env.STREAMSIM_RTMP_PORT || '1935', 10);
// RTMP binds to localhost by default; set STREAMSIM_RTMP_BIND=0.0.0.0 to accept
// streams from other machines on your network (anyone on it could then push video).
const RTMP_BIND = process.env.STREAMSIM_RTMP_BIND || '127.0.0.1';
// Set STREAMSIM_TRANSCODE=1 if OBS sends HEVC/AV1 (browsers need H.264 for HLS).
const TRANSCODE = process.env.STREAMSIM_TRANSCODE === '1';
// Web UI binds to localhost unless STREAMSIM_WEB_BIND=0.0.0.0 (mobile companion on home Wi-Fi).
const WEB_BIND = process.env.STREAMSIM_WEB_BIND || '127.0.0.1';
const crypto = require('crypto');
const os = require('os');
const CONTROL_TOKEN = crypto.randomBytes(12).toString('hex');
function lanIp() {
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const i of ifaces || []) if (i.family === 'IPv4' && !i.internal) return i.address;
  }
  return null;
}
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
// The desktop app points this at a writable folder; everyone else uses ./stream
const STREAM_DIR = process.env.STREAMSIM_DATA_DIR
  ? path.join(process.env.STREAMSIM_DATA_DIR, 'stream') : path.join(ROOT, 'stream');
fs.mkdirSync(STREAM_DIR, { recursive: true });

// ffmpeg is kept per user, outside the app folder, so updates never lose it
const TOOLS = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.streamsim'), 'StreamSim');
function findFfmpeg() {
  const candidates = [
    process.env.FFMPEG_PATH,
    path.join(TOOLS, 'ffmpeg.exe'),
    path.join(ROOT, 'tools', 'ffmpeg', 'bin', 'ffmpeg.exe'),
    path.join(ROOT, 'tools', 'ffmpeg.exe'),
    path.join(ROOT, 'tools', 'ffmpeg', 'bin', 'ffmpeg'),
    'ffmpeg',
  ].filter(Boolean);
  for (const c of candidates) {
    if (c === 'ffmpeg' || fs.existsSync(c)) return c;
  }
  return 'ffmpeg';
}
let FFMPEG = findFfmpeg();
/* Windows has no ffmpeg of its own. Fetch it in the background: only OBS needs
   it, so camera, screen and the demo work meanwhile. */
let fetching = false;
async function fetchFfmpeg() {
  if (fetching) return;
  fetching = true;
  const zip = path.join(TOOLS, 'ffmpeg.zip'), tmp = path.join(TOOLS, 'ffmpeg-tmp');
  try {
    console.log('[streamsim] Getting ffmpeg for OBS (one time, about 110 MB). Everything else works meanwhile.');
    ingestState = 'installing'; lastError = 'Getting ready for OBS…';
    fs.mkdirSync(TOOLS, { recursive: true });
    const res = await fetch('https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip');
    if (!res.ok) throw new Error('download answered ' + res.status);
    const total = Number(res.headers.get('content-length')) || 0;
    let got = 0;
    const out = fs.createWriteStream(zip);
    for await (const chunk of res.body) {
      got += chunk.length;
      if (total) lastError = `Getting ready for OBS… ${Math.floor(got / total * 100)}%`;
      if (!out.write(chunk)) await once(out, 'drain');
    }
    out.end(); await once(out, 'finish');
    fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
    const tar = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');
    await promisify(execFile)(tar, ['-xf', zip, '-C', tmp], { windowsHide: true });
    const exe = fs.readdirSync(tmp).map((d) => path.join(tmp, d, 'bin', 'ffmpeg.exe')).find((f) => fs.existsSync(f));
    if (!exe) throw new Error('ffmpeg.exe was not in the download');
    fs.renameSync(exe, path.join(TOOLS, 'ffmpeg.exe'));
    FFMPEG = findFfmpeg();
    console.log('[streamsim] Ready for OBS.');
    ingestState = 'waiting'; lastError = '';
    scheduleIngest(0);
  } catch (e) {
    ingestState = 'error';
    lastError = `Could not get ffmpeg, which OBS needs (${e.cause ? e.cause.code || e.message : e.message}). Trying again in a minute. The other sources still work.`;
    console.log('[streamsim] ' + lastError);
    scheduleIngest(60000);
  } finally {
    fetching = false;
    for (const f of [zip, tmp]) try { fs.rmSync(f, { recursive: true, force: true }); } catch {}
  }
}

let overlaySeq = 0;
const overlayEvents = [];
const overlayState = {}; // latest viewers + theme, for docks and phones that join late

let ingest = null;          // ffmpeg child process
let ingestState = 'waiting'; // waiting | live | error
let liveSince = null;
let lastError = '';

function cleanStreamDir() {
  try {
    for (const f of fs.readdirSync(STREAM_DIR)) {
      if (f.endsWith('.ts') || f.endsWith('.m3u8') || f === 'latest.jpg') {
        try { fs.unlinkSync(path.join(STREAM_DIR, f)); } catch {}
      }
    }
  } catch {}
}

let ingestStartedAt = 0;
let ingestTimer = null;
let ingestFailures = 0;
// One pending restart at a time. (A failed spawn emits both 'error' and 'close';
// scheduling from each of them doubled the number of ffmpeg launches every retry.)
function scheduleIngest(ms) {
  clearTimeout(ingestTimer);
  ingestTimer = setTimeout(startIngest, ms);
}
// ffmpeg 5.1 renamed the option that saves each frame as it comes
const everyFrame = () => {
  try {
    const m = /version n?(\d+)\.(\d+)/.exec(execFileSync(FFMPEG, ['-version'], { windowsHide: true, timeout: 10000 }).toString());
    if (m && +m[1] + +m[2] / 10 < 5.1) return ['-vsync', 'passthrough'];
  } catch {}
  return ['-fps_mode', 'passthrough'];
};
function startIngest() {
  cleanStreamDir();
  liveSince = null;
  ingestStartedAt = Date.now();
  const args = [
    '-hide_banner', '-loglevel', 'warning',
    // Chat only needs a look now and then. Decoding just the keyframes instead of
    // all 60 frames a second leaves the CPU to your game.
    ...(TRANSCODE ? [] : ['-skip_frame', 'nokey', '-threads', '1']),
    '-listen', '1', '-timeout', '15000000',
    '-i', `rtmp://${RTMP_BIND}:${RTMP_PORT}/live/stream`,
    // Preview: copy OBS's H.264/AAC straight into 1-second HLS segments
    '-map', '0:v:0', '-map', '0:a?',
    ...(TRANSCODE
      ? ['-c:v', 'libx264', '-preset', 'veryfast', '-vf', 'scale=-2:720', '-g', '30', '-c:a', 'aac']
      : ['-c:v', 'copy', '-c:a', 'copy']),
    '-f', 'hls', '-hls_time', '1', '-hls_list_size', '6',
    '-hls_flags', 'delete_segments+omit_endlist',
    '-hls_segment_filename', path.join(STREAM_DIR, 'seg%05d.ts'),
    path.join(STREAM_DIR, 'live.m3u8'),
    // What chat watches
    '-map', '0:v:0',
    ...(TRANSCODE ? ['-vf', 'fps=1/2,scale=1024:-2'] : ['-vf', 'scale=1024:-2', ...everyFrame()]),
    '-q:v', '5',
    '-update', '1', '-f', 'image2', path.join(STREAM_DIR, 'latest.jpg'),
  ];
  const child = spawn(FFMPEG, args, { windowsHide: true });
  ingest = child;
  let errText = '';
  let missing = false;
  child.stderr.on('data', (d) => {
    const t = d.toString();
    if (/error|invalid|failed|in use|denied/i.test(t)) errText = t.trim().slice(0, 300);
  });
  child.on('error', (e) => {
    missing = true;
    ingest = null;
    if (e.code === 'ENOENT' && process.platform === 'win32' && process.env.STREAMSIM_FETCH_FFMPEG !== '0') return fetchFfmpeg();
    ingestState = 'error';
    lastError = 'ffmpeg not found. OBS needs it; the other sources work without it. Install ffmpeg, then restart StreamSim.';
    if (!ingestFailures++) console.log('[streamsim] ' + lastError);
    ingest = null;
    scheduleIngest(30000);
  });
  child.on('close', () => {
    if (missing) return;
    ingest = null;
    const wasLive = ingestState === 'live';
    if (wasLive) console.log('[streamsim] OBS stream ended — waiting for the next one.');
    liveSince = null;
    if (!wasLive && Date.now() - ingestStartedAt < 3000) {
      // Died straight away: usually the RTMP port is taken. Say so and back off.
      ingestFailures++;
      ingestState = 'error';
      lastError = errText || `ffmpeg could not listen on port ${RTMP_PORT}. Is another program using it?`;
      if (ingestFailures === 1) console.log('[streamsim] ' + lastError);
      return scheduleIngest(Math.min(30000, 1500 * 2 ** ingestFailures));
    }
    ingestState = 'waiting';
    scheduleIngest(1500); // re-arm the listener for the next stream
  });
}

// "Live" = a fresh snapshot landed lately. OBS can leave 8 seconds between keyframes.
setInterval(() => {
  try {
    const st = fs.statSync(path.join(STREAM_DIR, 'latest.jpg'), { throwIfNoEntry: false }) || { mtimeMs: 0 };
    const fresh = ingest && st.mtimeMs > ingestStartedAt && Date.now() - st.mtimeMs < 12000;
    if (ingest && ingestState === 'error' && Date.now() - ingestStartedAt > 3000) {
      ingestState = 'waiting'; lastError = ''; ingestFailures = 0; // listener is healthy again
    }
    if (fresh && ingestState !== 'live') {
      ingestState = 'live';
      lastError = '';
      ingestFailures = 0;
      liveSince = Date.now();
      console.log('[streamsim] OBS stream is LIVE.');
    } else if (!fresh && ingestState === 'live') {
      ingestState = 'waiting';
      liveSince = null;
    }
  } catch {
    if (ingestState === 'live') { ingestState = 'waiting'; liveSince = null; }
  }
}, 1000);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.m3u8': 'application/vnd.apple.mpegurl', '.ts': 'video/mp2t', '.ico': 'image/x-icon',
  '.wasm': 'application/wasm', '.gz': 'application/gzip', '.gif': 'image/gif', '.woff2': 'font/woff2',
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(body);
}

/* ---------------- who may call what ----------------
   StreamSim has no login, so a random website open in the same browser must not
   be able to drive it, and phones on the Wi-Fi only get what the token allows. */
const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
// docker-compose publishes the port to localhost only, but inside the container
// requests arrive from the bridge IP. It sets this so they still count as local.
const TRUST_ALL = process.env.STREAMSIM_TRUST_NETWORK === '1';
const EXTRA_HOSTS = (process.env.STREAMSIM_ALLOWED_HOSTS || '').toLowerCase().split(',').map((h) => h.trim()).filter(Boolean);
function isLocal(req) { return TRUST_ALL || LOOPBACK.includes(req.socket.remoteAddress); }
// Names other than these could be a DNS-rebinding page posing as this server.
function hostAllowed(req) {
  let host;
  try { host = new URL('http://' + req.headers.host).hostname.toLowerCase(); } catch { return false; }
  return host === 'localhost' || /^[\d.]+$/.test(host) || host.startsWith('[') ||
    host === os.hostname().toLowerCase() || host.endsWith('.local') || EXTRA_HOSTS.includes(host);
}
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-page GETs, OBS, curl
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}
function tokenOk(token) {
  const a = Buffer.from(String(token || '')), b = Buffer.from(CONTROL_TOKEN);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function trusted(req) { return isLocal(req) || tokenOk(req.headers['x-streamsim-token']); }
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('request too large'), { code: 413 })); req.resume(); }
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function versionNewer(latest, current) {
  const a = String(latest).replace(/^v/, '').split('.').map(Number);
  const b = String(current).replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return false;
}

/* One-click self-update: download the latest GitHub release zip and
   extract it over this folder. Only ever from beef-yogurt/StreamSim,
   only via this local endpoint. Restart start.bat afterwards. */
async function selfUpdate() {
  if (fs.existsSync(path.join(ROOT, '.git'))) throw new Error('this is a git clone — run "git pull" instead');
  const relRes = await fetch('https://api.github.com/repos/beef-yogurt/StreamSim/releases/latest',
    { headers: { 'User-Agent': 'StreamSim' } });
  if (!relRes.ok) throw new Error('could not reach GitHub releases');
  const rel = await relRes.json();
  if (!versionNewer(rel.tag_name, VERSION)) return { updatedTo: 'v' + VERSION, upToDate: true };
  const asset = (rel.assets || []).find((a) => /^streamsim-v[\d.]+\.zip$/.test(a.name));
  if (!asset) throw new Error('no zip asset on latest release');
  const zipRes = await fetch(asset.browser_download_url, { headers: { 'User-Agent': 'StreamSim' } });
  if (!zipRes.ok) throw new Error('download failed');
  const buf = Buffer.from(await zipRes.arrayBuffer());
  const tmpZip = path.join(ROOT, '.update.zip');
  const tmpDir = path.join(ROOT, '.update-tmp');
  fs.writeFileSync(tmpZip, buf);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  const { execFileSync } = require('child_process');
  const psq = (v) => v.replace(/'/g, "''"); // folder names like O'Brien
  if (process.platform === 'win32') {
    execFileSync('powershell', ['-NoProfile', '-Command',
      `Expand-Archive -Force -LiteralPath '${psq(tmpZip)}' -DestinationPath '${psq(tmpDir)}'`], { timeout: 120000 });
  } else {
    try { execFileSync('unzip', ['-o', tmpZip, '-d', tmpDir], { timeout: 120000 }); }
    catch { execFileSync('python3', ['-m', 'zipfile', '-e', tmpZip, tmpDir], { timeout: 120000 }); }
  }
  const inner = path.join(tmpDir, 'StreamSim');
  const srcDir = fs.existsSync(inner) ? inner : tmpDir;
  fs.cpSync(srcDir, ROOT, { recursive: true, force: true });
  fs.rmSync(tmpZip, { force: true });
  fs.rmSync(tmpDir, { recursive: true, force: true });
  return { updatedTo: rel.tag_name, restart: true };
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => {
    if (e.code !== 413) console.error('[streamsim] request failed:', e.message);
    if (!res.headersSent) sendJson(res, e.code === 413 ? 413 : 500, { error: String(e.message || e) });
    else res.end();
  });
});

/* Kick changes its chat key now and then, so ask for the current one the way
   kick.com does. The built-in pair is only for when that fails. */
async function kickConnection() {
  try {
    const r = await fetch('https://web.kick.com/api/v1/realtime/connection', {
      method: 'POST',
      signal: AbortSignal.timeout(6000),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'StreamSim (local simulated audience)' },
      body: JSON.stringify({ client: { id: crypto.randomUUID(), type: 'web' }, capabilities: { accepted_providers: [{ provider: 'pusher' }] } }),
    });
    const body = await r.json();
    const found = ((body.data || body).connections || []).find((c) => c.provider === 'pusher');
    const { app_key: key, cluster } = (found && found.credentials) || {};
    if (/^\w{10,40}$/.test(key) && /^[\w-]{2,20}$/.test(cluster)) return { key, cluster, current: true };
  } catch {}
  return { key: '34bf7a0ff419a2a775b9', cluster: 'us2', current: false };
}

async function handle(req, res) {
  let url, p;
  try {
    url = new URL(req.url, 'http://localhost');
    p = decodeURIComponent(url.pathname);
  } catch { return sendJson(res, 400, { error: 'bad url' }); }
  if (!hostAllowed(req)) return sendJson(res, 403, { error: 'unknown host — add it to STREAMSIM_ALLOWED_HOSTS' });
  if (req.method !== 'GET' && req.method !== 'HEAD' && !sameOrigin(req)) {
    return sendJson(res, 403, { error: 'cross-site request blocked' });
  }

  if (p === '/api/status') {
    return sendJson(res, 200, {
      version: VERSION, ingest: ingestState, liveSince,
      rtmp: `rtmp://localhost:${RTMP_PORT}/live`, streamKey: 'stream', lastError,
      webBind: WEB_BIND, lanIp: lanIp(), webPort: WEB_PORT,
    });
  }

  if (p === '/api/control-token') {
    if (!isLocal(req)) return sendJson(res, 403, { error: 'local only' });
    return sendJson(res, 200, { token: CONTROL_TOKEN, lanIp: lanIp(), webPort: WEB_PORT, webBind: WEB_BIND });
  }

  if (p === '/api/self-update' && req.method === 'POST') {
    if (!isLocal(req)) return sendJson(res, 403, { error: 'local only' });
    try { return sendJson(res, 200, await selfUpdate()); }
    catch (e) { return sendJson(res, 500, { error: String(e.message || e) }); }
  }

  if (p === '/api/snapshot') {
    const file = path.join(STREAM_DIR, 'latest.jpg');
    try {
      const data = fs.readFileSync(file);
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' });
      return res.end(data);
    } catch { return sendJson(res, 404, { error: 'no frame yet' }); }
  }

  // Overlay relay: the main page posts chat/alert events here, the OBS
  // Browser Source (overlay.html) polls them. Needed because OBS runs its
  // own browser, so BroadcastChannel can't reach it.
  if (p === '/api/overlay/event' && req.method === 'POST') {
    let ev;
    try { ev = JSON.parse(await readBody(req, 20000)); } catch (e) { if (e.code) throw e; }
    if (!ev || typeof ev !== 'object' || typeof ev.type !== 'string') return sendJson(res, 400, { error: 'bad event' });
    if (ev.type === 'control' ? !tokenOk(ev.token) : !trusted(req)) {
      return sendJson(res, 403, { error: 'bad control token' });
    }
    delete ev.token;
    if (ev.type === 'viewers') overlayState.viewers = Number(ev.n) || 0;
    if (ev.type === 'theme') overlayState.theme = String(ev.theme);
    ev.id = ++overlaySeq;
    overlayEvents.push(ev);
    if (overlayEvents.length > 150) overlayEvents.shift();
    return sendJson(res, 200, { ok: true, id: ev.id });
  }
  if (p === '/api/overlay') {
    const since = parseInt(url.searchParams.get('since') || '0', 10) || 0;
    return sendJson(res, 200, { seq: overlaySeq, state: overlayState, events: overlayEvents.filter((e) => e.id > since) });
  }

  if (p === '/api/kick') {
    if (!trusted(req)) return sendJson(res, 403, { error: 'local only' });
    const channel = (url.searchParams.get('channel') || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!channel) return sendJson(res, 400, { error: 'channel required' });
    try {
      const r = await fetch('https://kick.com/api/v2/channels/' + channel, {
        headers: { 'User-Agent': 'StreamSim (local simulated audience)' },
      });
      if (!r.ok) return sendJson(res, 404, { error: 'Kick channel not found' });
      const data = await r.json();
      return sendJson(res, 200, { chatroomId: data.chatroom && data.chatroom.id, ...await kickConnection() });
    } catch (e) { return sendJson(res, 502, { error: String(e && e.message || e) }); }
  }

  // Optional AI brain proxy (OpenAI-compatible chat completions).
  if (p === '/api/ai' && req.method === 'POST') {
    // An open proxy would let anyone on the network spend your key or poke your LAN.
    if (!trusted(req)) return sendJson(res, 403, { error: 'local only' });
    const raw = await readBody(req, 8e6);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 60000);
    try {
      const { endpoint, apiKey, model, messages, maxTokens, reasoningEffort } = JSON.parse(raw);
      let target = String(endpoint || '').trim().replace(/\/+$/, '');
      if (!/^https?:\/\//.test(target)) throw new Error('endpoint must start with http:// or https://');
      if (!target.endsWith('/chat/completions')) target += '/chat/completions';
      const upstream = await fetch(target, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: 'Bearer ' + apiKey } : {}),
        },
        body: JSON.stringify({ model, messages, max_tokens: maxTokens || 500, temperature: 1, ...(reasoningEffort ? { reasoning_effort: reasoningEffort } : {}) }),
      });
      const text = await upstream.text();
      res.writeHead(upstream.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return res.end(text);
    } catch (e) {
      return sendJson(res, 502, { error: ctrl.signal.aborted ? 'AI endpoint took longer than 60s' : String(e && e.message || e) });
    } finally { clearTimeout(timer); }
  }

  // HLS preview segments
  if (p.startsWith('/stream/')) {
    const file = path.join(STREAM_DIR, path.basename(p));
    try {
      const data = fs.readFileSync(file);
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      return res.end(data);
    } catch { res.writeHead(404); return res.end('not found'); }
  }

  // Static UI
  const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
  const file = path.join(PUBLIC, rel);
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end('forbidden'); }
  try {
    const data = fs.readFileSync(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch { res.writeHead(404); res.end('not found'); }
}

/* start.bat sets STREAMSIM_OPEN: open the browser once the page is really up */
const OPEN = process.env.STREAMSIM_OPEN === '1';
function openBrowser(port) {
  if (!OPEN || process.platform !== 'win32') return;
  spawn('cmd', ['/c', 'start', '', `http://localhost:${port}`], { windowsHide: true, stdio: 'ignore' }).on('error', () => {});
}
server.on('error', async (e) => {
  if (e.code === 'EADDRINUSE' && OPEN) {
    // Started twice? Show the one that's running. Something else there? Use the next port.
    const running = await fetch(`http://127.0.0.1:${WEB_PORT}/api/status`, { signal: AbortSignal.timeout(2000) }).then((r) => r.json()).catch(() => null);
    if (running && running.version === VERSION) {
      console.log('[streamsim] StreamSim is already running. Opening it.');
      openBrowser(WEB_PORT);
      return setTimeout(() => process.exit(0), 1500);
    }
    if (WEB_PORT < 8800) {
      console.log(`[streamsim] Port ${WEB_PORT} is busy${running ? ` with an older StreamSim (${running.version}); close its window` : ''}. Trying ${WEB_PORT + 1}.`);
      WEB_PORT++;
      return server.listen(WEB_PORT, WEB_BIND);
    }
  }
  console.error(e.code === 'EADDRINUSE'
    ? `[streamsim] Port ${WEB_PORT} is already in use. Is StreamSim already running? Close it, or set STREAMSIM_WEB_PORT to another number.`
    : '[streamsim] ' + e.message);
  process.exit(1);
});

server.on('listening', () => {
  openBrowser(WEB_PORT);
  console.log(`[streamsim] v${VERSION} running`);
  console.log(`[streamsim] Open:  http://localhost:${WEB_PORT}`);
  if (WEB_BIND === '0.0.0.0' && lanIp()) console.log(`[streamsim] Mobile companion: http://${lanIp()}:${WEB_PORT}/mobile.html (token link in the app)`);
  console.log(`[streamsim] OBS:   Server rtmp://localhost:${RTMP_PORT}/live   Stream key: stream`);
  startIngest();
});

server.listen(WEB_PORT, WEB_BIND);

function shutdown() { try { ingest && ingest.kill(); } catch {} process.exit(0); }
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, shutdown);

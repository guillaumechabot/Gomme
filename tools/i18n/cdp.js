// Petit client du protocole de débogage de Chrome (CDP) par tube, sans dépendance.
// Lance Chrome sans fenêtre avec un profil jetable et charge l'extension non empaquetée.
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

async function launch({ headless = true } = {}) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gomme-l10n-'));
  const args = [
    `--user-data-dir=${profile}`, '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
    '--no-first-run', '--no-default-browser-check', '--disable-search-engine-choice-screen',
    '--window-size=1280,800', '--hide-scrollbars', '--force-device-scale-factor=1', '--lang=en-GB',
  ];
  if (headless) args.push('--headless=new');
  const proc = spawn(CHROME, args, { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const out = proc.stdio[3], inp = proc.stdio[4];
  let id = 0, buf = '';
  const pending = new Map(), listeners = [];
  inp.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const msg = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(`${msg.error.message} ${msg.error.data || ''}`)); else res(msg.result);
      } else listeners.forEach((fn) => fn(msg));
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const m = { id: ++id, method, params };
    if (sessionId) m.sessionId = sessionId;
    pending.set(m.id, { res, rej });
    out.write(JSON.stringify(m) + '\0');
  });
  const on = (fn) => listeners.push(fn);
  const close = async () => {
    try { await send('Browser.close'); } catch { /* déjà fermé */ }
    await new Promise((r) => setTimeout(r, 300));
    try { proc.kill(); } catch { /* idem */ }
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* profil jetable : tant pis s'il reste */ }
  };
  return { send, on, close, proc };
}

// Session sur une cible (onglet, service worker) ; eval(expr) renvoie la valeur (promesses attendues).
async function attach(cdp, targetId) {
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (method, params) => cdp.send(method, params, sessionId);
  const evaluate = async (expression) => {
    const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text);
    return r.result.value;
  };
  return { sessionId, send: s, eval: evaluate };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, ms = 8000, step = 100) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn().catch(() => null);
    if (v) return v;
    if (Date.now() > end) throw new Error('délai dépassé');
    await sleep(step);
  }
}

module.exports = { launch, attach, sleep, waitFor };

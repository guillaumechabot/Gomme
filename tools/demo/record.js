#!/usr/bin/env node
// Animations de la démo (WebP animé, 1002 × 454), une par langue, enregistrées depuis les scènes de la présentation :
// « select » = barre de sélection (étape 1), « export » = menu Exporter (étape 3).
// Capture en temps réel, aussi vite que Chrome le permet ; chaque image garde sa durée réelle (≥ 40 ms).
// Images identiques fusionnées, dernière image tenue 4 s, comme les animations d'origine.
// node tools/demo/record.js            → toutes les langues de content/
// node tools/demo/record.js de fr      → seulement celles-ci
// Résultat : tools/demo/images/<code>-select.webp et <code>-export.webp (lus par build.js).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { launch, attach, sleep, waitFor } = require('../i18n/cdp.js');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'images');
const W = 1002, H = 454, SCALE = 1.5; // zone de 668 × 303 autour de la boîte de scène (640 × 300), comme les animations d'origine
const CLIPS = [
  { name: 'select', step: 0, from: 450, to: 2700, hold: 4330 },
  { name: 'export', step: 2, from: 450, to: 3900, hold: 4000 },
];
const PAGE_CSS = '.wz{max-width:768px!important}.replay{display:none!important}';

async function run() {
  const want = process.argv.slice(2);
  const codes = (want.length ? want : fs.readdirSync(path.join(__dirname, 'content')).map((f) => f.replace(/\.json$/, ''))).sort();
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gomme-rec-'));
  const cdp = await launch();
  try {
    const { id } = await cdp.send('Extensions.loadUnpacked', { path: ROOT });
    const swT = await waitFor(async () => (await cdp.send('Target.getTargets')).targetInfos.find((t) => t.type === 'service_worker' && t.url.includes(id)));
    const w = await attach(cdp, swT.targetId);
    await sleep(600);
    for (const t of (await cdp.send('Target.getTargets')).targetInfos) if (t.type === 'page') await cdp.send('Target.closeTarget', { targetId: t.targetId }).catch(() => {});
    for (const code of codes) {
      await w.eval(`chrome.storage.sync.set({ 'lhe-settings': { v: 3, lang: '${code}' } })`);
      for (const clip of CLIPS) {
        const { targetId } = await cdp.send('Target.createTarget', { url: `chrome-extension://${id}/welcome.html` });
        const p = await attach(cdp, targetId);
        await p.send('Page.enable');
        await p.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
        await waitFor(() => p.eval('document.readyState === "complete" && !!document.querySelector("#dots button")'));
        await p.eval(`(() => { const st = document.createElement('style'); st.textContent = ${JSON.stringify(PAGE_CSS)}; document.head.append(st); })()`);
        await sleep(800);
        const r = await p.eval(`(() => { const b = document.querySelector('#stage .box').getBoundingClientRect(); return { x: b.x - 14, y: b.y + 20, width: ${W} / ${SCALE}, height: ${H} / ${SCALE} }; })()`);
        const dir = path.join(tmp, `${code}-${clip.name}`); fs.mkdirSync(dir);
        const t0 = Date.now();
        await p.eval(`document.querySelectorAll('#dots button')[${clip.step}].click()`);
        const times = [];
        let n = 0;
        while (Date.now() - t0 < clip.to) {
          const at = Date.now() - t0;
          const shot = await p.send('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: SCALE } });
          if (at >= clip.from) { fs.writeFileSync(path.join(dir, String(n++).padStart(4, '0') + '.png'), Buffer.from(shot.data, 'base64')); times.push(at); }
        }
        fs.writeFileSync(path.join(dir, 'times.json'), JSON.stringify(times));
        await cdp.send('Target.closeTarget', { targetId });
        // Assemblage : images identiques fusionnées, dernière tenue, WebP animé en boucle.
        execFileSync('python3', ['-c', `
import sys, glob, json
from PIL import Image, ImageChops
files = sorted(glob.glob(sys.argv[1] + '/*.png'))
times = json.load(open(sys.argv[1] + '/times.json'))
frames, durs = [], []
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((${W}, ${H}))
    d = max(40, (times[i + 1] - times[i]) if i + 1 < len(times) else 60)
    if frames and not ImageChops.difference(im, frames[-1]).getbbox(): durs[-1] += d
    else: frames.append(im); durs.append(d)
durs[-1] = ${clip.hold}
frames[0].save(sys.argv[2], save_all=True, append_images=frames[1:], duration=durs, loop=0, quality=82, method=6)
`, dir, path.join(OUT, `${code}-${clip.name}.webp`)]);
      }
      process.stdout.write(code + ' ');
    }
    process.stdout.write('\n');
  } finally {
    await cdp.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
run().catch((e) => { console.error(e); process.exit(1); });

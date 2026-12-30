#!/usr/bin/env node
// Visuels du Chrome Web Store (1280 × 800), une série par langue, à partir des vraies scènes de la présentation.
// Chaque scène de welcome.html est jouée jusqu'au bon instant ; sa boîte de 640 × 300 est capturée agrandie 1,8 fois (1152 × 540),
// puis posée sous le titre traduit (titles.json) sur le fond des visuels.
// node store/visuals/make.js            → toutes les langues de titles.json
// node store/visuals/make.js en de ar   → seulement celles-ci
// Résultat : store/screenshots/<code>/01-edit-compare.png, 02-review-panel.png, 03-one-file.png
const fs = require('fs');
const path = require('path');
const { launch, attach, sleep, waitFor } = require('../../tools/i18n/cdp.js');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'store/screenshots');
const TITLES = JSON.parse(fs.readFileSync(path.join(__dirname, 'titles.json'), 'utf8'));
const SCALE = 1.8, STAGE_W = 720; // boîte de scène 640 × 300 → 1152 × 540, carte de 1152 × 544
// Visuels : étape de la présentation (0 = première) et instant de la capture après le clic sur l'étape (ms).
// Les étapes de chaque scène sont dans welcome.js (lead 450 ms + 150 ms de transition).
const SHOTS = [
  { file: '01-edit-compare.png', step: 1, at: 3200 }, // changements en rouge et vert, curseur sur « Afficher les changements »
  { file: '02-review-panel.png', step: 2, at: 2050 }, // panneau Revue ouvert, avant la bulle
  { file: '03-one-file.png', step: 2, at: 4500 }, // menu Exporter ouvert
];
const PAGE_CSS = `.wz{max-width:${STAGE_W + 48}px!important}.replay{display:none!important}`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Visuel final : titre (Charter, ajusté à la largeur) et carte agrandie.
const composite = (title, img, lang, dir) => `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><meta charset="utf-8"><style>
html,body{margin:0;width:1280px;height:800px;background:#f3f1ec;overflow:hidden}
h1{position:absolute;left:64px;right:64px;top:62px;margin:0;text-align:center;font:400 40px/1.2 Charter,"Iowan Old Style",Georgia,serif;color:#1a1a1a;letter-spacing:-.005em;white-space:nowrap}
.card{position:absolute;left:64px;top:193px;width:1152px;height:544px;border-radius:22px;overflow:hidden;background:#fff;
box-shadow:0 0 0 1px rgba(0,0,0,.06),0 2px 6px rgba(0,0,0,.05),0 12px 40px rgba(0,0,0,.07)}
.card img{display:block;width:1152px;height:540px;margin-top:2px}
</style><h1>${esc(title)}</h1><div class="card"><img src="${img}"></div>
<script>const h=document.querySelector('h1');let s=40;while(h.scrollWidth>h.clientWidth&&s>26){s-=1;h.style.fontSize=s+'px';}</script>`;

async function run() {
  const want = process.argv.slice(2);
  const langs = (want.length ? want : Object.keys(TITLES)).filter((c) => TITLES[c]);
  const cdp = await launch();
  try {
    const { id } = await cdp.send('Extensions.loadUnpacked', { path: ROOT });
    const sw = await waitFor(async () => (await cdp.send('Target.getTargets')).targetInfos.find((t) => t.type === 'service_worker' && t.url.includes(id)));
    const w = await attach(cdp, sw.targetId);
    await sleep(600);
    for (const t of (await cdp.send('Target.getTargets')).targetInfos) if (t.type === 'page') await cdp.send('Target.closeTarget', { targetId: t.targetId }).catch(() => {});
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const p = await attach(cdp, targetId);
    await p.send('Page.enable');
    await p.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    for (const lang of langs) {
      await w.eval(`chrome.storage.sync.set({ 'lhe-settings': { v: 3, lang: '${lang}' } })`);
      const dir = lang === 'ar' ? 'rtl' : 'ltr';
      fs.mkdirSync(path.join(OUT, lang), { recursive: true });
      for (const s of SHOTS) {
        await p.send('Page.navigate', { url: `chrome-extension://${id}/welcome.html` });
        await waitFor(() => p.eval('document.readyState === "complete" && !!document.querySelector("#dots button")'));
        await p.eval(`(() => { const st = document.createElement('style'); st.textContent = ${JSON.stringify(PAGE_CSS)}; document.head.append(st); })()`);
        await sleep(900);
        await p.eval(`document.querySelectorAll('#dots button')[${s.step}].click()`);
        await sleep(s.at);
        const r = await p.eval(`(() => { const b = document.querySelector('#stage .box').getBoundingClientRect(); return { x: b.x, y: b.y + 20, width: b.width, height: b.height }; /* scène remontée de 20 px, comme les visuels d'origine */ })()`);
        const shot = await p.send('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: SCALE } });
        const html = composite(TITLES[lang][s.file], 'data:image/png;base64,' + shot.data, lang, dir);
        const tmp = path.join(require('os').tmpdir(), `gomme-visual-${lang}.html`);
        fs.writeFileSync(tmp, html);
        await p.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
        await p.send('Page.navigate', { url: 'file://' + tmp });
        await waitFor(() => p.eval('document.readyState === "complete" && document.querySelector("img").complete'));
        await sleep(150);
        const out = await p.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 } });
        fs.writeFileSync(path.join(OUT, lang, s.file), Buffer.from(out.data, 'base64'));
        await p.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
        fs.unlinkSync(tmp);
      }
      process.stdout.write(lang + ' ');
    }
    process.stdout.write('\n');
  } finally {
    await cdp.close();
  }
}
run().catch((e) => { console.error(e); process.exit(1); });

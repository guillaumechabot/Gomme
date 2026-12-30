#!/usr/bin/env node
// Test de mise en page des traductions : ouvre Gomme dans Chrome sans fenêtre, langue par langue, capture chaque écran
// et relève les textes coupés, qui débordent ou sortent de l'écran. Les problèmes déjà présents en anglais sont écartés.
// node tools/i18n/layout-test.js                 → français, anglais, pseudo-langues et toutes les langues traduites
// node tools/i18n/layout-test.js de ar qps-rtl   → seulement celles-ci (l'anglais sert toujours de référence)
// Résultat : tools/i18n/report/index.html (captures et liste des problèmes).
const fs = require('fs');
const path = require('path');
const { launch, attach, sleep, waitFor } = require('./cdp.js');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'report');
const DOC = path.join(ROOT, 'tools/i18n/fixture.html');
const W = 1280, H = 800, PANEL_W = 360;

const vm = require('vm');
const ctx = {}; ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8'), ctx);
const I18N = ctx.LHE_I18N;
const has = (c) => c === 'fr' || fs.existsSync(path.join(ROOT, `locales/${c}.json`));
const asked = process.argv.slice(2);
const LANGS = ['en', ...(asked.length ? asked : ['fr', ...[...I18N.LANGS, ...I18N.PSEUDO].map((l) => l.code)])]
  .filter((c, i, a) => a.indexOf(c) === i && has(c));

// Relevé dans la page : chaque élément visible qui porte du texte, et ce qui ne tient pas.
// root : 'doc' (page de l'extension) ou 'host' (Shadow DOM de l'éditeur).
const AUDIT = (root) => `(() => {
  const R = ${root === 'host' ? "document.getElementById('lhe-host').shadowRoot" : 'document'};
  const vw = innerWidth, vh = innerHeight, out = [];
  const sig = (el) => { const p = []; for (let e = el, i = 0; e && e.nodeType === 1 && i < 4; e = e.parentElement, i++) {
    let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; const c = [...e.classList].filter((x) => !/^(on|off|in|out|t|cur|sel|active|hide|show)$/.test(x)).slice(0, 2); if (c.length) s += '.' + c.join('.');
    for (const a of ['data-a', 'data-act', 'data-t', 'data-tab', 'data-r']) if (e.getAttribute(a)) s += '[' + a + '=' + e.getAttribute(a) + ']';
    p.unshift(s); } return p.join('>'); };
  for (const el of R.querySelectorAll('*')) {
    if (!el.checkVisibility || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (!text) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el);
    const range = document.createRange(); range.selectNodeContents(el); const tr = range.getBoundingClientRect();
    const short = text.replace(/\\s+/g, ' ').slice(0, 80);
    const clipX = cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1;
    const clipY = cs.overflowY !== 'visible' && el.scrollHeight > el.clientHeight + 2;
    if (clipX || clipY) out.push({ kind: cs.textOverflow === 'ellipsis' ? 'tronqué (…)' : 'coupé', sig: sig(el), text: short });
    else if (tr.width > r.width + 2 && cs.whiteSpace !== 'normal') out.push({ kind: 'déborde de sa boîte', sig: sig(el), text: short });
    // Texte coupé par un conteneur (carte, panneau) qui masque ce qui dépasse.
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const acs = getComputedStyle(a);
      if (acs.overflowX === 'visible' && acs.overflowY === 'visible') continue;
      const ar = a.getBoundingClientRect();
      if (tr.right > ar.right + 1 || tr.left < ar.left - 1) out.push({ kind: 'coupé par son conteneur', sig: sig(el), text: short });
      break;
    }
    // Pages qui défilent : seul le débordement horizontal compte ; l'éditeur (barres fixes) : aussi le bas de l'écran.
    if (tr.right > vw + 1 || tr.left < -1 || (${root === 'host'} && tr.bottom > vh + 1)) out.push({ kind: 'hors écran', sig: sig(el), text: short });
    // Bouton ou étiquette prévus sur une ligne, passés sur deux.
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25;
    if (/^(BUTTON|LABEL|A|KBD)$/.test(el.tagName) && cs.whiteSpace !== 'nowrap' && range.getClientRects().length > 1 && tr.height > lh * 1.6) out.push({ kind: 'sur deux lignes', sig: sig(el), text: short });
  }
  return out;
})()`;

async function newPage(cdp, url, { width = W, height = H, reduce = true } = {}) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const p = await attach(cdp, targetId);
  await p.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  if (reduce) await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await p.send('Page.enable');
  await p.send('Page.navigate', { url });
  await waitFor(() => p.eval('document.readyState === "complete"'));
  p.targetId = targetId;
  // Capture de toute la page (les réglages défilent), à la largeur de l'écran.
  p.shot = async (file) => {
    const h = await p.eval('Math.max(innerHeight, document.documentElement.scrollHeight)').catch(() => height);
    const s = await p.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: h > height, clip: { x: 0, y: 0, width, height: Math.min(h, 4000), scale: 1 } });
    fs.writeFileSync(file, Buffer.from(s.data, 'base64'));
  };
  p.close = () => cdp.send('Target.closeTarget', { targetId });
  return p;
}

async function run() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const cdp = await launch();
  const results = {}; // lang → état → issues
  try {
    const { id } = await cdp.send('Extensions.loadUnpacked', { path: ROOT });
    const sw = await waitFor(async () => (await cdp.send('Target.getTargets')).targetInfos.find((t) => t.type === 'service_worker' && t.url.includes(id)));
    const w = await attach(cdp, sw.targetId);
    const EXT = `chrome-extension://${id}/`;
    await sleep(800);
    // Onglets ouverts à l'installation (démo en ligne) : fermés.
    for (const t of (await cdp.send('Target.getTargets')).targetInfos) if (t.type === 'page') await cdp.send('Target.closeTarget', { targetId: t.targetId }).catch(() => {});

    for (const lang of LANGS) {
      process.stdout.write(`${lang} `);
      const dir = path.join(OUT, lang);
      fs.mkdirSync(dir, { recursive: true });
      const res = results[lang] = {};
      await w.eval(`chrome.storage.sync.set({ 'lhe-settings': { v: 3, lang: '${lang}' }, 'lhe-author': 'Camille' })`);
      const take = async (p, state, root) => { await sleep(350); await p.shot(path.join(dir, state + '.png')); res[state] = await p.eval(AUDIT(root)).catch((e) => [{ kind: 'erreur', sig: '', text: e.message }]); };

      // — Éditeur, sur un document local
      {
        const p = await newPage(cdp, 'file://' + DOC);
        await sleep(600);
        await w.eval(`chrome.tabs.query({}).then((ts) => Promise.all(ts.map((t) => chrome.tabs.sendMessage(t.id, { type: 'lhe-toggle' }).catch(() => null))))`);
        await waitFor(() => p.eval(`!!(document.getElementById('lhe-host') && document.getElementById('lhe-host').shadowRoot.querySelector('[data-act="export"]'))`));
        const H_ = "document.getElementById('lhe-host').shadowRoot";
        await take(p, 'editeur-barre', 'host');
        await p.eval(`${H_}.querySelector('[data-act="review"]').click()`);
        await take(p, 'editeur-revue', 'host');
        await p.eval(`${H_}.querySelector('[data-act="review"]').click()`);
        await p.eval(`${H_}.querySelector('[data-act="export"]').click()`);
        await take(p, 'editeur-exporter', 'host');
        await p.eval(`${H_}.querySelector('[data-act="export"]').click()`);
        // Barre de sélection, ouverte au clavier sur un mot du premier paragraphe, puis son menu Plus.
        await p.eval(`(() => { const t = document.querySelector('main p, p').firstChild; const r = document.createRange(); r.setStart(t, 0); r.setEnd(t, 9); getSelection().removeAllRanges(); getSelection().addRange(r); })()`);
        const key = (k, code, mods = 0) => p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, modifiers: mods, windowsVirtualKeyCode: k.length === 1 ? k.toUpperCase().charCodeAt(0) : { ArrowLeft: 37, ArrowDown: 40 }[k] })
          .then(() => p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, modifiers: mods }));
        await key('k', 'KeyK', 4 | 8); // ⌘⇧K
        await take(p, 'editeur-selection', 'host');
        await key('ArrowLeft', 'ArrowLeft'); // dernière action : Plus (⋯)
        await key('ArrowDown', 'ArrowDown');
        await take(p, 'editeur-selection-plus', 'host');
        await p.close();
      }
      // — Réglages, onglet par onglet
      {
        const p = await newPage(cdp, EXT + 'options.html');
        await sleep(500);
        for (const tab of ['general', 'bar', 'author', 'raccourcis']) {
          await p.eval(`document.querySelector('.tabs [data-tab="${tab}"]').click()`);
          await take(p, 'reglages-' + tab, 'doc');
        }
        await p.close();
      }
      // — Présentation, étape par étape
      {
        const p = await newPage(cdp, EXT + 'welcome.html');
        await sleep(600);
        for (let i = 1; i <= 8; i++) {
          await take(p, 'presentation-' + i, 'doc');
          if (i < 8) await p.eval(`document.getElementById('next').click()`), await sleep(400);
        }
        await p.close();
      }
      // — Panneau latéral (sans document : état vide), à sa largeur habituelle
      {
        const p = await newPage(cdp, EXT + 'sidepanel.html', { width: PANEL_W });
        await sleep(500);
        await take(p, 'panneau-vide', 'doc');
        await p.close();
      }
    }
    process.stdout.write('\n');
  } finally {
    await cdp.close();
  }
  report(results);
}

// Rapport : un tableau langue × écran (nouveaux problèmes par rapport à l'anglais), puis le détail.
function report(results) {
  const states = Object.keys(results.en || {});
  // Comparaison avec l'anglais par signature, en comptant : un problème de plus au même endroit reste signalé.
  const key = (i) => i.kind + '|' + i.sig;
  const fresh = (lang, s) => {
    const list = results[lang][s] || [];
    if (lang === 'en') return list;
    const left = new Map();
    for (const i of results.en[s] || []) left.set(key(i), (left.get(key(i)) || 0) + 1);
    return list.filter((i) => { const n = left.get(key(i)) || 0; if (n) { left.set(key(i), n - 1); return false; } return true; });
  };
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const name = (c) => { const l = [...I18N.LANGS, ...I18N.PSEUDO].find((x) => x.code === c); return l ? l.name : c; };
  let h = `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Gomme · test de mise en page</title>
<style>body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#222}table{border-collapse:collapse}td,th{border:1px solid #ddd;padding:4px 8px;text-align:center}
th{background:#f6f6f6;position:sticky;top:0}td.ok{color:#2a7a3b}td.ko{background:#fde8e8;font-weight:600}td a{color:inherit}h2{margin-top:32px}
.shots{display:flex;flex-wrap:wrap;gap:12px}.shots figure{margin:0;width:320px}.shots img{width:320px;border:1px solid #ccc}figcaption{font-size:12px;color:#555}
ul{margin:4px 0 12px}code{font-size:12px;color:#666}</style>
<h1>Gomme · test de mise en page des langues</h1>
<p>${new Date().toLocaleString('fr-FR')}. Chiffre : problèmes absents de l'anglais (texte coupé, débordant, hors écran ou passé sur deux lignes). Cliquer pour voir la capture.</p>
<table><tr><th>Écran</th>${Object.keys(results).map((l) => `<th title="${esc(name(l))}">${l}</th>`).join('')}</tr>`;
  for (const s of states) {
    h += `<tr><th style="text-align:left">${s}</th>`;
    for (const l of Object.keys(results)) { const n = fresh(l, s).length; h += `<td class="${l === 'en' ? '' : n ? 'ko' : 'ok'}"><a href="${l}/${s}.png">${l === 'en' ? 'réf.' : n || '✓'}</a></td>`; }
    h += '</tr>';
  }
  h += '</table>';
  for (const l of Object.keys(results)) {
    h += `<h2 id="${l}">${l} · ${esc(name(l))}</h2>`;
    for (const s of states) {
      const list = fresh(l, s);
      if (!list.length || l === 'en') continue;
      h += `<p><b>${s}</b> — <a href="${l}/${s}.png">capture</a></p><ul>${list.map((i) => `<li>${esc(i.kind)} : « ${esc(i.text)} » <code>${esc(i.sig)}</code></li>`).join('')}</ul>`;
    }
    h += `<div class="shots">${states.map((s) => `<figure><a href="${l}/${s}.png"><img loading="lazy" src="${l}/${s}.png" alt=""></a><figcaption>${s}</figcaption></figure>`).join('')}</div>`;
  }
  fs.writeFileSync(path.join(OUT, 'index.html'), h);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
  console.log('Rapport : ' + path.join(OUT, 'index.html'));
  for (const l of Object.keys(results)) if (l !== 'en') console.log(`${l.padEnd(8)} ${states.reduce((n, s) => n + fresh(l, s).length, 0)} problème(s)`);
}

run().catch((e) => { console.error(e); process.exit(1); });

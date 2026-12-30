#!/usr/bin/env node
// Démo en ligne (docs/demo/), une par langue, générée par Gomme lui-même.
// 1. template.html (document de travail : texte, ancres de commentaires, version d'origine) est rempli avec
//    content/<code>.json : version corrigée dans le document, version d'origine (avec ses fautes) dans le JSON
//    de revue, deux commentaires, schéma, pied de page. Les animations images/<code>-select.webp et -export.webp
//    remplacent les anglaises quand elles existent.
// 2. Gomme ouvre ce document dans Chrome sans fenêtre, réglé sur la langue, et exporte une « version à relire »
//    au nom de Guillaume : bandeau, changements rouge et vert et commentaires sont ceux d'un vrai export.
// node tools/demo/build.js            → toutes les langues de content/
// node tools/demo/build.js de fr      → seulement celles-ci
// Résultat : docs/demo/<code>/index.html ; l'anglais aussi dans docs/demo/index.html (adresse historique).
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { launch, attach, sleep, waitFor } = require('../i18n/cdp.js');

const ROOT = path.resolve(__dirname, '../..');
const HERE = __dirname;
const OUT = path.join(ROOT, 'docs/demo');
const AUTHOR = 'Guillaume', AUTHOR_ID = 'G7Q2'; // l'auteur de la démo d'origine : Gomme compare à sa version d'origine
const RTL = new Set(['ar']);
// Sélecteur de langue du pied de page : les langues qui ont une démo, chacune dans sa propre langue (ordre de i18n.js).
const I18N = (() => { const ctx = {}; ctx.globalThis = ctx; require('vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8'), ctx); return ctx.LHE_I18N; })();
const demoLangs = () => I18N.LANGS.filter((l) => fs.existsSync(path.join(HERE, 'content', l.code + '.json'))).map((l) => [l.code, l.name]);
const langLabel = (code) => { if (code === 'fr') return 'Langue'; try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', code + '.json'), 'utf8'))['Langue'] || 'Language'; } catch { return 'Language'; } };

// Remplit le gabarit dans la page (mêmes règles que Gomme pour le texte des blocs et l'empreinte des images).
const FILL = (c, code, imgs, langs, label) => `(() => {
  const c = ${JSON.stringify(c)}, imgs = ${JSON.stringify(imgs)}, langs = ${JSON.stringify(langs)}, label = ${JSON.stringify(label)}, code = ${JSON.stringify(code)};
  document.documentElement.lang = ${JSON.stringify(code)};
  document.documentElement.dir = ${JSON.stringify(RTL.has(code) ? 'rtl' : 'ltr')};
  document.title = c.title;
  const B = (id) => document.querySelector('[data-lhe-b="' + id + '"]');
  const anchors = (s) => s.replace(/\\[\\[1\\]\\]/g, '<span class="lhe-c" data-lhe-c="my4lg0pq0pon">').replace(/\\[\\[2\\]\\]/g, '<span class="lhe-c" data-lhe-c="my4lg208nde7">').replace(/\\[\\[\\/[12]\\]\\]/g, '</span>');
  const plain = (s) => s.replace(/\\[\\[\\/?[12]\\]\\]/g, '');
  document.querySelector('.kicker > span').innerHTML = '<strong></strong>' + c.kicker_text;
  document.querySelector('.kicker strong').textContent = c.kicker_strong;
  B('6p2v6s').textContent = c.h1_new;
  B('5dk680').innerHTML = anchors(c.p1_new);
  B('xo9m5c').innerHTML = anchors(c.p2_new);
  B('c51ta4').textContent = c.h2_edit;
  B('497hg8').innerHTML = c.p_edit;
  B('m5dz4v').alt = c.alt_select;
  B('onx4kh').textContent = c.h2_send;
  B('dzzv98').innerHTML = c.li_review;
  B('kjq3rv').innerHTML = c.li_clean;
  B('fg2lfx').textContent = c.p_send;
  B('cd75y9').alt = c.alt_export;
  B('8a2acw').textContent = c.h2_flow;
  const svg = document.querySelector('.flow-svg');
  svg.setAttribute('aria-label', c.flow_aria);
  const tx = svg.querySelectorAll('text.tx'), sub = svg.querySelectorAll('text.sub');
  c.flow.forEach(([a, b], i) => { tx[i].textContent = a; sub[i].textContent = b; });
  // Cases du schéma à la largeur de leur texte, puis cases et flèches replacées ; le schéma garde sa largeur à l'écran
  // (viewBox élargi : tout se réduit un peu en proportion si le texte est long).
  const rects = [...svg.querySelectorAll('rect')], lines = [...svg.querySelectorAll('line')], heads = [...svg.querySelectorAll('polyline')];
  let x = 2;
  rects.forEach((r, i) => {
    const need = Math.max(tx[i].getComputedTextLength(), sub[i].getComputedTextLength()) + 16;
    const w = Math.max(r.width.baseVal.value, Math.ceil(need));
    r.setAttribute('x', x); r.setAttribute('width', w);
    tx[i].setAttribute('x', x + w / 2); sub[i].setAttribute('x', x + w / 2);
    x += w;
    if (lines[i]) {
      lines[i].setAttribute('x1', x + 4); lines[i].setAttribute('x2', x + 20);
      heads[i].setAttribute('points', (x + 16) + ',32 ' + (x + 20) + ',36 ' + (x + 16) + ',40');
      x += 24;
    }
  });
  svg.setAttribute('viewBox', '0 0 ' + Math.max(620, x + 2) + ' 76');
  B('yr41k3').textContent = c.h2_words;
  B('4a039j').textContent = c.p_words;
  document.querySelector('footer .links a').textContent = c.footer_guide;
  // Sélecteur de langue : une démo par langue (l'anglaise à l'adresse historique /demo/).
  const sel = document.createElement('select');
  sel.className = 'lang-select';
  sel.setAttribute('aria-label', label);
  sel.setAttribute('onchange', 'location.href = this.value');
  for (const [lc, name] of langs) {
    const o = document.createElement('option');
    o.value = lc === 'en' ? '/Gomme/demo/' : '/Gomme/demo/' + lc + '/';
    o.lang = lc;
    o.textContent = name;
    if (lc === code) o.setAttribute('selected', '');
    sel.append(o);
  }
  // À gauche du pied de page, à la place de l'ancien slogan ; guide et GitHub restent à droite.
  document.querySelector('footer > span').replaceWith(sel);
  const css = document.createElement('style');
  css.textContent = 'footer .lang-select{font:inherit;color:inherit;background:transparent;border:1px solid var(--line);border-radius:6px;padding:3px 24px 3px 8px;cursor:pointer}';
  document.head.append(css);
  if (imgs.select) B('m5dz4v').src = imgs.select;
  if (imgs.export) B('cd75y9').src = imgs.export;
  // Texte et empreinte d'un bloc, comme content.js (textOf, imgSig).
  const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
  const textOf = (el) => el.textContent.replace(/\\s+/g, ' ').trim();
  const sig = (img) => { const src = img.getAttribute('data-lhe-src') || img.getAttribute('src') || ''; return src.length + ':' + fnv(src); };
  const info = (el) => { const imgs = el.tagName === 'IMG' ? [el] : [...el.querySelectorAll('img')]; const img = imgs.map(sig).join(','); return { tag: el.tagName.toLowerCase(), txt: el.tagName === 'IMG' ? '' : textOf(el), ...(img ? { img } : {}) }; };
  // Revue : seule la version d'origine est gardée (l'export crée la version corrigée, comme pour la démo d'origine).
  const s = document.getElementById('lhe-review');
  const d = JSON.parse(s.textContent);
  const orig = d.snaps.find((x) => x.o);
  const OLD = { '6p2v6s': c.h1_old, '5dk680': c.p1_old, 'xo9m5c': c.p2_old };
  orig.blocks = orig.blocks.map((b) => { const el = B(b.id); const now = info(el); return { id: b.id, ...now, ...(OLD[b.id] ? { txt: plain(OLD[b.id]).replace(/\\s+/g, ' ').trim() } : {}) }; });
  d.snaps = [orig];
  const a1 = document.querySelector('[data-lhe-c="my4lg0pq0pon"]'), a2 = document.querySelector('[data-lhe-c="my4lg208nde7"]');
  d.threads[0].quote = textOf(a1); d.threads[0].msgs[0].txt = c.comment1;
  d.threads[1].quote = textOf(a2); d.threads[1].msgs[0].txt = c.comment2;
  s.textContent = JSON.stringify(d).replace(/</g, '\\\\u003c');
  // Le gabarit s'ouvre en fichier local : l'extension s'y est chargée d'elle-même. Son interface ne fait pas partie du document.
  document.querySelectorAll('#lhe-host, #lhe-edit-css').forEach((el) => el.remove());
  return '<!DOCTYPE html>\\n' + document.documentElement.outerHTML;
})()`;

async function run() {
  const want = process.argv.slice(2);
  const codes = (want.length ? want : fs.readdirSync(path.join(HERE, 'content')).map((f) => f.replace(/\.json$/, ''))).sort();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gomme-demo-'));
  const dl = path.join(tmp, 'dl'); fs.mkdirSync(dl);
  // Copie de l'extension avec accès à l'adresse locale de test (l'extension publiée n'a pas cette autorisation).
  const ext = path.join(tmp, 'ext');
  fs.cpSync(ROOT, ext, { recursive: true, filter: (p) => !/\/(\.git|docs|store|tools|node_modules)(\/|$)/.test(p.slice(ROOT.length)) });
  const man = JSON.parse(fs.readFileSync(path.join(ext, 'manifest.json'), 'utf8'));
  man.host_permissions = ['http://127.0.0.1/*'];
  fs.writeFileSync(path.join(ext, 'manifest.json'), JSON.stringify(man, null, 2));
  const server = http.createServer((req, res) => {
    const f = path.join(tmp, path.basename(decodeURIComponent(req.url.split('?')[0])));
    if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(fs.readFileSync(f));
  });
  await new Promise((r) => server.listen(8766, '127.0.0.1', r));
  const cdp = await launch();
  try {
    const { id } = await cdp.send('Extensions.loadUnpacked', { path: ext });
    const swT = await waitFor(async () => (await cdp.send('Target.getTargets')).targetInfos.find((t) => t.type === 'service_worker' && t.url.includes(id)));
    const w = await attach(cdp, swT.targetId);
    await sleep(600);
    for (const t of (await cdp.send('Target.getTargets')).targetInfos) if (t.type === 'page') await cdp.send('Target.closeTarget', { targetId: t.targetId }).catch(() => {});
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl, eventsEnabled: true });
    const done = new Map();
    cdp.on((m) => { if (m.method === 'Browser.downloadProgress' && m.params.state === 'completed') done.set(m.params.guid, true); if (m.method === 'Browser.downloadWillBegin') done.set(m.params.guid, m.params.suggestedFilename); });
    for (const code of codes) {
      const c = JSON.parse(fs.readFileSync(path.join(HERE, 'content', code + '.json'), 'utf8'));
      const imgs = {};
      for (const k of ['select', 'export']) { const f = path.join(HERE, 'images', `${code}-${k}.webp`); if (fs.existsSync(f)) imgs[k] = 'data:image/webp;base64,' + fs.readFileSync(f).toString('base64'); }
      // 1. Document de travail dans la langue
      const { targetId: t0 } = await cdp.send('Target.createTarget', { url: 'file://' + path.join(HERE, 'template.html') });
      const p0 = await attach(cdp, t0);
      await waitFor(() => p0.eval('location.protocol === "file:" && document.readyState === "complete" && !!document.querySelector(".kicker")'));
      fs.writeFileSync(path.join(tmp, code + '.html'), await p0.eval(FILL(c, code, imgs, demoLangs(), langLabel(code))));
      await cdp.send('Target.closeTarget', { targetId: t0 });
      // 2. Export par Gomme, dans la langue, au nom de l'auteur d'origine
      await w.eval(`chrome.storage.sync.set({ 'lhe-settings': { v: 3, lang: '${code}' }, 'lhe-author': '${AUTHOR}', 'lhe-author-id': '${AUTHOR_ID}' })`);
      const { targetId } = await cdp.send('Target.createTarget', { url: `http://127.0.0.1:8766/${code}.html` });
      const p = await attach(cdp, targetId);
      await waitFor(() => p.eval('location.port === "8766" && document.readyState === "complete"'));
      if (process.env.DEMO_DEBUG) console.log('avant injection :', await p.eval(`document.querySelectorAll('#lhe-host').length`));
      await w.eval(`chrome.tabs.query({}).then(async (ts) => { const t = ts.find((x) => (x.url || '').includes('127.0.0.1:8766/${code}.html')); await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['i18n.js', 'settings.js', 'content.js'] }); await new Promise((r) => setTimeout(r, 500)); return chrome.tabs.sendMessage(t.id, { type: 'lhe-toggle' }); })`);
      if (process.env.DEMO_DEBUG) console.log('après activation :', await p.eval(`[...document.querySelectorAll('#lhe-host')].map((h) => !!h.shadowRoot)`));
      const H = "[...document.querySelectorAll('#lhe-host')].find((h) => h.shadowRoot).shadowRoot";
      const ready = await waitFor(() => p.eval(`!![...document.querySelectorAll('#lhe-host')].find((h) => h.shadowRoot && h.shadowRoot.querySelector('[data-act="export"]'))`)).catch(() => false);
      if (!ready) throw new Error('Gomme ne s’est pas activé sur la démo ' + code + ' : ' + await p.eval(`JSON.stringify({ hosts: document.querySelectorAll('#lhe-host').length, html: (document.getElementById('lhe-host') || {}).outerHTML?.slice(0, 200), shadow: !!(document.getElementById('lhe-host') || {}).shadowRoot, ce: document.body.contentEditable })`) + ' / ' + await w.eval(`chrome.tabs.query({}).then((ts) => JSON.stringify(ts.map((t) => t.url)))`));
      await sleep(800);
      const before = new Set(fs.readdirSync(dl));
      done.clear();
      await p.eval(`${H}.querySelector('[data-act="export"]').click()`);
      await sleep(300);
      await p.eval(`${H}.querySelector('[data-x="review"]').click()`);
      await waitFor(() => Promise.resolve([...done.values()].includes(true)), 15000);
      await sleep(300);
      const file = fs.readdirSync(dl).find((f) => !before.has(f) && !f.endsWith('.crdownload'));
      if (!file) throw new Error('aucun export pour ' + code);
      const dest = path.join(OUT, code, 'index.html');
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      // L'export ajoute <base href="http://127.0.0.1:8766/…"> (adresse du serveur de génération) :
      // en ligne, les liens du sélecteur de langue partiraient vers 127.0.0.1. On le retire.
      const html = fs.readFileSync(path.join(dl, file), 'utf8').replace(/<base href="http:\/\/127\.0\.0\.1:8766\/[^"]*">\n?/, '');
      if (html.includes('127.0.0.1')) throw new Error('adresse locale restante dans la démo ' + code);
      fs.writeFileSync(dest, html);
      if (code === 'en') fs.writeFileSync(path.join(OUT, 'index.html'), html);
      await cdp.send('Target.closeTarget', { targetId });
      process.stdout.write(code + ' ');
    }
    process.stdout.write('\n');
  } finally {
    await cdp.close();
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
run().catch((e) => { console.error(e); process.exit(1); });

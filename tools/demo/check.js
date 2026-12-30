#!/usr/bin/env node
// Contrôle des contenus de la démo (tools/demo/content/<code>.json) par rapport à l'anglais.
// node tools/demo/check.js [dossier] [codes…]  (dossier par défaut : tools/demo/content)
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const dir = args[0] && fs.existsSync(args[0]) && fs.statSync(args[0]).isDirectory() ? args.shift() : path.join(__dirname, 'content');
const en = JSON.parse(fs.readFileSync(path.join(__dirname, 'content/en.json'), 'utf8'));
const codes = args.length ? args : fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
let bad = 0;
const tags = (s) => (String(s).match(/<\/?(code|kbd|strong)>/g) || []).join('');
for (const code of codes) {
  const c = JSON.parse(fs.readFileSync(path.join(dir, code + '.json'), 'utf8'));
  const err = [];
  for (const k of Object.keys(en)) if (!(k in c)) err.push('clé manquante : ' + k);
  for (const k of Object.keys(c)) if (!(k in en)) err.push('clé en trop : ' + k);
  const one = (s, m) => (String(s).split(m).length - 1);
  if (one(c.p1_new, '[[1]]') !== 1 || one(c.p1_new, '[[/1]]') !== 1) err.push('p1_new : ancre [[1]]…[[/1]] absente ou en double');
  if (one(c.p2_new, '[[2]]') !== 1 || one(c.p2_new, '[[/2]]') !== 1) err.push('p2_new : ancre [[2]]…[[/2]] absente ou en double');
  for (const k of ['p1_old', 'p2_old', 'h1_old']) if (/\[\[/.test(c[k] || '')) err.push(k + ' : pas d’ancre dans l’ancienne version');
  for (const k of ['kicker_text', 'p_edit', 'li_review', 'li_clean']) if (tags(c[k]) !== tags(en[k])) err.push(k + ' : balises différentes de l’anglais (' + tags(en[k]) + ')');
  if (!String(c.kicker_text).includes('<kbd>⌥⇧G</kbd>')) err.push('kicker_text : <kbd>⌥⇧G</kbd> manquant');
  if (!String(c.p_edit).includes('<code>.html</code>')) err.push('p_edit : <code>.html</code> manquant');
  if (!Array.isArray(c.flow) || c.flow.length !== 5 || c.flow.some((x) => !Array.isArray(x) || x.length !== 2 || !x[0] || !x[1])) err.push('flow : 5 paires [libellé, sous-titre] attendues');
  for (const k of ['h1', 'p1', 'p2']) if (c[k + '_old'] === String(c[k + '_new']).replace(/\[\[\/?\d\]\]/g, '')) err.push(k + ' : ancienne et nouvelle versions identiques');
  for (const [k, v] of Object.entries(c)) if (typeof v === 'string' && (/\s$|^\s/.test(v) || v.includes('[?]'))) err.push(k + ' : espace en bord ou marqueur [?]');
  bad += err.length;
  console.log(`${err.length ? '✗' : '✓'} ${code}${err.length ? '\n  ' + err.join('\n  ') : ''}`);
}
process.exit(bad ? 1 : 0);

#!/usr/bin/env node
// Liste tous les textes de l'interface (source française) et écrit locales/_source.json :
// la clé, l'anglais de référence, où le texte apparaît, ses {variables} et, pour les pluriels, la forme jumelle.
// À relancer après chaque changement de texte dans le code : node tools/i18n/extract.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const entries = new Map(); // clé → { where:Set, plural }
const add = (key, where, extra = {}) => {
  if (typeof key !== 'string' || !key.trim()) return;
  const e = entries.get(key) || { where: new Set() };
  e.where.add(where);
  Object.assign(e, extra);
  entries.set(key, e);
};

// Chaîne JS littérale ('…', "…" ou `…` sans ${}) → sa valeur.
const LIT = String.raw`('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|` + '`(?:[^`\\\\$]|\\\\.)*`)';
const value = (lit) => vm.runInNewContext(lit);
const lineOf = (src, i) => src.slice(0, i).split('\n').length;

// 1. Appels t('…') et tn(n, 'singulier', 'pluriel') dans l'éditeur ; L.t('…') dans les pages de l'extension
// (où t('clé') lit la table T, traitée plus bas). Les lignes de commentaire sont ignorées.
const isComment = (src, i) => /^\s*(\/\/|\*)/.test(src.slice(src.lastIndexOf('\n', i) + 1, i));
for (const [f, pre] of [['content.js', '(?:L\\.)?'], ['options.js', 'L\\.'], ['sidepanel.js', 'L\\.'], ['welcome.js', 'L\\.']]) {
  const src = read(f);
  const reT = new RegExp(String.raw`(?<![\w.])` + pre + String.raw`t\(\s*` + LIT, 'g');
  for (const m of src.matchAll(reT)) if (!isComment(src, m.index)) add(value(m[1]), `${f}:${lineOf(src, m.index)}`);
  const reN = new RegExp(String.raw`(?<![\w.])` + pre + String.raw`tn\([^,]+,\s*` + LIT + String.raw`,\s*` + LIT, 'g');
  for (const m of src.matchAll(reN)) {
    if (isComment(src, m.index)) continue;
    const one = value(m[1]), other = value(m[2]), where = `${f}:${lineOf(src, m.index)}`;
    add(one, where, { plural: 'one', pair: other });
    add(other, where, { plural: 'other', pair: one });
  }
}

// 2. Tables de textes (T.fr) des réglages, du panneau latéral et de la présentation.
for (const f of ['options.js', 'sidepanel.js', 'welcome.js']) {
  const src = read(f);
  const m = src.match(/\nconst T = (\{[\s\S]*?\n\});/);
  if (!m) throw new Error(`table T introuvable dans ${f}`);
  const T = vm.runInNewContext('(' + m[1] + ')', { SAVE: '{save}' });
  for (const [k, v] of Object.entries(T.fr)) [].concat(v).forEach((x) => add(x, `${f}:T.${k}`));
}

// 3. Réglages partagés : actions, raccourcis, consignes, libellés.
{
  const ctx = { navigator: { language: 'fr', platform: 'MacIntel' } };
  ctx.globalThis = ctx;
  vm.runInNewContext(read('settings.js'), ctx);
  const S = ctx.LHE_SETTINGS;
  for (const a of S.ACTIONS) add(a.fr, `settings.js:ACTIONS.${a.id}`);
  for (const sec of S.SHORTCUTS) {
    add(sec.fr, `settings.js:SHORTCUTS.${sec.id}`);
    for (const it of sec.items) { add(it.fr, `settings.js:SHORTCUTS.${sec.id}`); if (typeof it.keys === 'object') add(it.keys.fr, `settings.js:SHORTCUTS.${sec.id}`); }
  }
  S.PROMPTS.forEach((p) => add(p, 'settings.js:PROMPTS'));
  for (const k of ['ENGINES', 'AI']) for (const e of Object.values(S[k])) if (typeof e.label === 'object') add(e.label.fr, `settings.js:${k}`);
}

// Anglais de référence et notes pour la traduction.
const en = JSON.parse(read('locales/en.json'));
const NOTES = JSON.parse(read('tools/i18n/notes.json'));
const out = [...entries].sort((a, b) => a[0].localeCompare(b[0], 'fr')).map(([key, e]) => ({
  key,
  en: en[key] ?? null,
  where: [...e.where].sort(),
  vars: [...new Set([...key.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))],
  ...(e.plural ? { plural: e.plural, pair: e.pair } : {}),
  ...(NOTES[key] ? { note: NOTES[key] } : {}),
}));
fs.writeFileSync(path.join(ROOT, 'locales/_source.json'), JSON.stringify(out, null, 2) + '\n');
const noEn = out.filter((x) => x.en == null);
console.log(`${out.length} textes, dont ${out.filter((x) => x.plural).length} formes de pluriel. Sans anglais : ${noEn.length}.`);
noEn.forEach((x) => console.log('  sans anglais :', JSON.stringify(x.key), x.where.join(', ')));
const unused = Object.keys(en).filter((k) => !entries.has(k));
unused.forEach((k) => console.log('  plus utilisé :', JSON.stringify(k)));

#!/usr/bin/env node
// Pseudo-langues pour tester la mise en page avant d'avoir les vraies traductions (jamais publiées) :
// - qps     : l'anglais avec accents et allongé d'environ 40 %, entre [ ], pour voir les textes coupés ou qui débordent ;
// - qps-rtl : l'anglais écrit de droite à gauche, pour voir ce que donne l'interface en miroir (arabe).
// node tools/i18n/pseudo.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const SOURCE = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales/_source.json'), 'utf8'));
const MAP = { a: 'á', b: 'ƀ', c: 'ç', d: 'ð', e: 'é', f: 'ƒ', g: 'ĝ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ļ', m: 'ɱ', n: 'ñ', o: 'ö', p: 'þ', r: 'ŕ', s: 'š', t: 'ţ', u: 'ú', w: 'ŵ', y: 'ý', z: 'ž',
  A: 'Å', C: 'Ç', D: 'Ð', E: 'É', G: 'Ĝ', I: 'Í', L: 'Ļ', N: 'Ñ', O: 'Ö', S: 'Š', U: 'Ú', Y: 'Ý', Z: 'Ž' };
// Transforme le texte hors des {variables} et des balises.
const outside = (s, fn) => s.split(/(\{\w+\}|<[^>]+>)/).map((p, i) => (i % 2 ? p : fn(p))).join('');
const long = (s) => {
  if (!/[A-Za-z]/.test(s)) return s;
  const acc = outside(s, (p) => p.replace(/[A-Za-z]/g, (c) => MAP[c] || c));
  const pad = '·'.repeat(Math.max(1, Math.round(s.replace(/\{\w+\}/g, '').length * 0.4)));
  return `[${acc} ${pad}]`;
};
// Écriture arabe d'imitation : les lettres latines remplacées par des lettres arabes (sens droite à gauche réel).
const AR = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
const rtl = (s) => outside(s, (p) => p.replace(/[A-Za-z]/g, (c) => AR[(c.toLowerCase().charCodeAt(0) - 97) % AR.length] || c));

const build = (fn) => {
  const out = {};
  for (const e of SOURCE) {
    const en = e.en == null ? e.key : e.en;
    out[e.key] = fn(en);
  }
  return out;
};
for (const [code, fn] of [['qps', long], ['qps-rtl', rtl]]) {
  fs.writeFileSync(path.join(ROOT, `locales/${code}.json`), JSON.stringify(build(fn), null, 2) + '\n');
  console.log(`locales/${code}.json`);
}

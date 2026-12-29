#!/usr/bin/env node
// Contrôle des catalogues locales/<code>.json par rapport à la source (locales/_source.json) :
// textes manquants ou en trop, {variables} perdues ou inventées, pluriels incomplets, textes trop longs.
// node tools/i18n/check.js            → toutes les langues
// node tools/i18n/check.js de pl ar   → seulement celles-ci
// LOCALES_DIR=dossier node tools/i18n/check.js de → contrôle dossier/de.json et dossier/messages.de.json (espace de travail).
// Code de sortie 1 s'il y a une erreur (les avertissements ne bloquent pas).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const ctx = {};
ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8'), ctx);
const I18N = ctx.LHE_I18N;
const SOURCE = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales/_source.json'), 'utf8'));
const byKey = new Map(SOURCE.map((e) => [e.key, e]));

// Rapport longueur traduite / longueur anglaise au-delà duquel on prévient (textes courts : marge plus large).
const tooLong = (en, tr) => en && tr.length > Math.max(en.length * (en.length <= 12 ? 2.5 : 1.8), en.length + 12);
const varsOf = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

const want = process.argv.slice(2);
const codes = (want.length ? want : I18N.LANGS.map((l) => l.code)).filter((c) => c !== 'fr');
let errors = 0;
const rows = [];
for (const code of codes) {
  const file = process.env.LOCALES_DIR ? path.join(process.env.LOCALES_DIR, `${code}.json`) : path.join(ROOT, `locales/${code}.json`);
  if (!fs.existsSync(file)) { rows.push([code, 'absent', '', '', '']); continue; }
  let dict;
  try { dict = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.log(`✗ ${code} : JSON invalide (${e.message})`); errors++; continue; }
  // Catégories de pluriel réellement atteintes par des nombres courants (0 à 200) : « many » de l'espagnol
  // ou de l'italien (millions) n'est pas demandé.
  const rules = new Intl.PluralRules(I18N.locale(code));
  const cats = [...new Set(Array.from({ length: 201 }, (_, n) => rules.select(n)))];
  const simplePlural = cats.length === 2 && cats.includes('one') && cats.includes('other');
  const err = [], warn = [];
  let done = 0, needed = 0;
  for (const e of SOURCE) {
    // Forme singulier d'un pluriel : inutile si la forme plurielle est un objet de catégories.
    const pluralObj = e.plural === 'one' && dict[e.pair] && typeof dict[e.pair] === 'object';
    if (pluralObj) continue;
    needed++;
    const v = dict[e.key];
    if (v == null || v === '') { err.push(`manquant : ${JSON.stringify(e.key)}`); continue; }
    done++;
    if (typeof v === 'object') {
      if (e.plural !== 'other') { err.push(`objet de pluriel sur un texte simple : ${JSON.stringify(e.key)}`); continue; }
      const miss = cats.filter((c) => typeof v[c] !== 'string' || !v[c]);
      const allCats = rules.resolvedOptions().pluralCategories; // « other » des fractions accepté
      const extra = Object.keys(v).filter((c) => !allCats.includes(c));
      if (miss.length) err.push(`pluriel sans ${miss.join(', ')} : ${JSON.stringify(e.key)}`);
      if (extra.length) warn.push(`pluriel, catégories inconnues en ${code} (${extra.join(', ')}) : ${JSON.stringify(e.key)}`);
      for (const c of cats) if (typeof v[c] === 'string') {
        // Une forme peut omettre {n} (« un commentaire ») mais pas en inventer d'autres.
        const a = varsOf(v[c]).split(',').filter(Boolean), b = e.vars;
        const bad = a.filter((x) => !b.includes(x) && x !== 'n'), /* {n} toujours fourni aux pluriels */ lost = b.filter((x) => x !== 'n' && !a.includes(x));
        if (bad.length || lost.length) err.push(`{variables} différentes (${c}) : ${JSON.stringify(e.key)}`);
        if (tooLong(e.en, v[c])) warn.push(`long (${v[c].length} car. contre ${e.en.length} en anglais) : ${JSON.stringify(v[c])}`);
      }
      continue;
    }
    if ([].concat(typeof v === 'object' ? Object.values(v) : v).some((x) => typeof x === 'string' && x.includes('\\n'))) err.push(`« \\n » écrit en toutes lettres au lieu d'un retour à la ligne : ${JSON.stringify(e.key)}`);
    if (typeof v !== 'string') { err.push(`valeur non texte : ${JSON.stringify(e.key)}`); continue; }
    if (e.plural === 'other' && code !== 'en' && !simplePlural) err.push(`pluriel attendu en objet { ${cats.join(', ')} } : ${JSON.stringify(e.key)}`);
    if ((e.plural ? varsOf(v).split(',').filter((x) => x && x !== 'n').join(',') : varsOf(v)) !== (e.plural ? e.vars.filter((x) => x !== 'n') : e.vars).slice().sort().join(',')) err.push(`{variables} différentes : ${JSON.stringify(e.key)} → ${JSON.stringify(v)}`);
    // Menu des guillemets : l'étiquette garde les marques insérées, espaces insécables compris.
    const QM = { '« français »': 2, '“anglais”': 1, '"droits"': 1 }; // marques (et espace insécable) à garder de chaque côté
    if (QM[e.key] && (v.slice(0, QM[e.key]) !== e.key.slice(0, QM[e.key]) || v.slice(-QM[e.key]) !== e.key.slice(-QM[e.key]))) err.push(`guillemets du menu modifiés : ${JSON.stringify(e.key)} → ${JSON.stringify(v)}`);
    // Consigne envoyée à l'IA : doit être dans la langue, jamais laissée en anglais.
    if (code !== 'en' && e.where.some((w) => w.includes('PROMPTS')) && (v === e.en || /^Translate into /.test(v))) err.push(`consigne IA laissée en anglais : ${JSON.stringify(e.key)}`);
    if (code !== 'en' && e.en && v === e.en && /[a-z]{4,}/i.test(v) && e.key !== e.en) warn.push(`identique à l'anglais : ${JSON.stringify(v)}`);
    if (tooLong(e.en, v)) warn.push(`long (${v.length} car. contre ${e.en.length} en anglais) : ${JSON.stringify(v)}`);
  }
  for (const k of Object.keys(dict)) if (!byKey.has(k)) warn.push(`en trop (plus dans le code) : ${JSON.stringify(k)}`);
  errors += err.length;
  rows.push([code, `${done}/${needed}`, err.length, warn.length, cats.join(' ')]);
  if (err.length || warn.length) {
    console.log(`\n— ${code}`);
    err.slice(0, 40).forEach((x) => console.log('  ✗ ' + x));
    if (err.length > 40) console.log(`  … ${err.length - 40} erreurs de plus`);
    warn.slice(0, 15).forEach((x) => console.log('  ! ' + x));
    if (warn.length > 15) console.log(`  … ${warn.length - 15} avertissements de plus`);
  }
}
// Textes du manifeste et du Chrome Web Store (_locales) : dossiers au format de Chrome (pt → pt_PT).
// L'irlandais et le maltais n'existent pas dans Chrome : pas de dossier, Chrome affiche la langue par défaut.
const CHROME = (c) => ({ pt: 'pt_PT', ga: null, mt: null }[c] !== undefined ? { pt: 'pt_PT', ga: null, mt: null }[c] : c);
const MSG = JSON.parse(fs.readFileSync(path.join(ROOT, '_locales/fr/messages.json'), 'utf8'));
for (const code of codes) {
  const dirName = CHROME(code);
  if (!dirName || code.startsWith('qps')) continue;
  const f = process.env.LOCALES_DIR ? path.join(process.env.LOCALES_DIR, `messages.${code}.json`) : path.join(ROOT, `_locales/${dirName}/messages.json`);
  const row = rows.find((r) => r[0] === code);
  if (!fs.existsSync(f)) { if (row) row.push('_locales absent'); continue; }
  let m;
  try { m = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log(`✗ _locales/${dirName} : JSON invalide`); errors++; continue; }
  const miss = Object.keys(MSG).filter((k) => !m[k] || !m[k].message);
  if (miss.length) { console.log(`✗ _locales/${dirName} : manque ${miss.join(', ')}`); errors += miss.length; }
  if (m.extDescription && m.extDescription.message.length > 132) { console.log(`✗ _locales/${dirName} : extDescription fait ${m.extDescription.message.length} caractères (132 au plus)`); errors++; }
  if (row) row.push(miss.length ? '_locales incomplet' : '_locales ok');
}
console.log('\nlangue  traduits   erreurs  avert.  pluriels');
for (const r of rows) console.log(`${r[0].padEnd(7)} ${String(r[1]).padEnd(10)} ${String(r[2]).padEnd(8)} ${String(r[3]).padEnd(7)} ${String(r[4]).padEnd(28)} ${r[5] || ''}`);
process.exit(errors ? 1 : 0);

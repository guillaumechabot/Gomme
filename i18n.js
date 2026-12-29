// Langues de Gomme : liste, choix par défaut, chargement des traductions, pluriels, sens d'écriture.
// Les textes sont écrits en français dans le code ; chaque langue a un catalogue locales/<code>.json
// qui associe le texte français exact à sa traduction. Absent du catalogue : anglais, sinon français.
// Pluriels : une entrée peut être un objet { one, few, many, other… } (catégories de Intl.PluralRules).
// Partagé par l'éditeur (content.js), les réglages, le panneau latéral, la présentation et background.js.
(() => {
  // Ordre d'affichage : français, anglais, puis par nom dans la langue elle-même.
  // loc : étiquette pour les dates, les nombres et les pluriels.
  const LANGS = [
    { code: 'fr', name: 'Français', loc: 'fr-FR' },
    { code: 'en', name: 'English', loc: 'en-GB' },
    { code: 'bg', name: 'Български', loc: 'bg' },
    { code: 'cs', name: 'Čeština', loc: 'cs' },
    { code: 'da', name: 'Dansk', loc: 'da' },
    { code: 'de', name: 'Deutsch', loc: 'de' },
    { code: 'el', name: 'Ελληνικά', loc: 'el' },
    { code: 'es', name: 'Español', loc: 'es' },
    { code: 'et', name: 'Eesti', loc: 'et' },
    { code: 'fi', name: 'Suomi', loc: 'fi' },
    { code: 'ga', name: 'Gaeilge', loc: 'ga' },
    { code: 'hr', name: 'Hrvatski', loc: 'hr' },
    { code: 'hu', name: 'Magyar', loc: 'hu' },
    { code: 'it', name: 'Italiano', loc: 'it' },
    { code: 'lv', name: 'Latviešu', loc: 'lv' },
    { code: 'lt', name: 'Lietuvių', loc: 'lt' },
    { code: 'mt', name: 'Malti', loc: 'mt' },
    { code: 'nl', name: 'Nederlands', loc: 'nl' },
    { code: 'pl', name: 'Polski', loc: 'pl' },
    { code: 'pt', name: 'Português', loc: 'pt-PT' },
    { code: 'ro', name: 'Română', loc: 'ro' },
    { code: 'ru', name: 'Русский', loc: 'ru' },
    { code: 'sk', name: 'Slovenčina', loc: 'sk' },
    { code: 'sl', name: 'Slovenščina', loc: 'sl' },
    { code: 'sv', name: 'Svenska', loc: 'sv' },
    { code: 'ar', name: 'العربية', loc: 'ar-u-nu-latn', dir: 'rtl' },
  ];
  // Pseudo-langues de test (mise en page) : acceptées si le fichier existe, jamais proposées dans les réglages.
  const PSEUDO = [
    { code: 'qps', name: 'Pseudo (long)', loc: 'en-GB' },
    { code: 'qps-rtl', name: 'Pseudo (RTL)', loc: 'en-GB', dir: 'rtl' },
  ];
  const ALL = [...LANGS, ...PSEUDO];
  const byCode = new Map(ALL.map((l) => [l.code, l]));

  const isLang = (c) => byCode.has(c);
  // Langue du navigateur si Gomme la connaît (pt-BR → pt), anglais sinon.
  const browserLang = () => {
    try {
      const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]).map((x) => String(x || '').toLowerCase());
      for (const x of list) { const c = x.split('-')[0]; if (LANGS.some((l) => l.code === c)) return c; }
    } catch { /* pas de navigator */ }
    return 'en';
  };
  const locale = (c) => (byCode.get(c) || byCode.get('fr')).loc;
  const dir = (c) => ((byCode.get(c) || {}).dir === 'rtl' ? 'rtl' : 'ltr');

  // Catalogue d'une langue, anglais en repli. Le français est la langue source : rien à charger.
  const cache = new Map();
  const fetchJSON = (code) => fetch(chrome.runtime.getURL(`locales/${code}.json`)).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const IN_EXT_PAGE = typeof location !== 'undefined' && location.protocol === 'chrome-extension:';
  const IN_WORKER = typeof window === 'undefined';
  const load = (code) => {
    if (!isLang(code) || code === 'fr') return Promise.resolve({});
    if (cache.has(code)) return cache.get(code);
    let p;
    if (IN_EXT_PAGE || IN_WORKER) {
      p = Promise.all([code === 'en' ? {} : fetchJSON('en'), fetchJSON(code)]).then(([en, own]) => ({ ...en, ...own }));
    } else {
      // Script de page : les fichiers de l'extension passent par background.js.
      p = new Promise((res) => {
        try { chrome.runtime.sendMessage({ type: 'lhe-i18n', lang: code }, (d) => { void chrome.runtime.lastError; res(d && typeof d === 'object' ? d : {}); }); } catch { res({}); }
      });
    }
    cache.set(code, p);
    return p;
  };

  // Fonctions de traduction pour une langue et son catalogue.
  // t('texte français {n}', { n }) ; tn(n, 'forme singulier', 'forme pluriel', vars).
  const make = (code, dict = {}) => {
    const loc = locale(code);
    let rules = null;
    try { rules = new Intl.PluralRules(loc); } catch { rules = new Intl.PluralRules('en'); }
    const fill = (s, vars) => (vars ? String(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : String(s));
    const t = (s, vars) => { const v = dict[s]; return fill(typeof v === 'string' ? v : s, vars); };
    const tn = (n, one, other, vars) => {
      const all = { n, ...vars };
      const cat = rules.select(n);
      const v = dict[other];
      if (v && typeof v === 'object') return fill(v[cat] != null ? v[cat] : v.other != null ? v.other : other, all);
      return cat === 'one' ? t(one, all) : t(other, all);
    };
    // Texte français d'une table (réglages, panneau, présentation), chaîne ou liste de chaînes.
    const tr = (v) => (Array.isArray(v) ? v.map((x) => t(x)) : t(v));
    return { lang: code, loc, dir: dir(code), t, tn, tr, num: (n) => Number(n).toLocaleString(loc) };
  };

  globalThis.LHE_I18N = { LANGS, PSEUDO, isLang, browserLang, locale, dir, load, make };
})();

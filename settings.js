// Réglages partagés entre la page de réglages (options.html) et l'éditeur (content.js).
// Stockés dans chrome.storage.sync (retrouvés sur tous les Chrome de la personne), repli sur local :
// 'lhe-settings', 'lhe-author' (nom) et 'lhe-author-id' (identifiant aléatoire).
(() => {
  const ENGINES = {
    google: { label: 'Google', url: 'https://www.google.com/search?q=***' },
    duckduckgo: { label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=***' },
    bing: { label: 'Bing', url: 'https://www.bing.com/search?q=***' },
    qwant: { label: 'Qwant', url: 'https://www.qwant.com/?q=***' },
    ecosia: { label: 'Ecosia', url: 'https://www.ecosia.org/search?q=***' },
    custom: { label: { fr: 'Personnalisé' }, url: '' },
  };

  // Assistants IA : l'adresse reçoit la consigne et le texte à la place de ***.
  // `paste` : l'assistant n'accepte pas de texte dans l'adresse ; Gomme copie la demande et l'ouvre.
  const AI = {
    claude: { label: 'Claude', url: 'https://claude.ai/new?q=***' },
    chatgpt: { label: 'ChatGPT', url: 'https://chatgpt.com/?q=***' },
    gemini: { label: 'Gemini', url: 'https://gemini.google.com/app', paste: true },
    mistral: { label: 'Le Chat (Mistral)', url: 'https://chat.mistral.ai/chat?q=***' },
    perplexity: { label: 'Perplexity', url: 'https://www.perplexity.ai/search?q=***' },
    custom: { label: { fr: 'Personnalisé' }, url: '' },
  };
  // Consignes par défaut, traduites dans la langue choisie (« Traduire en anglais » : vers l'autre langue de travail).
  const PROMPTS = ['Clarifier ce texte', 'Réécrire plus court', 'Réécrire sous forme de liste', 'Corriger l’orthographe et la grammaire', 'Traduire en anglais'];

  // Actions de la barre de sélection, dans l'ordre par défaut. `cog` : l'action a des réglages.
  // `in: 'more'` : rangée par défaut dans le sous-menu Plus (⋯) ; `off` : désactivée par défaut.
  // Gomme reste minimal : la barre est courte, le reste est dans Plus, et les raccourcis couvrent couper/copier/coller.
  const ACTIONS = [
    { id: 'comment', fr: 'Commenter' },
    { id: 'ai', fr: 'Demander à l’IA', cog: true },
    { id: 'search', fr: 'Rechercher', cog: true },
    { id: 'bold', fr: 'Gras' },
    { id: 'italic', fr: 'Italique' },
    { id: 'link', fr: 'Ajouter un lien' },
    { id: 'more', fr: 'Plus', group: true },
    { id: 'mark', fr: 'Surligner', in: 'more' },
    { id: 'heading', fr: 'Transformer en titre (paragraphe, titre 2, titre 3)', in: 'more' },
    { id: 'underline', fr: 'Souligné', in: 'more' },
    { id: 'case', fr: 'Majuscules et minuscules', in: 'more' },
    { id: 'quotes', fr: 'Mettre entre guillemets', in: 'more' },
    { id: 'plain', fr: 'Texte brut', in: 'more' },
    { id: 'pastePlain', fr: 'Coller sans format', in: 'more' },
    { id: 'despace', fr: 'Retirer tous les espaces', in: 'more' },
    { id: 'del', fr: 'Supprimer la sélection', in: 'more' },
    { id: 'cut', fr: 'Couper', in: 'more', off: true },
    { id: 'copy', fr: 'Copier', in: 'more', off: true },
    { id: 'paste', fr: 'Coller', in: 'more', off: true },
  ];
  const VERSION = 3; // 3 : groupe Plus réglable (actions + more)

  // Langue par défaut, tant qu'aucune n'est choisie : celle du navigateur si Gomme la connaît, anglais sinon (i18n.js).
  const I18N = () => globalThis.LHE_I18N;
  const BROWSER_LANG = (() => { try { return I18N() ? I18N().browserLang() : /^fr\b/i.test(navigator.language || '') ? 'fr' : 'en'; } catch { return 'fr'; } })();
  const isLang = (c) => (I18N() ? I18N().isLang(c) : c === 'fr' || c === 'en');
  const DEFAULTS = {
    v: VERSION,
    lang: BROWSER_LANG,
    theme: 'auto', // auto · light · dark
    size: 'm', // s · m · l
    sound: 'on', // on · off : petits sons de la barre (ouvrir, exporter, enregistrer)
    actions: ACTIONS.filter((a) => a.in !== 'more').map((a) => ({ id: a.id, on: !a.off })),
    more: ACTIONS.filter((a) => a.in === 'more').map((a) => ({ id: a.id, on: !a.off })),
    search: { engine: 'google', url: '' },
    ai: { engine: 'claude', url: '', prompts: null }, // prompts null : consignes par défaut, dans la langue choisie
  };
  const ZOOM = { s: 0.9, m: 1, l: 1.15 };

  const normalize = (raw) => {
    const s = raw && typeof raw === 'object' ? raw : {};
    const ai = s.ai && typeof s.ai === 'object' ? s.ai : {};
    const out = {
      v: VERSION,
      lang: typeof s.lang === 'string' && isLang(s.lang) ? s.lang : BROWSER_LANG,
      theme: ['auto', 'light', 'dark'].includes(s.theme) ? s.theme : 'auto',
      size: ZOOM[s.size] ? s.size : 'm',
      sound: s.sound === 'off' ? 'off' : 'on',
      search: {
        engine: ENGINES[s.search && s.search.engine] ? s.search.engine : 'google',
        url: String((s.search && s.search.url) || '').slice(0, 500),
      },
      ai: {
        engine: AI[ai.engine] ? ai.engine : 'claude',
        url: String(ai.url || '').slice(0, 500),
        prompts: Array.isArray(ai.prompts) ? ai.prompts.map((p) => String(p).trim().slice(0, 200)).filter(Boolean).slice(0, 12) : null,
      },
    };
    // Actions : la barre (actions) et le sous-menu Plus (more), ordre et état mémorisés.
    // Chaque action est à un seul endroit ; Plus reste dans la barre ; nouvelles actions à leur place par défaut.
    const known = new Map(ACTIONS.map((a) => [a.id, a]));
    const seen = new Set();
    const clean = (list, inMore) => (Array.isArray(list) ? list : [])
      .filter((a) => a && known.has(a.id) && !(inMore && a.id === 'more') && !seen.has(a.id) && seen.add(a.id))
      .map((a) => ({ id: a.id, on: a.on !== false }));
    const v = s.v || 1;
    if (v >= 3) {
      out.actions = clean(s.actions, false);
      out.more = clean(s.more, true);
    } else if (v === 2 && Array.isArray(s.actions)) {
      // Version 2 : les actions actives restent dans la barre, les autres passent dans Plus.
      out.actions = clean(s.actions.filter((a) => a && a.on !== false && a.id !== 'more'), false);
      out.more = [];
    } else { out.actions = []; out.more = []; }
    for (const a of ACTIONS) {
      if (seen.has(a.id)) continue;
      (a.in === 'more' ? out.more : out.actions).push({ id: a.id, on: !a.off });
    }
    if (v < 3) out.actions.find((a) => a.id === 'more').on = true;
    return out;
  };

  // t : traduction de la langue de l'interface (i18n.js) ; sans elle, les consignes françaises.
  const promptsOf = (s, t = (x) => x) => (s.ai.prompts && s.ai.prompts.length ? s.ai.prompts : PROMPTS.map((p) => t(p)));
  // Demande à l'IA : { url, text, paste }. paste : à coller soi-même (assistant sans pré-remplissage,
  // ou texte trop long pour une adresse). url null : adresse personnalisée invalide.
  const aiRequest = (s, prompt, text) => {
    const full = `${prompt}${s.lang === 'fr' ? ' :' : ':'}\n\n${text}`; // espace avant les deux-points en français seulement
    const def = AI[s.ai.engine];
    const tpl = s.ai.engine === 'custom' ? s.ai.url : def.url;
    if (!/^https?:\/\//i.test(tpl || '')) return { url: null, text: full, paste: false };
    if (def.paste || !tpl.includes('***')) return { url: tpl, text: full, paste: true };
    const url = tpl.split('***').join(encodeURIComponent(full));
    if (url.length > 7500) return { url: tpl.split('***').join(''), text: full, paste: true };
    return { url, text: full, paste: false };
  };

  // Adresse de recherche pour un texte ; null si l'adresse personnalisée est invalide.
  const searchURL = (s, text) => {
    const tpl = s.search.engine === 'custom' ? s.search.url : ENGINES[s.search.engine].url;
    if (!/^https?:\/\//i.test(tpl || '')) return null;
    const q = encodeURIComponent(text);
    return tpl.includes('***') ? tpl.split('***').join(q) : tpl + q;
  };

  // Pseudonymes par défaut : des villes d'Europe, tirées de l'identifiant aléatoire de chacun.
  // Rien ne relie la ville à la personne ; le nom réel reste facultatif.
  const PSEUDOS = [
    'Marseille', 'Zagreb', 'Frankfurt', 'Zaragoza', 'Seville', 'Helsinki', 'Rotterdam', 'Wrocław',
    'Copenhagen', 'Lisbon', 'Athens', 'Łódź', 'Palermo', 'Düsseldorf', 'Vilnius', 'Gothenburg',
    'Stuttgart', 'Leipzig', 'Málaga', 'Dortmund', 'Dublin', 'Bremen', 'Essen', 'Antwerp',
    'The Hague', 'Genoa', 'Dresden', 'Poznań', 'Toulouse', 'Lyon', 'Brest', 'Tallinn',
    'Thessaloniki', 'Riga', 'Gdańsk', 'Murcia', 'Bratislava', 'Sintra', 'Palma de Mallorca', 'Brno',
    'Bologna', 'Las Palmas de Gran Canaria', 'Szczecin', 'Utrecht', 'Aarhus', 'Alicante', 'Malmö', 'Florence',
    'Nice', 'Bochum', 'Wuppertal', 'Bilbao', 'Plovdiv', 'Bielefeld', 'Varna', 'Nantes',
    'Espoo', 'Lublin', 'Córdoba', 'Bonn', 'Vila Nova de Gaia', 'Bydgoszcz', 'Mannheim', 'Bari',
    'Montpellier', 'Karlsruhe', 'Münster', 'Graz', 'Valladolid', 'Ljubljana', 'Kaunas', 'Augsburg',
    'Catania', 'Vigo', 'Strasbourg', 'L’Hospitalet de Llobregat', 'Białystok', 'Wiesbaden', 'Cluj-Napoca', 'Ostrava',
    'Katowice', 'Ghent', 'Bordeaux', 'Tampere', 'Mönchengladbach', 'Porto', 'Constanța', 'Uppsala',
    'Verona', 'Vantaa', 'Timișoara', 'Cork', 'Debrecen', 'Split', 'Luxembourg', 'Limassol',
    'St. Paul’s Bay',
  ];
  // Toujours la même ville pour un identifiant ; la suivante si elle est déjà prise par quelqu'un d'autre dans le document.
  const pseudoFor = (id, taken = []) => {
    let h = 2166136261;
    for (const c of String(id || '')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const busy = new Set(taken);
    for (let i = 0; i < PSEUDOS.length; i++) {
      const p = PSEUDOS[(h + i) % PSEUDOS.length];
      if (!busy.has(p)) return p;
    }
    return PSEUDOS[h % PSEUDOS.length];
  };

  // Raccourcis clavier, rangés par sections (affichés dans les réglages, et dans l'aide de secours de l'éditeur).
  // {mod} {shift} {alt} : ⌘ ⇧ ⌥ sur Mac, Ctrl+ Maj+/Shift+… Alt+ ailleurs. Libellés en français, traduits à l'affichage.
  const SHORTCUTS = [
    { id: 'general', fr: 'Général', items: [
      { fr: 'Enregistrer maintenant (sinon automatique)', keys: '{mod}S' },
      { fr: 'Exporter la version propre', keys: '{mod}{shift}S' },
      { fr: 'Annuler · rétablir', keys: '{mod}Z · {mod}{shift}Z' },
    ] },
    { id: 'review', fr: 'Revue', items: [
      { fr: 'Commenter la sélection', keys: '{mod}{alt}M' },
    ] },
    { id: 'text', fr: 'Texte', items: [
      { fr: 'Gras · italique · souligné', keys: '{mod}B · {mod}I · {mod}U' },
      { fr: 'Lien sur la sélection', keys: '{mod}K' },
      { fr: 'Titre 2 · 3 · 4 · paragraphe', keys: '{mod}{alt}2 · 3 · 4 · 0' },
      { fr: 'Coller sans mise en forme', keys: '{mod}{shift}V' },
    ] },
    { id: 'images', fr: 'Images', items: [
      { fr: 'Insérer une image (au curseur)', keys: { fr: '{mod}{shift}U, ou coller / glisser' } },
      { fr: 'Image sélectionnée : copier · couper · dupliquer', keys: '{mod}C · {mod}X · {mod}D' },
      { fr: 'Image ou grille sélectionnée : monter · descendre (ou la glisser)', keys: '{alt}↑ · {alt}↓' },
      { fr: 'Image dans une grille : déplacer dans la grille', keys: '{alt}← · {alt}→' },
    ] },
    { id: 'tables', fr: 'Tableaux', items: [
      { fr: 'Cellule suivante (ajoute une ligne à la fin)', keys: 'Tab · {shift}Tab' },
    ] },
    { id: 'selection', fr: 'Barre de sélection', items: [
      { fr: 'Au clavier', keys: '{mod}{shift}K' },
      { fr: 'Sans sélection : ajouter une image', keys: { fr: 'appui long' } },
    ] },
  ];
  const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  // t : traduction de la langue de l'interface (i18n.js).
  const shortcutKeys = (keys, t = (x) => x) => {
    const tpl = typeof keys === 'string' ? keys : t(keys.fr);
    const k = IS_MAC ? { mod: '⌘', shift: '⇧', alt: '⌥' } : { mod: t('Ctrl+'), shift: t('Maj+'), alt: 'Alt+' };
    return tpl.replace(/\{(mod|shift|alt)\}/g, (m, n) => k[n]);
  };

  // Stockage : sync d'abord (réglages suivis d'un Chrome à l'autre), local en repli.
  // Les valeurs encore en local (versions précédentes) sont recopiées dans sync à la première lecture.
  const hasStorage = () => typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  const area = () => chrome.storage.sync || chrome.storage.local;
  const store = {
    get: (keys) => new Promise((res) => {
      if (!hasStorage()) { res({}); return; }
      keys = [].concat(keys);
      try {
        area().get(keys, (o) => {
          if (chrome.runtime.lastError || !o) { chrome.storage.local.get(keys, (l) => res(l || {})); return; }
          const missing = keys.filter((k) => o[k] === undefined);
          if (!missing.length || area() === chrome.storage.local) { res(o); return; }
          chrome.storage.local.get(missing, (l) => {
            const add = {};
            for (const k of missing) if (l && l[k] !== undefined) add[k] = l[k];
            if (Object.keys(add).length) store.set(add);
            res({ ...o, ...add });
          });
        });
      } catch { res({}); }
    }),
    set: (obj) => {
      if (!hasStorage()) return;
      try { area().set(obj, () => { if (chrome.runtime.lastError) chrome.storage.local.set(obj); }); } catch { /* contexte invalidé */ }
    },
    // Changements venus d'ailleurs (autre onglet, page de réglages, autre appareil).
    onChanged: (cb) => {
      if (!hasStorage() || !chrome.storage.onChanged) return;
      chrome.storage.onChanged.addListener((ch, a) => { if (a === 'sync' || a === 'local') cb(ch); });
    },
  };

  // Raccourci qui active Gomme, tel que Chrome l'a vraiment attribué ('' si aucun : conflit, ou retiré par la personne).
  // chrome.commands n'existe que dans les pages de l'extension ; ailleurs, null.
  const ACTION_KEY_DEFAULT = /Mac/.test((globalThis.navigator && navigator.platform) || '') ? '⌥⇧G' : 'Alt+Shift+G';
  const actionKey = async () => {
    try { const all = await chrome.commands.getAll(); const a = all.find((c) => c.name === '_execute_action'); return a ? a.shortcut || '' : null; } catch { return null; }
  };
  globalThis.LHE_SETTINGS = { ACTION_KEY_DEFAULT, actionKey, ENGINES, AI, PROMPTS, ACTIONS, DEFAULTS, ZOOM, normalize, searchURL, promptsOf, aiRequest, PSEUDOS, pseudoFor, store, SHORTCUTS, shortcutKeys, KEY: 'lhe-settings' };
})();

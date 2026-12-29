// Panneau latéral Chrome : affiche la revue du document de l'onglet actif.
// Le contenu est calculé par l'éditeur (content.js) et envoyé ici déjà mis en forme ; les clics et
// la frappe repartent vers l'éditeur, qui fait le travail. Le panneau suit l'onglet actif.
const root = document.getElementById('root');
const uiStyle = document.getElementById('ui');
let port = null, lifePort = null, lang = 'fr', theme = 'auto';

// Textes du panneau, en français ; traduits par le catalogue de la langue (i18n.js, locales/).
const I18N = globalThis.LHE_I18N;
let L = I18N.make('fr');
let shown = () => {}; // dernier état affiché sans l'éditeur, redessiné quand la langue change
// Langue de l'éditeur ou des réglages : catalogue lu, sens d'écriture appliqué, état vide redessiné.
function useLang(code) {
  if (!I18N.isLang(code)) code = 'fr';
  lang = code;
  document.documentElement.lang = code;
  document.documentElement.dir = document.body.dir = I18N.dir(code); // body : le CSS de l'éditeur y vise :host([dir])
  return I18N.load(code).then((d) => { if (lang === code) { L = I18N.make(code, d); if (root.querySelector('.idle, .access')) shown(); } });
}
const T = {
  fr: {
    noneH: 'Aucun document en cours', none: 'Ouvrez un fichier .html local, puis activez l’édition',
    idleH: 'Édition inactive', idle: 'Activez l’édition de ce document pour afficher sa revue',
    accH: 'Autoriser l’accès aux fichiers locaux',
    acc: 'Pour éditer les fichiers .html de votre ordinateur, activez « Autoriser l’accès aux URL de fichier » sur la page de Gomme dans Chrome. Chrome ne laisse pas une extension le faire elle-même.',
    accIncog: 'Autoriser en navigation privée', accFiles: 'Autoriser l’accès aux URL de fichier', accHere: 'Activez ici',
    accOpen: 'Ouvrir la page de Gomme dans Chrome', accThen: 'Puis rechargez le fichier et cliquez à nouveau sur Gomme.',
  },
};
let KEY = globalThis.LHE_SETTINGS.ACTION_KEY_DEFAULT; // remplacé par le raccourci réel dès qu'on le connaît
globalThis.LHE_SETTINGS.actionKey().then((k) => { if (k !== null) KEY = k; });

const isDark = () => theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
const trOf = () => new Proxy(T.fr, { get: (o, k) => L.t(o[k]) });
function showIdle(kind) {
  shown = () => showIdle(kind);
  const tr = trOf();
  document.body.classList.toggle('dark', isDark());
  root.innerHTML = `<div class="idle"><h2>${tr[kind + 'H']}</h2>${tr[kind]}${KEY ? ` <kbd>(${KEY})</kbd>` : ''}.</div>`;
}
// Fichier local sans accès (clic sur l'icône, marque posée par background.js) : où activer l'accès, avec l'illustration
// du réglage de Chrome reprise des réglages de Gomme. Seule la personne peut l'activer ; Chrome recharge alors l'extension.
function showAccess() {
  shown = showAccess;
  const tr = trOf();
  document.body.classList.toggle('dark', isDark());
  root.innerHTML = `<div class="access"><h2>${tr.accH}</h2><p>${tr.acc}</p>
    <div class="shot" aria-hidden="true">
      <div class="crow dim"><span>${tr.accIncog}</span><i class="tg"></i></div>
      <div class="crow hit"><span>${tr.accFiles}</span><i class="tg"></i></div>
      <svg class="arrow" viewBox="0 0 60 44"><path d="M4 40C26 40 44 32 50 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M43 13 50 6 55 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="here">${tr.accHere}</span>
    </div>
    <button type="button" class="btn" id="accOpen">${tr.accOpen}</button>
    <p class="then">${tr.accThen}</p></div>`;
  document.getElementById('accOpen').addEventListener('click', () => chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` }));
}
// Vrai si l'onglet porte la marque et que l'accès manque toujours.
async function needsAccess(tabId) {
  try {
    const o = await chrome.storage.session.get('lhe-need-access');
    if (o['lhe-need-access']?.tab !== tabId) return false;
    return !(await chrome.extension.isAllowedFileSchemeAccess());
  } catch { return false; }
}

// --- rendu envoyé par l'éditeur --------------------------------------------------------------
function applyStyle(m) {
  if (typeof m.css !== 'string') return;
  // Le CSS de l'éditeur vise son Shadow DOM (:host) : on le ramène au <body> de cette page.
  uiStyle.textContent = m.css.replace(':host{all:initial}', '').replace(/:host\(/g, 'body:is(').replace(/:host\b/g, 'body');
  document.body.dataset.theme = theme = m.theme;
  document.body.dataset.size = m.size;
  if (m.lang !== lang) useLang(m.lang);
  document.body.classList.toggle('dark', isDark());
}

// Le HTML vient de la page du document : on le nettoie avant de l'afficher dans cette page de l'extension.
// Seuls les éléments et attributs dont le panneau a besoin passent (pas de script, lien, image, cadre, ni on…).
const TAGS = new Set(['DIV', 'SPAN', 'BUTTON', 'H2', 'B', 'I', 'U', 'BR', 'P', 'TEXTAREA', 'INPUT', 'INS', 'DEL', 'SMALL', 'STRONG', 'EM',
  'svg', 'path', 'circle', 'rect', 'line', 'polyline', 'g']);
const ATTRS = new Set(['class', 'title', 'style', 'role', 'placeholder', 'maxlength', 'value', 'type', 'tabindex',
  'viewBox', 'width', 'height', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'd', 'cx', 'cy', 'r', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'rx', 'points']);
function clean(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html || '');
  const walk = (node) => {
    for (const el of [...node.children]) {
      if (!TAGS.has(el.tagName)) { el.remove(); continue; }
      for (const a of [...el.attributes]) {
        const n = a.name;
        if (!(ATTRS.has(n) || n.startsWith('data-') || n.startsWith('aria-'))) el.removeAttribute(n);
      }
      walk(el);
    }
  };
  walk(tpl.content);
  return tpl.content;
}

function render(m) {
  // Garde le défilement, le champ en cours de frappe et sa sélection.
  const list0 = root.querySelector('.rv-list');
  const scroll = list0 ? list0.scrollTop : 0;
  const act = document.activeElement;
  const r = act && act.dataset ? act.dataset.r : null;
  const sel = r ? [act.selectionStart, act.selectionEnd] : null;
  const box = document.createElement('div');
  box.className = 'rv panel on';
  box.appendChild(clean(m.html));
  root.replaceChildren(box);
  // Logo : fichier de l'extension (le HTML reçu n'apporte pas d'image, le nettoyage les retire).
  box.querySelectorAll('.brand').forEach((b) => { const img = new Image(16, 16); img.src = 'icons/32.png'; img.alt = ''; b.replaceChildren(img); });
  // Accessibilité : nom lisible pour les boutons faits d'une seule icône.
  box.querySelectorAll('button[title]').forEach((b) => { if (!b.textContent.trim()) b.setAttribute('aria-label', b.title); });
  const list = root.querySelector('.rv-list');
  if (list) list.scrollTop = scroll;
  root.querySelectorAll('textarea').forEach((ta) => { ta.value = (m.typed && m.typed[ta.dataset.r]) || ''; });
  const again = r && root.querySelector(`[data-r="${CSS.escape(r)}"]`);
  if (again) { again.focus(); try { again.setSelectionRange(sel[0], sel[1]); } catch { /* champ sans sélection */ } }
  if (m.scrollFocus) root.querySelector('.card.focus')?.scrollIntoView({ block: 'nearest' });
  if (m.naming && !again) { const inp = root.querySelector('input.name'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }
  else if (m.focusInput && !again) { const ta = root.querySelector('textarea'); if (ta) { ta.focus(); ta.scrollIntoView({ block: 'nearest' }); } }
}

// Fermer le panneau : chrome.sidePanel.close (Chrome 141+), sinon window.close().
async function closePanel() {
  try {
    if (chrome.sidePanel && chrome.sidePanel.close) {
      const w = await chrome.windows.getCurrent();
      await chrome.sidePanel.close({ windowId: w.id });
      return;
    }
  } catch { /* version de Chrome sans close, ou panneau déjà fermé */ }
  window.close();
}

const send = (m) => { try { port && port.postMessage(m); } catch { /* onglet fermé */ } };

// --- connexion à l'onglet actif ---------------------------------------------------------------
async function attach() {
  if (port) { const p = port; port = null; try { p.disconnect(); } catch { /* déjà fermé */ } }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || tab.id == null) { showIdle('none'); return; }
  if (await needsAccess(tab.id)) { showAccess(); return; }
  let p;
  try { p = chrome.tabs.connect(tab.id, { name: 'lhe-panel' }); } catch { showIdle('none'); return; }
  port = p;
  p.onMessage.addListener((m) => {
    if (port !== p || !m) return;
    if (m.type === 'style') applyStyle(m);
    else if (m.type === 'render') render(m);
    else if (m.type === 'idle') showIdle('idle');
    else if (m.type === 'close') { if (m.auto && lifePort) try { lifePort.postMessage({ auto: true }); } catch { /* script endormi */ } closePanel(); }
  });
  p.onDisconnect.addListener(() => {
    void chrome.runtime.lastError; // pas d'éditeur dans cet onglet
    if (port === p) { port = null; showIdle('none'); }
  });
}

chrome.tabs.onActivated.addListener(() => attach());
// Marque posée juste après l'ouverture du panneau (clic sur un fichier local sans accès) : on l'affiche dès qu'elle arrive.
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'session' && 'lhe-need-access' in ch) attach(); });
// Port vers le script d'arrière-plan : il sait ainsi que le panneau est ouvert, puis fermé (préférence retenue).
// Le script d'arrière-plan s'endort après 30 s : on se reconnecte, sans compter une nouvelle ouverture.
function life(again) {
  if (!chrome.windows || !chrome.windows.getCurrent || !chrome.runtime.connect) return;
  chrome.windows.getCurrent().then((w) => {
    const p = chrome.runtime.connect({ name: 'lhe-side-life' });
    lifePort = p;
    p.postMessage({ win: w.id, again: !!again });
    p.onDisconnect.addListener(() => { void chrome.runtime.lastError; setTimeout(() => life(true), 1000); });
  }).catch(() => {});
}
life(false);
// L'éditeur se signale dès qu'il est prêt (« lhe-review-state »). S'il a démarré après notre tentative de connexion
// (onglet rechargé, script injecté sur une page web, extension rechargée), on se reconnecte à ce moment-là.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (port || !msg || msg.type !== 'lhe-review-state' || !sender.tab || sender.id !== chrome.runtime.id) return;
  chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => { if (!port && tab && tab.id === sender.tab.id) attach(); });
});
chrome.tabs.onUpdated.addListener((id, info, tab) => { if (tab.active && info.status === 'complete') attach(); });
chrome.windows.onFocusChanged.addListener(() => { if (!port) attach(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => document.body.classList.toggle('dark', isDark()));

// --- clics et frappe → éditeur -----------------------------------------------------------------
root.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  const card = e.target.closest('.card');
  send({ type: 'click', a: btn ? btn.dataset.a || '' : null, k: card ? card.dataset.k || '' : '', inField: !!e.target.closest('textarea, input') });
});
root.addEventListener('input', (e) => {
  if (e.target.matches('textarea, input.name')) send({ type: 'input', r: e.target.dataset.r, value: e.target.value });
});
root.addEventListener('keydown', (e) => {
  if (!e.target.matches('textarea, input.name')) return;
  const mod = e.metaKey || e.ctrlKey;
  const isName = e.target.matches('input.name');
  if (e.key === 'Escape' || (e.key === 'Enter' && (isName || mod))) {
    e.preventDefault();
    send({ type: 'key', r: e.target.dataset.r, key: e.key, mod, isName });
  }
});
root.addEventListener('focusout', (e) => {
  if (!e.target.matches('input.name')) return;
  setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('input.name')) send({ type: 'blur', r: 'name' }); }, 0);
});

globalThis.LHE_SETTINGS.store.get('lhe-settings').then((o) => {
  const s = (o && o['lhe-settings']) || {};
  theme = ['light', 'dark'].includes(s.theme) ? s.theme : 'auto';
  // Langue choisie, sinon celle du navigateur.
  useLang(globalThis.LHE_SETTINGS.normalize(s).lang).then(() => { showIdle('none'); attach(); });
});

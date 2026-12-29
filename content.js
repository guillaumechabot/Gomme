/* Gomme — script de page.
 * Édition directe, images et grilles avec légende, outils de tableau, historique (⌘Z / ⇧⌘Z),
 * copier/couper/coller/dupliquer des images, sauvegarde en place (images dans ./img/)
 * et export autonome pour le partage.
 *
 * Historique : toutes les modifications passent par document.execCommand, pour que la pile
 * d'annulation native de Chrome couvre aussi bien la frappe que les images, grilles et tableaux.
 * Exception : la revue (commentaires, valider / restaurer un changement) a sa propre pile d'annulation.
 *
 * Revue à plusieurs : modes Éditer · Commenter, historique des versions (changements en rouge et vert,
 * à la demande), panneau Revue, verrou d'édition (fichier caché à côté du document), export à relire
 * ou à partager.
 */
(() => {
  'use strict';
  // Après une mise à jour de l'extension, l'ancienne copie du script reste dans les pages ouvertes, coupée de l'extension.
  // Une nouvelle copie (injectée au clic suivant) prend alors la main au lieu de s'arrêter : voir 'lhe-takeover'.
  const alive = () => { try { return !!(window.chrome && chrome.runtime && chrome.runtime.id); } catch { return false; } };
  if (window.__lheLoaded && (!window.__lheAlive || window.__lheAlive())) return;
  window.__lheLoaded = true;
  window.__lheAlive = alive;
  document.dispatchEvent(new CustomEvent('lhe-takeover'));

  // Réglages (langue, apparence, actions) lus avant de construire l'interface.
  // Un clic sur l'icône arrivé pendant la lecture est rejoué ensuite.
  const HAS_EXT = !!(window.chrome && chrome.runtime && chrome.runtime.id);
  let earlyToggles = 0;
  // « lhe-activate » (fin de la présentation) : allumer seulement, jamais éteindre.
  const earlyListener = (msg, _s, reply) => {
    if (msg && msg.type === 'lhe-toggle') { earlyToggles++; reply({ editing: true }); }
    if (msg && msg.type === 'lhe-activate') { if (!(earlyToggles % 2)) earlyToggles++; reply({ editing: true }); }
  };
  if (HAS_EXT) chrome.runtime.onMessage.addListener(earlyListener);
  const KEYS = ['lhe-settings', 'lhe-author', 'lhe-author-id'];
  new Promise((res) => {
    try { if (HAS_EXT && chrome.storage && globalThis.LHE_SETTINGS) { globalThis.LHE_SETTINGS.store.get(KEYS).then(res); return; } } catch { /* contexte invalidé */ }
    try { res({ 'lhe-settings': JSON.parse(localStorage.getItem('lhe-settings') || 'null') }); } catch { res({}); }
  }).then((STORED) => {
    // Catalogue de la langue choisie, lu avant de construire l'interface (français : rien à lire).
    const I18N = globalThis.LHE_I18N, SET0 = globalThis.LHE_SETTINGS;
    const lang = SET0 ? SET0.normalize(STORED['lhe-settings']).lang : 'fr';
    if (!I18N || !HAS_EXT) { main(STORED, {}); return; }
    I18N.load(lang).then((d) => main(STORED, d), () => main(STORED, {}));
  });

  function main(STORED, DICT) {
  const SET = globalThis.LHE_SETTINGS;
  let S = SET ? SET.normalize(STORED['lhe-settings']) : { lang: 'fr', theme: 'auto', size: 'm', actions: [], search: { engine: 'google', url: '' } };
  // Traduction : les textes sont écrits en français ; le catalogue de la langue (i18n.js, locales/) donne l'équivalent.
  // t('… {n} …', { n }) remplace les {clés} ; tn(n, 'singulier', 'pluriel', vars) choisit la forme selon la langue.
  const LANG = S.lang;
  const L10N = globalThis.LHE_I18N ? globalThis.LHE_I18N.make(LANG, DICT || {}) : null;
  const t = L10N ? L10N.t : (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s);
  const tn = L10N ? L10N.tn : (n, one, other, vars) => t(n > 1 ? other : one, { n, ...vars });
  const LOC = L10N ? L10N.loc : 'fr-FR'; // dates, heures, nombres
  const DIR = L10N ? L10N.dir : 'ltr'; // sens d'écriture de l'interface

  // ================================================================ constantes
  const HOST_ID = 'lhe-host';
  const EDIT_CSS_ID = 'lhe-edit-css';
  const MEDIA_CSS_ID = 'doc-media-css';
  const CLIP_MARK = 'data-lhe-clip';
  const MAX_W = 1600;
  const QUALITY = 0.85;
  const LOADED_AT = Date.now();
  const LOADED_TITLE = document.title; // pour reconnaître le bon fichier quand on le choisit lui-même
  const IS_EXT = !!(window.chrome && chrome.runtime && chrome.runtime.id);
  // Page web : pas de fichier à écraser, ⌘S télécharge une copie autonome.
  const IS_FILE = location.protocol === 'file:';
  const webName = () => `${(document.title || location.hostname).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 80) || 'page'} (${t('copie')}).html`;
  const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
  const K = IS_MAC ? { mod: '⌘', shift: '⇧', alt: '⌥' } : { mod: t('Ctrl+'), shift: t('Maj+'), alt: 'Alt+' };

  const docName = decodeURIComponent(location.pathname.split('/').pop() || 'document.html');
  const docBase = docName.replace(/\.[^.]+$/, '');
  const docFolderName = decodeURIComponent(location.pathname.split('/').slice(-2, -1)[0] || '');
  const docFolderPath = decodeURIComponent(location.pathname.replace(/[^/]*$/, ''));
  // Dossier du document, segment par segment.
  const FOLDER_SEGS = docFolderPath.split('/').filter(Boolean);
  // Chrome refuse de donner un de ces dossiers en entier : le dossier personnel, Bureau, Documents, Téléchargements
  // (seul le dossier lui-même est bloqué, pas ce qu'il contient). Un document posé directement dedans ne peut donc
  // pas être relié par son dossier : on relie le fichier lui-même. Les nouvelles images vont alors dans le HTML.
  const HOME_AT = FOLDER_SEGS[0] === 'Users' ? 1 : FOLDER_SEGS[1] === 'Users' ? 2 : -1; // Mac : /Users/nom ; Windows : /C:/Users/nom
  const HOME_SUB = HOME_AT >= 0 && FOLDER_SEGS.length === HOME_AT + 2 ? { Desktop: 'desktop', Documents: 'documents', Downloads: 'downloads' }[FOLDER_SEGS[HOME_AT + 1]] : null;
  const FILE_ONLY = IS_FILE && HOME_AT >= 0 && (FOLDER_SEGS.length === HOME_AT + 1 || !!HOME_SUB);
  // Dossiers que Chrome refuse entièrement, fichier compris : ~/Library sur Mac (OneDrive, pièces jointes Outlook et Teams)
  // et AppData sur Windows. Aucun sélecteur ne peut aboutir : on n'en ouvre aucun, ⌘S télécharge une copie.
  const LOCKED = IS_FILE && HOME_AT >= 0 && ['Library', 'AppData'].includes(FOLDER_SEGS[HOME_AT + 1]);
  // Noms des exports, datés au moment de l'export, dans la langue de l'interface :
  //   à relire   « rapport - 2026-12-21 14h32 - à relire.html »   (en : « … 14.32 - to review.html »)
  //   à partager « rapport - 2026-12-21 14h32 - à partager.html » (en : « … 14.32 - to share.html »)
  // Mêmes mots que le menu Exporter. On retire d'abord une date ou un suffixe déjà présents, dans les deux langues
  // et y compris les anciens (.partage, .relecture, sans revue) : jamais « - à relire - à relire.html ».
  // Suffixes reconnus : français, anglais, anciens, et ceux de la langue de l'interface (traduits). Heure : 14h32 ou 14.32.
  const SUFFIXES = ['relecture', 'autonome', 'sans revue', 'no review', 'à relire', 'à diffuser', 'à partager', 'to review', 'to share', t('à relire'), t('à partager')]
    .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const cleanBase = docBase.replace(new RegExp(`(\\.(partage|relecture)| - (${SUFFIXES})| - \\d{4}-\\d{2}-\\d{2} \\d{2}[h.]\\d{2})+$`, 'i'), '') || docBase;
  const exportStamp = (d = new Date()) => {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` + t('{h}h{m}', { h: p(d.getHours()), m: p(d.getMinutes()) });
  };
  // Sur le web, la base est le titre de la page (lu au moment de l'export).
  const exportBase = () => IS_FILE ? cleanBase : webName().slice(0, -` (${t('copie')}).html`.length);
  const reviewName = () => `${exportBase()} - ${exportStamp()} - ${t('à relire')}.html`;
  const shareName = () => `${exportBase()} - ${exportStamp()} - ${t('à partager')}.html`;
  const docDirKey =location.protocol + '//' + location.host + decodeURIComponent(location.pathname.replace(/[^/]*$/, ''));
  const slug = docBase.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'doc';

  const st = {
    editing: false,
    autoOnAt: 0,          // heure de l'activation déclenchée par l'ouverture du panneau
    dirty: false,
    range: null,          // dernière position du curseur dans le document
    selected: null,       // figure ou grille sélectionnée
    dir: null,            // FileSystemDirectoryHandle du dossier du document
    lastWrite: null,      // lastModified du fichier après notre dernière écriture
    pending: new Map(),   // blob: URL -> { blob, path } (images pas encore écrites sur le disque)
    seq: 0,
    scriptWarned: false,
    diffOn: false,        // changements affichés en rouge et vert (page en lecture seule)
  };

  // Revue à plusieurs (voir la section « revue »).
  const rv = {
    author: '', mode: 'edit', threads: [],
    undo: [], redo: [], nativeAt: 0,
    panel: false, filter: 'open', focus: null, scrollFocus: false, draft: null, reply: null, typed: {}, focusInput: false,
    others: [], lockFile: null, lockSince: 0, beat: 0, lockAck: false,
    id: '', naming: false,
    // Historique des versions (voir « instantanés ») : référence choisie, changements calculés, blocs validés.
    docId: '', snaps: [], acked: {}, ref: null, changes: [],
  };
  // Panneau Revue dans le panneau latéral de Chrome : port de connexion, et repli dans la page si Chrome refuse.
  const SIDE = { port: null, fallback: true };
  // Glisser-déplacer d'une image / grille dans le document.
  const drag = { el: null, x: 0, y: 0, on: false, blocks: null, target: null, before: false };

  // ================================================================ styles injectés dans le document
  // Conservés à la sauvegarde : mise en forme des images et grilles.
  const MEDIA_CSS = `
.doc-figure{margin:1.5em 0;padding:0}
.doc-figure img{display:block;width:100%;height:auto;border-radius:6px}
.doc-figure figcaption{margin-top:.5em;font-size:.875em;line-height:1.4;color:#6b7280}
.doc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1em;margin:1.5em 0;align-items:start}
.doc-grid[data-cols="1"]{grid-template-columns:minmax(0,1fr)}
.doc-grid[data-cols="3"]{grid-template-columns:repeat(3,minmax(0,1fr))}
.doc-grid[data-cols="4"]{grid-template-columns:repeat(4,minmax(0,1fr))}
.doc-grid>.doc-figure{margin:0}
@media (max-width:640px){.doc-grid,.doc-grid[data-cols]{grid-template-columns:minmax(0,1fr)}}
@media print{.doc-figure,.doc-grid{break-inside:avoid}}
mark{background:#fef08a;color:inherit;border-radius:2px;padding:0 .08em}`;

  // Temporaires : visibles uniquement pendant l'édition, jamais enregistrés.
  const EDIT_CSS = `
body[contenteditable="true"]{outline:none;caret-color:#2563eb}
body[contenteditable="true"] .doc-figure img{cursor:pointer}
body[contenteditable="true"] .doc-figure figcaption{min-height:1.4em;cursor:text}
body[contenteditable="true"] .doc-figure figcaption:empty::before{content:"${t('Légende (optionnelle)')}";color:#a1a1aa}
body[contenteditable="true"] td:focus-within,body[contenteditable="true"] th:focus-within{box-shadow:inset 0 0 0 1.5px #93c5fd}
html[data-lhe-mode="comment"] body[contenteditable="true"]{caret-color:#d97706}
body[contenteditable="true"] span.lhe-c,body[contenteditable="true"] :is(img,figure)[data-lhe-c]{cursor:pointer}
span.lhe-c[data-lhe-draft]{background:#F3E6BC;box-shadow:inset 0 -2px 0 #C9A23F}
[data-lhe-flash]{outline:2px solid #2563eb;outline-offset:2px;border-radius:2px}
[data-lhe-c][data-lhe-flash]{outline-color:#2563eb;outline-offset:3px}
[data-lhe-drag]{opacity:.35}
html[data-lhe-dragging],html[data-lhe-dragging] *{cursor:grabbing !important;user-select:none !important}`;

  // Revue : conservée dans la copie de travail (lisible même sans l'extension), retirée de l'export pour partage.
  const REVIEW_ID = 'lhe-review';
  const REVIEW_CSS_ID = 'lhe-review-css';
  const REVIEW_CSS = `
ins.lhe-ins{color:inherit;background:#EBF1F6;text-decoration:none;border-bottom:1.5px solid #5E83A3}
del.lhe-del{color:#7A2E1D;background:#F9ECE9;text-decoration:line-through;text-decoration-color:#C0563E}
span.lhe-c{background:#FAF3DC;box-shadow:inset 0 -2px 0 #C9A23F}
span.lhe-c[data-lhe-done]{background:none;box-shadow:none}
:is(figure,table)[data-lhe-c]{outline:2px solid #C9A23F;outline-offset:3px;border-radius:6px}
img[data-lhe-c]{outline:2px solid #C9A23F;outline-offset:3px;border-radius:4px}
:is(img,figure,table)[data-lhe-c][data-lhe-done]{outline:none}`;
  // Changements affichés dans Gomme : ajoutés seulement pendant l'affichage, jamais enregistrés.
  const DIFF_CSS_ID = 'lhe-diff-css';
  const DIFF_CSS = `
[data-lhe-d-hide],[data-lhe-d-orig]{display:none !important}
.lhe-d-del+.lhe-d-ins{margin-left:3px}
.lhe-d-del{color:#7A2E1D;background:#F9ECE9;text-decoration:line-through;text-decoration-color:#C0563E}
.lhe-d-ins{color:inherit;background:#EBF1F6;text-decoration:none;border-bottom:1.5px solid #5E83A3}
[data-lhe-d="add"]{background:#EBF1F6;box-shadow:-3px 0 0 #5E83A3}:is(img,figure)[data-lhe-d="add"]{background:none;box-shadow:none;outline:2px solid #5E83A3;outline-offset:3px}
[data-lhe-d="img"]{outline:2px solid #5E83A3;outline-offset:3px}
.lhe-d-ghost{display:block;color:#7A2E1D;background:#F9ECE9;box-shadow:-3px 0 0 #C0563E;padding:4px 8px;margin:8px 0;text-decoration:line-through;text-decoration-color:#C0563E}
[data-lhe-dk]{cursor:pointer}`;

  const ensureStyle = (id, css) => {
    if (document.getElementById(id)) return;
    const el = document.createElement('style');
    el.id = id;
    el.textContent = css;
    document.head.appendChild(el);
  };

  // ================================================================ icônes (trait 1.5, 16 px)
  const ri = (d, size = 16, flip = false) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"${flip ? ' style="transform:scaleX(-1)"' : ''}>${d}</svg>`;
  // Icônes : Remix Icon v4.9.1 (remixicon.com, Remix Icon License 1.0 : usage dans un produit autorisé, sans attribution requise).
  // Formes pleines sur une grille de 24 px, couleur du texte (currentColor).
  const I = {
    undo: ri('<path d="M5.82843 6.99955L8.36396 9.53509L6.94975 10.9493L2 5.99955L6.94975 1.0498L8.36396 2.46402L5.82843 4.99955H13C17.4183 4.99955 21 8.58127 21 12.9996C21 17.4178 17.4183 20.9996 13 20.9996H4V18.9996H13C16.3137 18.9996 19 16.3133 19 12.9996C19 9.68584 16.3137 6.99955 13 6.99955H5.82843Z"/>'),
    redo: ri('<path d="M18.1716 6.99955H11C7.68629 6.99955 5 9.68584 5 12.9996C5 16.3133 7.68629 18.9996 11 18.9996H20V20.9996H11C6.58172 20.9996 3 17.4178 3 12.9996C3 8.58127 6.58172 4.99955 11 4.99955H18.1716L15.636 2.46402L17.0503 1.0498L22 5.99955L17.0503 10.9493L15.636 9.53509L18.1716 6.99955Z"/>'),
    image: ri('<path d="M2.9918 21C2.44405 21 2 20.5551 2 20.0066V3.9934C2 3.44476 2.45531 3 2.9918 3H21.0082C21.556 3 22 3.44495 22 3.9934V20.0066C22 20.5552 21.5447 21 21.0082 21H2.9918ZM20 15V5H4V19L14 9L20 15ZM20 17.8284L14 11.8284L6.82843 19H20V17.8284ZM8 11C6.89543 11 6 10.1046 6 9C6 7.89543 6.89543 7 8 7C9.10457 7 10 7.89543 10 9C10 10.1046 9.10457 11 8 11Z"/>'),
    grid: ri('<path d="M21 3C21.5523 3 22 3.44772 22 4V20C22 20.5523 21.5523 21 21 21H3C2.44772 21 2 20.5523 2 20V4C2 3.44772 2.44772 3 3 3H21ZM11 13H4V19H11V13ZM20 13H13V19H20V13ZM11 5H4V11H11V5ZM20 5H13V11H20V5Z"/>'),
    share: ri('<path d="M13 14H11C7.54202 14 4.53953 15.9502 3.03239 18.8107C3.01093 18.5433 3 18.2729 3 18C3 12.4772 7.47715 8 13 8V2.5L23.5 11L13 19.5V14ZM11 12H15V15.3078L20.3214 11L15 6.69224V10H13C10.5795 10 8.41011 11.0749 6.94312 12.7735C8.20873 12.2714 9.58041 12 11 12Z"/>'),
    help: ri('<path d="M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20ZM11 15H13V17H11V15ZM13 13.3551V14H11V12.5C11 11.9477 11.4477 11.5 12 11.5C12.8284 11.5 13.5 10.8284 13.5 10C13.5 9.17157 12.8284 8.5 12 8.5C11.2723 8.5 10.6656 9.01823 10.5288 9.70577L8.56731 9.31346C8.88637 7.70919 10.302 6.5 12 6.5C13.933 6.5 15.5 8.067 15.5 10C15.5 11.5855 14.4457 12.9248 13 13.3551Z"/>'),
    done: ri('<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z"/>'),
    trash: ri('<path d="M17 6H22V8H20V21C20 21.5523 19.5523 22 19 22H5C4.44772 22 4 21.5523 4 21V8H2V6H7V3C7 2.44772 7.44772 2 8 2H16C16.5523 2 17 2.44772 17 3V6ZM18 8H6V20H18V8ZM9 11H11V17H9V11ZM13 11H15V17H13V11ZM9 4V6H15V4H9Z"/>'),
    left: ri('<path d="M10.8284 12.0007L15.7782 16.9504L14.364 18.3646L8 12.0007L14.364 5.63672L15.7782 7.05093L10.8284 12.0007Z"/>'),
    right: ri('<path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z"/>'),
    up: ri('<path d="M11.9999 10.8284L7.0502 15.7782L5.63599 14.364L11.9999 8L18.3639 14.364L16.9497 15.7782L11.9999 10.8284Z"/>'),
    down: ri('<path d="M11.9999 13.1714L16.9497 8.22168L18.3639 9.63589L11.9999 15.9999L5.63599 9.63589L7.0502 8.22168L11.9999 13.1714Z"/>'),
    plus: ri('<path d="M11 11V5H13V11H19V13H13V19H11V13H5V11H11Z"/>'),
    copy: ri('<path d="M6.9998 6V3C6.9998 2.44772 7.44752 2 7.9998 2H19.9998C20.5521 2 20.9998 2.44772 20.9998 3V17C20.9998 17.5523 20.5521 18 19.9998 18H16.9998V20.9991C16.9998 21.5519 16.5499 22 15.993 22H4.00666C3.45059 22 3 21.5554 3 20.9991L3.0026 7.00087C3.0027 6.44811 3.45264 6 4.00942 6H6.9998ZM5.00242 8L5.00019 20H14.9998V8H5.00242ZM8.9998 6H16.9998V16H18.9998V4H8.9998V6Z"/>'),
    pen: ri('<path d="M6.41421 15.89L16.5563 5.74785L15.1421 4.33363L5 14.4758V15.89H6.41421ZM7.24264 17.89H3V13.6473L14.435 2.21231C14.8256 1.82179 15.4587 1.82179 15.8492 2.21231L18.6777 5.04074C19.0682 5.43126 19.0682 6.06443 18.6777 6.45495L7.24264 17.89ZM3 19.89H21V21.89H3V19.89Z"/>'),
    search: ri('<path d="M18.031 16.6168L22.3137 20.8995L20.8995 22.3137L16.6168 18.031C15.0769 19.263 13.124 20 11 20C6.032 20 2 15.968 2 11C2 6.032 6.032 2 11 2C15.968 2 20 6.032 20 11C20 13.124 19.263 15.0769 18.031 16.6168ZM16.0247 15.8748C17.2475 14.6146 18 12.8956 18 11C18 7.1325 14.8675 4 11 4C7.1325 4 4 7.1325 4 11C4 14.8675 7.1325 18 11 18C12.8956 18 14.6146 17.2475 15.8748 16.0247L16.0247 15.8748Z"/>'),
    highlight: ri('<path d="M15.2427 4.5115L8.50547 11.2487L7.79836 13.37L6.7574 14.411L9.58583 17.2394L10.6268 16.1985L12.7481 15.4914L19.4853 8.75414L15.2427 4.5115ZM21.6066 8.04704C21.9972 8.43756 21.9972 9.07073 21.6066 9.46125L13.8285 17.2394L11.7071 17.9465L10.2929 19.3607C9.90241 19.7513 9.26925 19.7513 8.87872 19.3607L4.63608 15.1181C4.24556 14.7276 4.24556 14.0944 4.63608 13.7039L6.0503 12.2897L6.7574 10.1684L14.5356 2.39018C14.9261 1.99966 15.5593 1.99966 15.9498 2.39018L21.6066 8.04704ZM15.2427 7.33993L16.6569 8.75414L11.7071 13.7039L10.2929 12.2897L15.2427 7.33993ZM4.28253 16.8859L7.11096 19.7143L5.69674 21.1285L1.4541 19.7143L4.28253 16.8859Z"/>'),
    link: ri('<path d="M18.3638 15.5355L16.9496 14.1213L18.3638 12.7071C20.3164 10.7545 20.3164 7.58866 18.3638 5.63604C16.4112 3.68341 13.2453 3.68341 11.2927 5.63604L9.87849 7.05025L8.46428 5.63604L9.87849 4.22182C12.6122 1.48815 17.0443 1.48815 19.778 4.22182C22.5117 6.95549 22.5117 11.3876 19.778 14.1213L18.3638 15.5355ZM15.5353 18.364L14.1211 19.7782C11.3875 22.5118 6.95531 22.5118 4.22164 19.7782C1.48797 17.0445 1.48797 12.6123 4.22164 9.87868L5.63585 8.46446L7.05007 9.87868L5.63585 11.2929C3.68323 13.2455 3.68323 16.4113 5.63585 18.364C7.58847 20.3166 10.7543 20.3166 12.7069 18.364L14.1211 16.9497L15.5353 18.364ZM14.8282 7.75736L16.2425 9.17157L9.17139 16.2426L7.75717 14.8284L14.8282 7.75736Z"/>'),
    more: ri('<path d="M4.5 10.5C3.675 10.5 3 11.175 3 12C3 12.825 3.675 13.5 4.5 13.5C5.325 13.5 6 12.825 6 12C6 11.175 5.325 10.5 4.5 10.5ZM19.5 10.5C18.675 10.5 18 11.175 18 12C18 12.825 18.675 13.5 19.5 13.5C20.325 13.5 21 12.825 21 12C21 11.175 20.325 10.5 19.5 10.5ZM12 10.5C11.175 10.5 10.5 11.175 10.5 12C10.5 12.825 11.175 13.5 12 13.5C12.825 13.5 13.5 12.825 13.5 12C13.5 11.175 12.825 10.5 12 10.5Z"/>'),
    comment: ri('<path d="M7.29117 20.8242L2 22L3.17581 16.7088C2.42544 15.3056 2 13.7025 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C10.2975 22 8.6944 21.5746 7.29117 20.8242ZM7.58075 18.711L8.23428 19.0605C9.38248 19.6745 10.6655 20 12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 13.3345 4.32549 14.6175 4.93949 15.7657L5.28896 16.4192L4.63416 19.3658L7.58075 18.711Z"/>'),
    gear: ri('<path d="M3.33946 17.0002C2.90721 16.2515 2.58277 15.4702 2.36133 14.6741C3.3338 14.1779 3.99972 13.1668 3.99972 12.0002C3.99972 10.8345 3.3348 9.824 2.36353 9.32741C2.81025 7.71651 3.65857 6.21627 4.86474 4.99001C5.7807 5.58416 6.98935 5.65534 7.99972 5.072C9.01009 4.48866 9.55277 3.40635 9.4962 2.31604C11.1613 1.8846 12.8847 1.90004 14.5031 2.31862C14.4475 3.40806 14.9901 4.48912 15.9997 5.072C17.0101 5.65532 18.2187 5.58416 19.1346 4.99007C19.7133 5.57986 20.2277 6.25151 20.66 7.00021C21.0922 7.7489 21.4167 8.53025 21.6381 9.32628C20.6656 9.82247 19.9997 10.8336 19.9997 12.0002C19.9997 13.166 20.6646 14.1764 21.6359 14.673C21.1892 16.2839 20.3409 17.7841 19.1347 19.0104C18.2187 18.4163 17.0101 18.3451 15.9997 18.9284C14.9893 19.5117 14.4467 20.5941 14.5032 21.6844C12.8382 22.1158 11.1148 22.1004 9.49633 21.6818C9.55191 20.5923 9.00929 19.5113 7.99972 18.9284C6.98938 18.3451 5.78079 18.4162 4.86484 19.0103C4.28617 18.4205 3.77172 17.7489 3.33946 17.0002ZM8.99972 17.1964C10.0911 17.8265 10.8749 18.8227 11.2503 19.9659C11.7486 20.0133 12.2502 20.014 12.7486 19.9675C13.1238 18.8237 13.9078 17.8268 14.9997 17.1964C16.0916 16.5659 17.347 16.3855 18.5252 16.6324C18.8146 16.224 19.0648 15.7892 19.2729 15.334C18.4706 14.4373 17.9997 13.2604 17.9997 12.0002C17.9997 10.74 18.4706 9.5632 19.2729 8.6665C19.1688 8.4405 19.0538 8.21822 18.9279 8.00021C18.802 7.78219 18.667 7.57148 18.5233 7.36842C17.3457 7.61476 16.0911 7.43414 14.9997 6.80405C13.9083 6.17395 13.1246 5.17768 12.7491 4.03455C12.2509 3.98714 11.7492 3.98646 11.2509 4.03292C10.8756 5.17671 10.0916 6.17364 8.99972 6.80405C7.9078 7.43447 6.65245 7.61494 5.47428 7.36803C5.18485 7.77641 4.93463 8.21117 4.72656 8.66637C5.52881 9.56311 5.99972 10.74 5.99972 12.0002C5.99972 13.2604 5.52883 14.4372 4.72656 15.3339C4.83067 15.5599 4.94564 15.7822 5.07152 16.0002C5.19739 16.2182 5.3324 16.4289 5.47612 16.632C6.65377 16.3857 7.90838 16.5663 8.99972 17.1964ZM11.9997 15.0002C10.3429 15.0002 8.99972 13.6571 8.99972 12.0002C8.99972 10.3434 10.3429 9.00021 11.9997 9.00021C13.6566 9.00021 14.9997 10.3434 14.9997 12.0002C14.9997 13.6571 13.6566 15.0002 11.9997 15.0002ZM11.9997 13.0002C12.552 13.0002 12.9997 12.5525 12.9997 12.0002C12.9997 11.4479 12.552 11.0002 11.9997 11.0002C11.4474 11.0002 10.9997 11.4479 10.9997 12.0002C10.9997 12.5525 11.4474 13.0002 11.9997 13.0002Z"/>'),
    x: ri('<path d="M11.9997 10.5865L16.9495 5.63672L18.3637 7.05093L13.4139 12.0007L18.3637 16.9504L16.9495 18.3646L11.9997 13.4149L7.04996 18.3646L5.63574 16.9504L10.5855 12.0007L5.63574 7.05093L7.04996 5.63672L11.9997 10.5865Z"/>'),
    minus: ri('<path d="M5 11V13H19V11H5Z"/>'),
    cut: ri('<path d="M10 5.9967C10 6.7292 9.80311 7.41571 9.45936 8.0062L12 10.5825L18.7279 3.85457C19.509 3.07352 20.7753 3.07352 21.5563 3.85457L9.44618 15.9647C9.79807 16.5603 10 17.2549 10 17.9967C10 20.2058 8.20914 21.9967 6 21.9967C3.79086 21.9967 2 20.2058 2 17.9967C2 15.7876 3.79086 13.9967 6 13.9967C6.74181 13.9967 7.43645 14.1986 8.03197 14.5505L10.5858 11.9967L8.03197 9.44289C7.43645 9.79478 6.74181 9.9967 6 9.9967C3.79086 9.9967 2 8.20584 2 5.9967C2 3.78756 3.79086 1.9967 6 1.9967C8.20914 1.9967 10 3.78756 10 5.9967ZM8 5.9967C8 4.89213 7.10457 3.9967 6 3.9967C4.89543 3.9967 4 4.89213 4 5.9967C4 7.10127 4.89543 7.9967 6 7.9967C7.10457 7.9967 8 7.10127 8 5.9967ZM21.5563 20.1388C20.7753 20.9199 19.509 20.9199 18.7279 20.1388L13.4113 14.8222L14.8255 13.408L21.5563 20.1388ZM16 10.9967H18V12.9967H16V10.9967ZM20 10.9967H22V12.9967H20V10.9967ZM6 10.9967H8V12.9967H6V10.9967ZM2 10.9967H4V12.9967H2V10.9967ZM6 19.9967C7.10457 19.9967 8 19.1013 8 17.9967C8 16.8921 7.10457 15.9967 6 15.9967C4.89543 15.9967 4 16.8921 4 17.9967C4 19.1013 4.89543 19.9967 6 19.9967Z"/>'),
    paste: ri('<path d="M7 4V2H17V4H20.0066C20.5552 4 21 4.44495 21 4.9934V21.0066C21 21.5552 20.5551 22 20.0066 22H3.9934C3.44476 22 3 21.5551 3 21.0066V4.9934C3 4.44476 3.44495 4 3.9934 4H7ZM7 6H5V20H19V6H17V8H7V6ZM9 4V6H15V4H9Z"/>'),
    pastePlain: ri('<path d="M21 8V20.9932C21 21.5501 20.5552 22 20.0066 22H3.9934C3.44495 22 3 21.556 3 21.0082V2.9918C3 2.45531 3.4487 2 4.00221 2H14.9968L21 8ZM19 9H14V4H5V20H19V9ZM8 7H11V9H8V7ZM8 11H16V13H8V11ZM8 15H16V17H8V15Z"/>'),
    despace: ri('<path d="M7 17H17V14.5L20.5 18L17 21.5V19H7V21.5L3.5 18L7 14.5V17ZM13 6V15H11V6H5V4H19V6H13Z"/>'),
    ai: ri('<path d="M17.0007 1.20825 18.3195 3.68108 20.7923 4.99992 18.3195 6.31876 17.0007 8.79159 15.6818 6.31876 13.209 4.99992 15.6818 3.68108 17.0007 1.20825ZM10.6673 9.33325 15.6673 11.9999 10.6673 14.6666 8.00065 19.6666 5.33398 14.6666.333984 11.9999 5.33398 9.33325 8.00065 4.33325 10.6673 9.33325ZM11.4173 11.9999 9.18905 10.8115 8.00065 8.58325 6.81224 10.8115 4.58398 11.9999 6.81224 13.1883 8.00065 15.4166 9.18905 13.1883 11.4173 11.9999ZM19.6673 16.3333 18.0007 13.2083 16.334 16.3333 13.209 17.9999 16.334 19.6666 18.0007 22.7916 19.6673 19.6666 22.7923 17.9999 19.6673 16.3333Z"/>'),
    bold: ri('<path d="M8 11H12.5C13.8807 11 15 9.88071 15 8.5C15 7.11929 13.8807 6 12.5 6H8V11ZM18 15.5C18 17.9853 15.9853 20 13.5 20H6V4H12.5C14.9853 4 17 6.01472 17 8.5C17 9.70431 16.5269 10.7981 15.7564 11.6058C17.0979 12.3847 18 13.837 18 15.5ZM8 13V18H13.5C14.8807 18 16 16.8807 16 15.5C16 14.1193 14.8807 13 13.5 13H8Z"/>'),
    italic: ri('<path d="M15 20H7V18H9.92661L12.0425 6H9V4H17V6H14.0734L11.9575 18H15V20Z"/>'),
    underline: ri('<path d="M8 3V12C8 14.2091 9.79086 16 12 16C14.2091 16 16 14.2091 16 12V3H18V12C18 15.3137 15.3137 18 12 18C8.68629 18 6 15.3137 6 12V3H8ZM4 20H20V22H4V20Z"/>'),
    heading: ri('<path d="M17 11V4H19V21H17V13H7V21H5V4H7V11H17Z"/>'),
    quotes: ri('<path d="M4.58341 17.3211C3.55316 16.2274 3 15 3 13.0103C3 9.51086 5.45651 6.37366 9.03059 4.82318L9.92328 6.20079C6.58804 8.00539 5.93618 10.346 5.67564 11.822C6.21263 11.5443 6.91558 11.4466 7.60471 11.5105C9.40908 11.6778 10.8312 13.159 10.8312 15C10.8312 16.933 9.26416 18.5 7.33116 18.5C6.2581 18.5 5.23196 18.0095 4.58341 17.3211ZM14.5834 17.3211C13.5532 16.2274 13 15 13 13.0103C13 9.51086 15.4565 6.37366 19.0306 4.82318L19.9233 6.20079C16.588 8.00539 15.9362 10.346 15.6756 11.822C16.2126 11.5443 16.9156 11.4466 17.6047 11.5105C19.4091 11.6778 20.8312 13.159 20.8312 15C20.8312 16.933 19.2642 18.5 17.3312 18.5C16.2581 18.5 15.232 18.0095 14.5834 17.3211Z"/>'),
    textCase: ri('<path d="M11.246 15H4.75416L2.75416 20H0.600098L7.0001 4H9.0001L15.4001 20H13.246L11.246 15ZM10.446 13L8.0001 6.88516L5.55416 13H10.446ZM21.0001 12.5351V12H23.0001V20H21.0001V19.4649C20.4118 19.8052 19.7287 20 19.0001 20C16.791 20 15.0001 18.2091 15.0001 16C15.0001 13.7909 16.791 12 19.0001 12C19.7287 12 20.4118 12.1948 21.0001 12.5351ZM19.0001 18C20.1047 18 21.0001 17.1046 21.0001 16C21.0001 14.8954 20.1047 14 19.0001 14C17.8955 14 17.0001 14.8954 17.0001 16C17.0001 17.1046 17.8955 18 19.0001 18Z"/>'),
    plain: ri('<path d="M12.6512 14.0654L11.6047 20H9.57389L10.9247 12.339L3.51465 4.92892L4.92886 3.51471L20.4852 19.0711L19.071 20.4853L12.6512 14.0654ZM11.7727 7.53009L12.0425 5.99999H10.2426L8.24257 3.99999H19.9999V5.99999H14.0733L13.4991 9.25652L11.7727 7.53009Z"/>'),
    file: ri('<path d="M9 2.00318V2H19.9978C20.5513 2 21 2.45531 21 2.9918V21.0082C21 21.556 20.5551 22 20.0066 22H3.9934C3.44476 22 3 21.5501 3 20.9932V8L9 2.00318ZM5.82918 8H9V4.83086L5.82918 8ZM11 4V9C11 9.55228 10.5523 10 10 10H5V20H19V4H11Z"/>'),
    // Revue : un carré dont la moitié droite est pleine (layout-column-fill retourné).
    panel: ri('<path d="M12 5V19H19V5H12ZM4 3H20C20.5523 3 21 3.44772 21 4V20C21 20.5523 20.5523 21 20 21H4C3.44772 21 3 20.5523 3 20V4C3 3.44772 3.44772 3 4 3Z"/>', 18, true),
    diff: ri('<path d="M15 4H5V20H19V8H15V4ZM3 2.9918C3 2.44405 3.44749 2 3.9985 2H16L20.9997 7L21 20.9925C21 21.5489 20.5551 22 20.0066 22H3.9934C3.44476 22 3 21.5447 3 21.0082V2.9918ZM17.6569 12L14.1213 15.5355L12.7071 14.1213L14.8284 12L12.7071 9.87868L14.1213 8.46447L17.6569 12ZM6.34315 12L9.87868 8.46447L11.2929 9.87868L9.17157 12L11.2929 14.1213L9.87868 15.5355L6.34315 12Z"/>'),
    eye: ri('<path d="M12.0003 3C17.3924 3 21.8784 6.87976 22.8189 12C21.8784 17.1202 17.3924 21 12.0003 21C6.60812 21 2.12215 17.1202 1.18164 12C2.12215 6.87976 6.60812 3 12.0003 3ZM12.0003 19C16.2359 19 19.8603 16.052 20.7777 12C19.8603 7.94803 16.2359 5 12.0003 5C7.7646 5 4.14022 7.94803 3.22278 12C4.14022 16.052 7.7646 19 12.0003 19ZM12.0003 16.5C9.51498 16.5 7.50026 14.4853 7.50026 12C7.50026 9.51472 9.51498 7.5 12.0003 7.5C14.4855 7.5 16.5003 9.51472 16.5003 12C16.5003 14.4853 14.4855 16.5 12.0003 16.5ZM12.0003 14.5C13.381 14.5 14.5003 13.3807 14.5003 12C14.5003 10.6193 13.381 9.5 12.0003 9.5C10.6196 9.5 9.50026 10.6193 9.50026 12C9.50026 13.3807 10.6196 14.5 12.0003 14.5Z"/>'),
    eyeOff: ri('<path d="M17.8827 19.2968C16.1814 20.3755 14.1638 21.0002 12.0003 21.0002C6.60812 21.0002 2.12215 17.1204 1.18164 12.0002C1.61832 9.62282 2.81932 7.5129 4.52047 5.93457L1.39366 2.80777L2.80788 1.39355L22.6069 21.1925L21.1927 22.6068L17.8827 19.2968ZM5.9356 7.3497C4.60673 8.56015 3.6378 10.1672 3.22278 12.0002C4.14022 16.0521 7.7646 19.0002 12.0003 19.0002C13.5997 19.0002 15.112 18.5798 16.4243 17.8384L14.396 15.8101C13.7023 16.2472 12.8808 16.5002 12.0003 16.5002C9.51498 16.5002 7.50026 14.4854 7.50026 12.0002C7.50026 11.1196 7.75317 10.2981 8.19031 9.60442L5.9356 7.3497ZM12.9139 14.328L9.67246 11.0866C9.5613 11.3696 9.50026 11.6777 9.50026 12.0002C9.50026 13.3809 10.6196 14.5002 12.0003 14.5002C12.3227 14.5002 12.6309 14.4391 12.9139 14.328ZM20.8068 16.5925L19.376 15.1617C20.0319 14.2268 20.5154 13.1586 20.7777 12.0002C19.8603 7.94818 16.2359 5.00016 12.0003 5.00016C11.1544 5.00016 10.3329 5.11773 9.55249 5.33818L7.97446 3.76015C9.22127 3.26959 10.5793 3.00016 12.0003 3.00016C17.3924 3.00016 21.8784 6.87992 22.8189 12.0002C22.5067 13.6998 21.8038 15.2628 20.8068 16.5925ZM11.7229 7.50857C11.8146 7.50299 11.9071 7.50016 12.0003 7.50016C14.4855 7.50016 16.5003 9.51488 16.5003 12.0002C16.5003 12.0933 16.4974 12.1858 16.4919 12.2775L11.7229 7.50857Z"/>'),
    lang: ri('<path d="M18.5 10L22.9 21H20.745L19.544 18H15.454L14.255 21H12.101L16.5 10H18.5ZM10 2V4H16V6L14.0322 6.0006C13.2425 8.36616 11.9988 10.5057 10.4115 12.301C11.1344 12.9457 11.917 13.5176 12.7475 14.0079L11.9969 15.8855C10.9237 15.2781 9.91944 14.5524 8.99961 13.7249C7.21403 15.332 5.10914 16.5553 2.79891 17.2734L2.26257 15.3442C4.2385 14.7203 6.04543 13.6737 7.59042 12.3021C6.46277 11.0281 5.50873 9.57985 4.76742 8.00028L7.00684 8.00037C7.57018 9.03885 8.23979 10.0033 8.99967 10.877C10.2283 9.46508 11.2205 7.81616 11.9095 6.00101L2 6V4H8V2H10ZM17.5 12.8852L16.253 16H18.745L17.5 12.8852Z"/>'),
    help: ri('<path d="M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20ZM11 15H13V17H11V15ZM13 13.3551V14H11V12.5C11 11.9477 11.4477 11.5 12 11.5C12.8284 11.5 13.5 10.8284 13.5 10C13.5 9.17157 12.8284 8.5 12 8.5C11.2723 8.5 10.6656 9.01823 10.5288 9.70577L8.56731 9.31346C8.88637 7.70919 10.302 6.5 12 6.5C13.933 6.5 15.5 8.067 15.5 10C15.5 11.5855 14.4457 12.9248 13 13.3551Z"/>'),
    sliders: ri('<path d="M5 7C5 6.17157 5.67157 5.5 6.5 5.5C7.32843 5.5 8 6.17157 8 7C8 7.82843 7.32843 8.5 6.5 8.5C5.67157 8.5 5 7.82843 5 7ZM6.5 3.5C4.567 3.5 3 5.067 3 7C3 8.933 4.567 10.5 6.5 10.5C8.433 10.5 10 8.933 10 7C10 5.067 8.433 3.5 6.5 3.5ZM12 8H20V6H12V8ZM16 17C16 16.1716 16.6716 15.5 17.5 15.5C18.3284 15.5 19 16.1716 19 17C19 17.8284 18.3284 18.5 17.5 18.5C16.6716 18.5 16 17.8284 16 17ZM17.5 13.5C15.567 13.5 14 15.067 14 17C14 18.933 15.567 20.5 17.5 20.5C19.433 20.5 21 18.933 21 17C21 15.067 19.433 13.5 17.5 13.5ZM4 16V18H12V16H4Z"/>', 17),
    // Marque : le logo PNG de l'extension (icons/32.png), intégré ici : une page web ne peut pas lire les fichiers
    // de l'extension sans les exposer à tous les sites (web_accessible_resources), ce qu'on évite.
    brand: '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABJ2lDQ1BJQ0MgUHJvZmlsZQAAGJV9kD1Lw1AUhp9owQ9aHMwg6NChg4NKERFxazsUwSFEBatTmqZRaNNLErHuujm4uomLf0D0ZygIDuIvcBJBZ89NLamKHnh5H957uPfcA8azo1QrU4R2EId2tZzfru3kR17IksNklWnHjVTJstaR6vv3+njE0P4wr+/6ff5vjTW8yBV/FRVcFcZgmMLWYaw0N4TNUIYS7mr2e3yqud7ji6Rn064IXwvP1gfYH+B268D9eldPnPWCrQ3xUdEMETZVyn/0LCU9FToojgjZx2ePmDwlSRQtPOE1AlwWmBNepCha1vv8uac061zCyjsMn6VZ/RxuT2DqKc0K8seJY7i5U07oJFFGNNRswtsV5GoweQ/ju/3FfgJQN0sLUn0AHQAAADhlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAAqACAAQAAAABAAAAMKADAAQAAAABAAAAMAAAAAD4/042AAABn2lUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iWE1QIENvcmUgNi4wLjAiPgogICA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPgogICAgICA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIgogICAgICAgICAgICB4bWxuczpleGlmPSJodHRwOi8vbnMuYWRvYmUuY29tL2V4aWYvMS4wLyI+CiAgICAgICAgIDxleGlmOlBpeGVsWERpbWVuc2lvbj4xNTUwPC9leGlmOlBpeGVsWERpbWVuc2lvbj4KICAgICAgICAgPGV4aWY6UGl4ZWxZRGltZW5zaW9uPjE1NTA8L2V4aWY6UGl4ZWxZRGltZW5zaW9uPgogICAgICA8L3JkZjpEZXNjcmlwdGlvbj4KICAgPC9yZGY6UkRGPgo8L3g6eG1wbWV0YT4KSDBk2wAAEWVJREFUaAXtWQmQXNV1PX/pdfZ9k2ZGEkK7hCQkgUASkhBWAiYmNglUqlKuLEY2SYA4hthOqogTFxCHOLazmdgUJVNJwCZYLgmEAAmMJBYjAdpnNCPNTM/a0zO9b//3759zX88gsdgWEimXq/Kk3/3793vvbufee14P8P/jV+sB7f9K/D0PPDrb4/HeUihgsVNw7GKxsD+fHt/xyEN/Gf84ZX7sBnz2s/f7m5ctucdy8BeFoltboAVuUYOm8YJ9ys0mv/qvf7ftfz4uIz5WA+77x8eXaEbFd9IWNiQTSSruUGkNruvCpcYerw+m7rqGk/lOLtT1V48++vfJSzXEuNQNptd/9VtPfc7Wyh5PZAoLMpkc8rk0IgMnYedT8JXXcJoBx7bhOK5m+MvWGBU1m1eu2nD40MHnRqb3uJj3S47A3V//bou/ovnhXAG3JxI5KlhEInwWZw79BI2zlqOmbQEmhntR3zYf/mA1v7cAzUUgEIAJO1a0U1/+7t9u+/eLUV7WXFIE7vvm079heCufTOecDbG4QKaI0In9OP3qk3CsDLfX4SurRUXdDCQj/QQTYRSo5DwXNqNRcHW/6QvetHL91ssXLlix/8ibL6VFqY8yLioCT95zT8Bt7fzrw3r7l8bTBdPOZqAbJsJnDsHVfEjHhmBl4lR6ALlUDNXNszB7xVZkUgnmA1A/Yz6KNMJFURkV8PvoyfwpJ5e483sP/unej2LAR47AK1/782Udldp/tefCvxcM9+qhQhBpswwGXUFwIx0fRevcK1FR346RUweV8kVGJp2IoGPpFljMjcmhLgSq6qDrHhpSBMssdNNTb3h9ty2/Zmux0ki92tfXV7wQQz6SAYcf/NLna2FvN1PJealkHNVOCpc7o0hqfoxqlTA9AZTXNCISOgnD8KC+fSHiE4O0TIPH9CFQ3cp70MgxlFc3M2oeVaHkmZRbp+iaXn9wc03b/Cvnr1z72tHXXoz+MiMuCELP3H/vjA6v/U1fPvOZXCqlEtV1iwoOGt+JBhzyzsErnnmwNC+8JhAfO0PIxFHXsRg+00RychSRkTMIllejtm0e11I014pFtE8ZIntqWpEJrsrtoGul7/6Pr3/+qV9kxC+NwM8euvfmJi33pC+bXptOJFBkuN8dovmUAu3FCbQUJjFm1iKlB+ALVtHQArKRPmJdRzI6grKqRtS0zKW2XCYOUKtLu0kBkM/QdEaD/UPTKzWP/9Yr1/9mzRVz5h94660DLF8fHD83Ajseurei0yl8zW/l/6yYTuj5vMVNpSnRa5SkhElGylBdliXNdZDQg3jOXIQTRguCTE6X1Wik7xiqGjoRqKyjA9iZS6tLa/kqjU4UEROk8VGK+k5nYkm5dZ3860Y2+YVHvvEnh99dNHXzoRE48MAXV81w3ScC+fSnc7GYZlGoKG+IaCXsnN0S/mmRRXrPBxvznBF4dRchrRq27kVVXSuYoCg64lm14L16yCNdHsm+NELeeIl/LMtibvlmmAH/bcuv2hI/vH/XmzJzesjU88b9+qEHcncF7PTfaJlUBcsDwuk8jkYSvLWxvL4S9X4vLIZbySq9KKPUJiX5SgGTkerWG7DHvwyTRgUM0goZ4t1S9EqeLz0sLZyOxDkD6BpxGL/WTAMBn5f75B/PRobv3v4vX5ko7ad2AHZ85a6mOeWef/YyUa00+wktf3UkgpfHk/AbOj7V2Yz+WBIzAh7MrS2nnxlycVEp2soUUaDkPtnUZad1EdXKsNtciG5PK0x2YJ3PZNo5U+RDiS9p/P49gx9LT0rQMqiHn5CyM5OHkBv77e3fun9AQejJe7a1zavy7grY+c2pRBw5u4Cd/aN4PjSOUCoNn2GgN57BwnIfIuQ5CQagOegnJCQS9JJykXhUPios8EZHUTPgL1oKUmRCGNJr+arzX2mI3wV+slAXL0/vNf29TODQZIXsy3mFog3D42tNJ5JLFs+qe0IM0L584zX/Vm0Ub5icnGRzMbBnIIw2lrJoNgu/x4MJtv1sPo/jEwms7myhMA2HB8cxu4bQYKKp5BPl9WnVZFe5F7hQPBXpdCJocmI0okZVKYnEVCjUPE0myZ24XC71JnO41bRx3F/nvFQyiWwyMbvgmD81tt/1++2tAe+32Q29BSpJtosGKt8VjuLa1no4NCCTszGSTGFhYw1mMgdm8CrzmXgnlkKdz6MgplRVkqakiwICiSmbBDz1bhpz2PjiWgARo4oTSlSiZLgYoOJR0l/ZI5rLf27CvXUiQXhUNDyCTDLC7p8/qtf6fTOS0Vh5mrj3BMsUR6nm/HUzG9GftbGiphIrqoO4aVYbPtnWgKLt4AgV76itRCpfQDxv08OipUicwjdvheeoIU4Um3jZbF7Vbhafyh/CuuyxUlWjUmK3zFGXLJIHaj/1QTlBJ/6tnJTkU4iySToFkkVXc0zWdy0aS5C351BbV4vKsiBcRqLCcLGhtRavMBdayvxYVF+N4UQGQ46LY+NRBan1NKjKaxCXUmEIJdFZZE8PUZxjOjcF49L7DHp+ndOF1mIce3xLMKGXg6xIrZ1a8u4a5Xmuy5C6jA/1kCiOwTR1dvtyicikyTzMuZru5m1HGx4NI1ddiQYawjbKJpTH+pkNqozuJ+avbW9CjAo1eOpYUit4utLhKPeer/VUs+M8VZXEAmpVSompeXwTrjTXGUNtJoEXAkvRbbJX0AgpmzJUuZXpNDYeiSA82IOClYTXK/yJQeHVVl82qVu1rdmC4SkIhvmC8Wgcw6PjyDNZXJ8PBe6xlPV/XmM1XgiRhFHI1S01VIBVRmlWqkJKrNJPdhKdS8qqe4ZAhBapDJ3HPuJi//Ak1xtoNCzcZr+FjdYJKkVeRUtVOeW8InvPxGgIw2ePET4xmKTs9Curn4tVi5qxelFzVNv5ws7Z1dHI0ZFnfhzMsQoxPuI6lDFRm5rqEWAS83w4nYvKQw6xotJtSmHRWBSdHlNOVIqIIcL9ZSptRnc8jZMTSfQRjn7Kun1uG3adHcGyugoEm+diF2lIwgzCkSPpcD8SEyOyA+HCaBMuPo+BLatnoarSXzx8fHClsdIolje2NG+rXbPWZ9MAi+HibNgFcvhkmm3cRKCiXNzHxGE8hEWeP87TvHRLZSUJean3kqlUXoOP3n0znMCjJwewrKkWJi19vGcQdeRM17TUoVVLo9Uex9EE0D84gEw8rMq0TqhaVgENVX58ZvMiwlHDswd7s9GJiX8yblq+yqf3Ht/m2nawfvMnWGVs5IaFwwu+gRSrU5GUIhAMwqDHpn9pUDZQgenmI3gXz5cKoegvKJaEpeE0/vsnB7G7P4yOiiBibJS1xLKE5Q8WzsKGllpyJx0Z4iM+PozxkRBO502VYyLHZuWb01qJ39owH/2jcezcz3xwnLFq0/wH87DrJj8BN5Y4/EZ9hhFouP4G+BqbML73eRpjKUxOsGxaOQuNDbXwCTvM5lREZHPldWVISWmhF2KEnLQ89NTxaBrPD4xiHsvx66MThICpSN2MoBfr2+rhZRl1yGLzlNVD6jJAWT7Scb+pwZKcIBLWLmnDqgWteOnQWfzsJImizw9f0Xnj2T1PJIy333678Mml85dXeo3l6ZERpPvOonrFKpTPW4Asw+iyG7NKUQC5PRX3kFR5A36VJ0p7cbuorJKvZJI8kgr1EqnI97tCCnV/tKAdKxqq8fb4JP54yWwsZB9RNID7xTMZHA+NYjAhsjRkNQ963Cr4eDLauqYDnc2V2HmwF0d7xxULcB07Xyxkt4UHT4cUF1o99/IuH5zbA6YRtHjiip86gWB7B+quWof8eBjW5ATPu8wLJlE2nVE12k8upDBDZaWRFQgziYdUCrYmPDswhmORJO5debmKxnYaso5QWd9ahyCj4GFxcKn8eCyGE4xQhE2TPEHtGbM15OrbcMuGy5VzfvjicQxHUtxbShPJfS5556k39+wQdykDXjzZHVkz57J3AoZxk8/U/PIDVKqri2nAMrfpeh4oqPhgSHEaqT/ZXI6Nz4KfyWeaUpfZhOh2g/N7SPrkfOtlvvx3zxBylo1bZ7coyuHzaKgPEoIUbPN1KBzBqVAYCVu8QHbEfQqUXTF7DtZsWImu/gieOdjDpkmpjIxjZ+NOPv2Hve/s2y7Ky1AGyM0LXT29y2Z3HPBD21TuMaoFw7lQH2yy04YNG+GrrUNuoF+dqMSIHAVZ7NgeJqOHPF1wYlLIkUgUj5zoxwli+XOLZmEslUWW+69rrUGQUSzSyByT9XT/EE6PTILsi6YwZ1jzhb3Wr16DykWLsY94P3BkSJVOIXBFO9NVzKd/p/foy8+KvtPjXQPkwUvdZwY6Wpp2MsQrKrxmu+AxFx5D+uwZ1Fy5BuULFjJH+uDwdyDWN8hJLU38Smj99GyRlGJuVRAtlWV4fTiC1Wx+N3Y2orWcHF6CxDVx0vOu/mGEoikUVN6I8gXoZWVo3HAdyuob8Ma+N3BwgCVcIEXzHCu9M58O39p38vUT04pPv7/HAHn4xtlQ1Khr+VGDR28q95jLhTo7mTSSXacQmNGB2quvpVHMi2gELgUU6XmBlMaDuL+M8CCk2shQl9ZXEecGKhihIveQKzJZwns4lWfes+OK5x0bgbY2tGy+AXlGO/T8cxhNWBjzVMtZmJDKfCNgjWzrOXlEWMwHxgcMkBldoZC1u+vsT1Z1dqTLPPpGL8FdIC9KdXfxt0EPGq7bCJcK50eGFTbZJ5EhnJhf8Hu90HhVM8mrCC2HikqJ7AsN48RgGCnJdUJCaHGR5bNywSI0rL0WsVNdGDt4EBar3qRRjjH4o5qdvOPMO/seHh8fL51HP6D+eTnwId/hhdNnD17RPvNYwNA3skKVOUyyTN8ZlRdNG7fAU12LbH8fPcX9ie088yJPeEmzc/gsk6Ey7C19Q2H0sx/kmXISUSE0UtUarl6LKsJy9JX9iB49Si7GZsi1Y455ZETz3dr39t7dH6bX+c/exwvO/+rc/X3Xr18yq9z7WI1HW2FRuCjsa2hC8403gx0cYzt3IB+dgM7yKBRP6LJEKMsKFE1nEeO5QTMYGW4pyeqpqiLeN0JjNIf37UVmLMxV/HWO6zj3x8Ox7B17xvjwAsaHQuj96w6c6Q831TT9KOjVO4npxYJdO5lA6nQ3Ah2dqL3qGtiRCfaLiPKseHIykcYwiVucsOKfmrhCuJSNMvaX5i1bkGf9HyTec9Eo84N8kU5JFJyHHjvV94XedPqC//BxQQaIQW8NDmZ3d/c9vWZWOwKmvt7Dw3CRv1ykTh6HztbeeD0JCatJfnhIOAXiWQsx6dzqrzKlalK3YqXC+yThMvLKT0lPmMzMh6xdiEdt544fdPU/TFESjAseF2zA1I7u86f7XlrRPuO0zzA3ka8EhP1n+s/S+5NoZF74WAYlLxI8eKd53PRSQQ+JYON1m1A+ew6G9+7F5NEj5D8lPZOW0z1hFW994vTArgvW+ryJH9UAtXRfb//RBa1t+wIec325z1svDNtmac2QR1UuW46qpVdgcnQMOVaaqlmz0Lxxk+JTg8/sQjok3IilmY0yZjt7hgr2p3f0hD5Q38/T8RfeXlAS/7wdtl19ddvChuD3mvzmVunc0sgETvUbNiFWVqEqkJ8HoyRL5Phrr6sSKae4PBM8ahe+/XJev49/ByC1vfhxSQaI2M7OTv9di2c/WO837yLVUUYIOx11mAfkUCabnBONsROztBI2KdtOxS3niz/oHnjk4tU+t/KiIHRuORCLxQrPdZ/dvaJz5mjQNKRfeOUIOTkeQYxkTWcTk6QWopa0Ct0Ru/C7/9kdevr8PS7l/pINmBa+73TfocUz2/abmn6VV9Ma4qxAtEPxJEsgYzlPDRas257qDh2fXvNxvF8yhN6vxC2rV9ctLvPc6drWzbZtVVi21Ru37McePdbzQ84VJv1rM/TLLrvM92uj7a9K0f8F4w6C1PdxTP0AAAAASUVORK5CYII=" width="16" height="16" alt="">',
  };

  // ================================================================ interface (Shadow DOM, hors <body>)
  const host = document.createElement('div');
  host.id = HOST_ID;
  // Langue et sens d'écriture de l'interface (arabe : de droite à gauche) ; le CSS ci-dessous utilise des propriétés logiques.
  host.lang = LANG;
  host.dir = DIR;
  const shadow = host.attachShadow({ mode: 'open' });
  // Raccourcis : liste partagée avec la page de réglages (settings.js). Ici, seulement pour l'aide de secours
  // (hors extension) ; dans l'extension, ⌘/ ouvre la section Raccourcis des réglages.
  // (échappement local : esc() est défini plus bas dans le fichier)
  const escS = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shortcutRows = SET ? SET.SHORTCUTS.flatMap((sec) => [[`<b>${escS(t(sec.fr))}</b>`, ''],
    ...sec.items.map((it) => [escS(t(it.fr)), escS(SET.shortcutKeys(it.keys, t))])]) : [];
  shadow.innerHTML = `
<style>
:host{all:initial}
*{box-sizing:border-box;font-family:ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.panel{background:#fff;color:#27272a;border:1px solid rgba(0,0,0,.08);border-radius:10px;
  box-shadow:0 1px 2px rgba(0,0,0,.04),0 6px 20px rgba(0,0,0,.07)}
.bar,.ctx{position:fixed;z-index:2147483647;display:none;align-items:center;gap:2px;padding:4px;font-size:12.5px;user-select:none}
.bar{inset-inline-end:16px;bottom:16px}
.on{display:flex !important}
[hidden]{display:none !important}
button{appearance:none;border:0;background:transparent;color:#52525b;height:28px;min-width:28px;padding:0 8px;border-radius:6px;
  display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:12.5px;font-weight:500;cursor:pointer;white-space:nowrap}
button.icon{padding:0}
button:hover{background:#f4f4f5;color:#18181b}
button:disabled{opacity:.35;pointer-events:none}
button.primary{background:#18181b;color:#fff;padding:0 10px}
button.primary:hover{background:#000}
button.danger:hover{background:#fef2f2;color:#b91c1c}
button.secondary{border:1px solid #e4e4e7;padding:0 10px;color:#27272a}
button.danger-solid{background:#b91c1c;color:#fff;padding:0 12px}
button.danger-solid:hover{background:#991b1b;color:#fff}
button.seg.cur{background:#eff6ff;color:#1d4ed8}
.sep{width:1px;height:16px;background:#e4e4e7;margin:0 6px}
.brand{display:inline-flex;align-items:center}
.brand img{display:block;width:24px;height:24px} /* logo à 24 px (source 48 px, nette sur écran Retina) */
.lbl{color:#a1a1aa;padding:0 6px;font-size:11.5px}
.status{display:inline-flex;align-items:center;gap:7px;padding:0 6px 0 6px;min-width:52px;box-sizing:border-box;color:#71717a;font-size:11.5px;height:28px}
/* Statut compact : logo + témoin ; le texte n'apparaît que s'il attend l'utilisateur (le détail est dans l'infobulle). */
.status:not(.show) #status-txt{display:none}
/* Témoin : vert enregistré, ambre si modifié ou pas encore relié au fichier. */
.dot{width:7px;height:7px;border-radius:50%;background:#22c55e}
.status.warn .dot{background:#f59e0b}
.bar:not(.editing) .e{display:none}
.sel{position:fixed;z-index:2147483646;pointer-events:none;border:1.5px solid #2563eb;border-radius:8px;display:none}
.drop{position:fixed;z-index:2147483646;pointer-events:none;height:2px;background:#2563eb;border-radius:1px;display:none}
.cplus{position:fixed;z-index:2147483645;display:none;align-items:center;justify-content:center;width:22px;height:22px;min-width:0;padding:0;border-radius:50%;border:1px solid #e4e4e7;background:#fff;color:#a1a1aa;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.cplus svg{width:12px;height:12px;display:block}
.cplus:hover{color:#b45309;border-color:#fcd34d;background:#fffbeb}
.eplus{position:fixed;z-index:2147483645;display:none;align-items:center;gap:8px}
.eplus button{width:28px;height:28px;min-width:0;padding:0;border-radius:50%;border:1px solid #d4d4d8;background:#fff;color:#71717a}
.eplus button svg{width:14px;height:14px;display:block}
.eplus .ep-toggle svg{transition:transform .15s}
.eplus.open .ep-toggle{border-color:#52525b;color:#27272a}
.eplus.open .ep-toggle svg{transform:rotate(45deg)}
.eplus .ep-items{display:none;gap:8px}
.eplus.open .ep-items{display:flex}
.eplus .ep-items button{border-color:#93c5fd;color:#2563eb}
.eplus button:hover{background:#f4f4f5}
.eplus [data-tip]{position:relative}
.eplus [data-tip]:hover::after{content:attr(data-tip);position:absolute;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#18181b;color:#fafafa;font-size:11.5px;font-weight:500;line-height:1;padding:6px 9px;border-radius:7px;pointer-events:none;animation:lhe-fade .12s .4s both}
@keyframes lhe-fade{from{opacity:0}to{opacity:1}}
.toast{position:fixed;inset-inline-start:16px;bottom:16px;z-index:2147483647;display:flex;align-items:center;gap:8px;transform:translateY(6px);text-align:start;
  background:#18181b;color:#fafafa;padding:7px 12px;border-radius:8px;font-size:12.5px;max-width:min(420px,calc(100vw - 32px));opacity:0;pointer-events:none;transition:opacity .15s,transform .15s}
.toast.show{opacity:1;transform:none;pointer-events:auto}
.dlg{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;background:rgba(255,255,255,.55);backdrop-filter:blur(2px)}
.dlg .panel{width:min(440px,92vw);padding:18px 20px 14px}
.dlg h2{margin:0 0 8px;font-size:14px;font-weight:600;color:#18181b}
.dlg p{margin:0;font-size:13px;line-height:1.5;color:#3f3f46;white-space:pre-line;word-break:break-word}
.dlg-a{display:flex;justify-content:flex-end;gap:6px;margin-top:16px}
.dlg-a button{height:30px;padding:0 12px}
.help{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;background:rgba(255,255,255,.6);backdrop-filter:blur(2px)}
.help .panel{width:min(520px,92vw);padding:18px 20px}
.help h2{margin:0 0 10px;font-size:13px;font-weight:600;color:#18181b}
.help table{width:100%;border-collapse:collapse;font-size:12.5px}
.help td{padding:5px 0;border-top:1px solid #f4f4f5;color:#3f3f46}
.help td:last-child{text-align:end;color:#71717a;font-variant-numeric:tabular-nums;white-space:nowrap;padding-inline-start:16px}
.help p{margin:12px 0 0;font-size:11.5px;color:#a1a1aa}
.help button.settings{height:auto;min-width:0;padding:0;font-size:11.5px;font-weight:400;color:inherit;text-decoration:underline;text-underline-offset:3px;background:none}
/* Barre de sélection : claire par défaut (thème clair), sombre dans le thème sombre (voir DARK). */
.pop{position:fixed;z-index:2147483647;display:none;align-items:stretch;background:#fff;border-radius:9px;overflow:hidden;
  box-shadow:0 6px 24px rgba(0,0,0,.12),0 0 0 1px rgba(0,0,0,.08);user-select:none}
.pop button{height:32px;min-width:34px;padding:0 11px;border-radius:0;color:#27272a;font-size:13px;font-weight:400;gap:3px}
.pop button:hover,.pop button.kb{background:#2563eb;color:#fff}
.pop button+button{box-shadow:inset 1px 0 0 rgba(0,0,0,.07)}
.pop button:hover+button,.pop button.kb+button{box-shadow:none}
.pop .chev{opacity:.45;font-size:11px}
 .pop .chev,.pop .back .g{direction:ltr;unicode-bidi:isolate-override} /* sens choisi en JS (CHEV), sans miroir automatique */
.pop.col{flex-direction:column;align-items:stretch;max-width:340px}
.pop.col button{justify-content:flex-start;white-space:normal;text-align:start;height:auto;min-height:32px;padding:6px 12px}
.pop.col button+button{box-shadow:inset 0 1px 0 rgba(0,0,0,.07)}
.pop .mi{display:inline-flex;align-items:center;justify-content:center;width:16px;margin-inline-end:9px;flex:none;opacity:.85}
.pop .back{min-width:28px;padding:0 9px;color:#71717a}
.pop b,.pop i,.pop u{font-size:13.5px}
.pop i{font-family:Georgia,serif}
button.cur{background:#f4f4f5;color:#18181b}
/* Modes : touches franches, à la façon d'un appareil (Rams, Teenage Engineering). Touche active inversée, avec un témoin. */
/* Modes : un groupe de boutons (fond commun), le bloc sombre glisse sur le mode courant. */
.bar .modes{position:relative;display:inline-flex;gap:2px;background:#ececee;padding:2px;border-radius:6px;margin:0 6px}
.bar .modes button{position:relative;z-index:1;height:26px;padding:0 14px 0 12px;border-radius:4px;background:transparent;color:#3f3f46;font-size:12px;font-weight:500;letter-spacing:normal;text-transform:none;transition:color .15s,background-color .15s}
@media (hover: hover){.bar .modes button:not(.cur):hover{background:#e2e2e5;color:#18181b}}
.bar .modes button.cur,.bar .modes button.cur:hover{background:transparent;color:#18181b}
.bar .modes button.cur::before{content:"";position:absolute;top:6px;inset-inline-end:5px;width:4px;height:4px;border-radius:50%;background:#18181b}
.status[data-act]{cursor:default}
.status.act{cursor:pointer;color:#18181b;text-decoration:underline;text-underline-offset:3px}
.xmenu{position:fixed;z-index:2147483647;display:none;flex-direction:column;padding:4px;width:300px}
/* Chaque export dit à quoi il sert (envoyer / publier) et ce qu'il produit (nom du fichier, dossier). */
.xmenu button{height:auto;align-items:flex-start;gap:10px;padding:9px 10px;text-align:start;white-space:normal}
.xmenu .xi{flex:none;display:inline-flex;margin-top:1px;color:#52525b;font-style:normal}
.xmenu .xt{display:flex;flex-direction:column;gap:2px;min-width:0}
.xmenu b{display:flex;align-items:center;justify-content:space-between;gap:12px;font-weight:600;color:#18181b;font-size:12.5px}
.xmenu .xt b>span{font-size:inherit;color:inherit;font-weight:inherit;line-height:inherit}
.xmenu kbd{font:inherit;font-size:11px;font-weight:400;color:#71717a;flex:none}
.xmenu .xt span{font-size:11.5px;line-height:1.4;color:#52525b;font-weight:400;text-wrap:pretty}
.xmenu em{font-style:normal;font-size:11px;color:#a1a1aa;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Détail : la gomme du logo frotte après chaque enregistrement, et lâche quelques miettes. */
.brand{position:relative}
.brand.rub img{animation:lhe-rub .6s ease-in-out}
@keyframes lhe-rub{0%,100%{transform:none}20%{transform:translateX(-2px) rotate(-9deg)}40%{transform:translateX(2px) rotate(7deg)}60%{transform:translateX(-1.5px) rotate(-5deg)}80%{transform:translateX(1px) rotate(2deg)}}
.crumbs{position:absolute;z-index:3;pointer-events:none}
/* Indicateur du mode courant : glisse d'un bouton à l'autre (placé en JS, voir placeThumb). */
/* Mode actif : pastille claire dans le rail, à peine soulevée (sélection, pas action principale). */
.bar .modes .thumb{position:absolute;top:2px;left:0;width:0;height:26px;border-radius:4px;background:#fff;pointer-events:none;
  box-shadow:0 0 0 1px oklch(0 0 0 / 0.06),0 1px 2px -1px oklch(0 0 0 / 0.06);
  transition:transform .22s cubic-bezier(.3,.7,.2,1),width .22s cubic-bezier(.3,.7,.2,1)}
/* Entrée de la barre : légère montée et fondu. */
.bar.on{animation:lhe-bar-in .22s cubic-bezier(.2,.8,.2,1) both}
@keyframes lhe-bar-in{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
/* Infobulles de la barre (au-dessus, la barre étant en bas). */
.bar [data-tip]{position:relative}
.bar [data-tip]:hover::after{content:attr(data-tip);position:absolute;bottom:calc(100% + 10px);left:50%;transform:translateX(-50%);z-index:3;width:max-content;max-width:240px;white-space:normal;text-align:start;
  background:#18181b;color:#fafafa;font-size:11.5px;font-weight:500;line-height:1.35;letter-spacing:normal;text-transform:none;font-variant:normal;padding:6px 9px;border-radius:7px;pointer-events:none;animation:lhe-fade .12s .35s both}
.bar .end[data-tip]:hover::after{left:auto;inset-inline-start:auto;inset-inline-end:0;transform:none}
.bar .xbtn[data-tip]:hover::after{inset-inline-end:-1px} /* bordure transparente du bouton : on s'aligne sur son bord visible */
.bar .status[data-tip]:hover::after{left:auto;inset-inline-start:0;transform:none;max-width:280px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;overflow-wrap:anywhere}
@media (prefers-reduced-motion: reduce){.bar.on,.bar [data-tip]:hover::after,.brand.rub img{animation:none}.crumbs{display:none}.bar .modes .thumb,.bar .modes button{transition:none}}
.bar:not([data-mode="edit"]) .x{display:none}
.lock{color:#b45309}
/* Compteur de la revue : toujours affiché (0 par défaut), orange dès qu'il y a quelque chose à traiter. */
.count{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:18px;height:18px;padding:0 5px;border-radius:4px;background:#e4e4e7;color:#52525b;font-size:11px;line-height:1;font-weight:700;letter-spacing:0}
.count.on{background:#B4533D;color:#fff}
.bar .rvb{gap:7px;padding:0 6px;color:#18181b}
/* Exporter : l'action principale, seul bouton en relief. La bordure transparente garde un contour en mode contraste forcé. */
.bar button.xbtn{height:28px;padding:0 12px;margin-inline-start:4px;background:#fff;color:#18181b;font-weight:500;border:1px solid transparent;
  box-shadow:0 0 0 1px oklch(0 0 0 / 0.1),0 1px 2px -1px oklch(0 0 0 / 0.1),0 2px 4px 0 oklch(0 0 0 / 0.06);transition:box-shadow .15s ease-out}
@media (hover: hover){.bar button.xbtn:hover{background:#fff;color:#18181b;box-shadow:0 0 0 1px oklch(0 0 0 / 0.14),0 1px 2px -1px oklch(0 0 0 / 0.12),0 3px 6px 0 oklch(0 0 0 / 0.08)}}
.bar button.xbtn:active{box-shadow:0 0 0 1px oklch(0 0 0 / 0.12)}
/* Réglages : une touche carrée de la hauteur des touches de mode, à l'écart (sans séparateur). */
.bar button.cap{width:30px;min-width:0;height:28px;padding:0;margin-inline-start:8px;border-radius:6px;background:#ececee;color:#27272a}
@media (hover: hover){.bar button.cap:hover{background:#e2e2e5;color:#18181b}}
.rv{position:fixed;z-index:2147483646;inset-inline-end:16px;top:16px;bottom:64px;width:320px;display:none;flex-direction:column;font-size:12.5px;color:#27272a;overflow:hidden}
.rv-h{position:relative;display:flex;align-items:center;gap:2px;padding:8px 8px 8px 10px;border-bottom:1px solid #f4f4f5}
.rv-h [data-tip]{position:relative}
/* Nom, à gauche du panneau : l'infobulle part de son bord gauche (sinon elle sort du panneau). */
.rv-h .who[data-tip]:hover::after{inset-inline-start:0;inset-inline-end:auto}
.rv-h [data-tip]:hover::after{content:attr(data-tip);position:absolute;top:calc(100% + 6px);inset-inline-end:0;z-index:3;white-space:nowrap;background:#18181b;color:#fafafa;font-size:11.5px;font-weight:500;line-height:1;padding:6px 9px;border-radius:7px;pointer-events:none;animation:lhe-tip .12s .4s both}
@keyframes lhe-tip{from{opacity:0;transform:translateY(-2px)}to{opacity:1;transform:none}}
.rv-h .grow{flex:1}
.rv-sub{display:flex;align-items:center;gap:4px;min-height:34px;padding:3px 8px 3px 14px;border-bottom:1px solid #f4f4f5;color:#71717a;font-size:11.5px}
.rv-sub .grow{flex:1;min-width:0}
.rv-top{flex-wrap:wrap;align-items:center;row-gap:2px;padding-top:7px;padding-bottom:7px}
.rv-top .grow{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rv-top .since{flex-basis:100%;color:#a1a1aa}
/* « Afficher les changements » : interrupteur (role=switch), le même que dans la barre de la version à relire.
   La position du curseur dit l'état sans la couleur ; terracotta #B4533D quand il est allumé. */
.rv-sub button.dtog{flex:none;height:26px;padding:0 4px;gap:8px;border-radius:6px;color:#3f3f46;background:none;box-shadow:none;font-weight:500}
.rv-sub button.dtog .sw{position:relative;flex:none;width:28px;height:16px;border-radius:4px;background:#8C8780;transition:background-color .15s ease-out}
.rv-sub button.dtog .sw::before{content:"";position:absolute;top:2px;inset-inline-start:2px;width:12px;height:12px;border-radius:2px;background:#fff;transition:transform .15s ease-out}
.rv-sub button.dtog[aria-checked="true"] .sw{background:#B4533D}
.rv-sub button.dtog[aria-checked="true"] .sw::before{transform:translateX(12px)}
 :host([dir="rtl"]) .rv-sub button.dtog[aria-checked="true"] .sw::before{transform:translateX(-12px)}
.rv-sub button.dtog:focus-visible{outline:2px solid #B4533D;outline-offset:2px}
@media (hover:hover){.rv-sub button.dtog:hover{color:#18181b;background:none}}
@media (prefers-reduced-motion:reduce){.rv-sub button.dtog .sw,.rv-sub button.dtog .sw::before{transition:none}}
.rv-sub button{height:24px;font-size:11.5px}
.rv-list{flex:1;overflow:auto;padding:8px}
.rv-f{display:flex;gap:4px;padding:6px 8px;border-top:1px solid #f4f4f5}
.rv-sum{align-items:center;flex-wrap:wrap;gap:6px;padding:8px 8px 8px 12px}
.rv-sum .sum-ic{display:inline-flex;color:#71717a}
.rv-sum b{font-weight:600;color:#18181b;white-space:nowrap}
.rv-sum .pm{font-size:11.5px;font-weight:600;line-height:18px;padding:0 6px;border-radius:6px;font-variant-numeric:tabular-nums;white-space:nowrap}
.rv-sum .grow{flex:1}
.rv-sum button{height:28px;white-space:nowrap;flex:none}
.rv-sum .sum-ic,.rv-sum .pm{flex:none}
.rv-sum button.raise{padding:0 12px;background:#fff;color:#18181b;font-weight:500;border:1px solid transparent;
  box-shadow:0 0 0 1px oklch(0 0 0 / 0.1),0 1px 2px -1px oklch(0 0 0 / 0.1),0 2px 4px 0 oklch(0 0 0 / 0.06);transition:box-shadow .15s ease-out}
@media (hover: hover){.rv-sum button.raise:hover{background:#fff;box-shadow:0 0 0 1px oklch(0 0 0 / 0.14),0 1px 2px -1px oklch(0 0 0 / 0.12),0 3px 6px 0 oklch(0 0 0 / 0.08)}}
.card{border:1px solid #f0f0f1;border-radius:8px;padding:9px 10px 6px;margin-bottom:8px;cursor:pointer;background:#fff}
.card:hover{border-color:#e4e4e7}
.card.focus{border-color:#93c5fd;box-shadow:0 0 0 3px #eff6ff}
.card.done{opacity:.55}
.meta{display:flex;align-items:center;gap:6px;color:#a1a1aa;font-size:11.5px;min-width:0}
.meta b{color:#27272a;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.av{width:18px;height:18px;border-radius:50%;color:#fff;font-size:9px;font-weight:600;line-height:1;letter-spacing:0;text-indent:0;display:inline-grid;place-items:center;flex:none;font-variant-numeric:normal}
.kind{margin-inline-start:auto;font-size:11.5px}
.meta .kind:first-child{margin-inline-start:0;color:#52525b;font-weight:500}
.card.legacy .txt{margin:0 0 2px;color:#52525b}
.rv-sub button[aria-pressed="true"]{background:#f4f4f5;color:#18181b;font-weight:600}
.quote{margin:0 0 7px;padding-inline-start:8px;border-inline-start:2px solid #C9A23F;color:#71717a;font-size:12px;line-height:1.4;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.quote.orphan{border-inline-start-color:#e4e4e7;font-style:italic}
.diff{margin:6px 0 0;line-height:1.5;word-break:break-word}
.diff del{color:#7A2E1D;background:#F9ECE9;text-decoration:line-through;text-decoration-color:#C0563E}
.diff del+ins{margin-inline-start:3px}
.diff ins{color:inherit;background:#EBF1F6;text-decoration:none;border-bottom:1.5px solid #5E83A3}
.msg+.msg{margin-top:8px}
.txt{margin:3px 0 0 24px;white-space:pre-wrap;line-height:1.45;word-break:break-word;color:#27272a}
.acts{display:flex;align-items:center;gap:2px;margin:6px 0 0 -6px}
.acts button{height:24px;font-size:12px;padding:0 6px;gap:4px}
.acts button.primary{padding:0 10px;margin-inline-start:6px}
.acts .ok{color:#18181b;font-weight:500}
.acts .danger{margin-inline-start:auto}
.acts svg{width:14px;height:14px}
.rv textarea{display:block;width:100%;min-height:58px;resize:vertical;margin-top:6px;padding:6px 8px;border:1px solid #e4e4e7;border-radius:6px;font-size:12.5px;line-height:1.4;color:#18181b;outline:none;background:#fff}
.rv textarea:focus{border-color:#93c5fd;box-shadow:0 0 0 3px #eff6ff}
.who{max-width:150px;color:#52525b}
.rv-h input.name{width:150px;height:26px;padding:0 8px;border:1px solid #93c5fd;border-radius:6px;font-size:12.5px;color:#18181b;outline:none;box-shadow:0 0 0 3px #eff6ff;background:#fff}
.who span:last-child{overflow:hidden;text-overflow:ellipsis}
.empty{text-align:center;padding:28px 16px 12px;line-height:1.5}
.empty .ghost{margin:0 auto 18px;width:190px;padding:8px 11px;border:1px dashed #e4e4e7;border-radius:8px;text-align:start}
.empty .ghost i{display:block;height:7px;border-radius:4px;background:#f0f0f1;margin:5px 0}
.empty .ghost i:nth-child(1){width:38%}.empty .ghost i:nth-child(2){width:92%}.empty .ghost i:nth-child(3){width:64%}
.empty .et{margin:0;color:#27272a;font-weight:600;font-size:13px}
.empty .es{margin:4px 0 0;color:#71717a}
.empty button.link{display:inline;height:auto;min-height:0;padding:0;margin:0;background:none;border:0;box-shadow:none;color:#2563eb;font:inherit;cursor:pointer}
@media (hover: hover){.empty button.link:hover{background:none;text-decoration:underline;text-underline-offset:2px}}
</style>
<div class="sel" id="sel"></div>
<div class="drop" id="drop"></div>
<button class="cplus" id="cplus" data-act="cplus"></button>
<div class="eplus" id="eplus"><button class="ep-toggle" data-ep="toggle"></button><div class="ep-items"><button data-ep="image"></button></div></div>
<div class="ctx panel" id="ctx"></div>
<div class="toast" id="toast"></div>
<div class="pop" id="pop"></div>
<div class="dlg" id="dlg"></div>
<div class="help" id="help"><div class="panel">
  <h2>${t('Raccourcis')}</h2>
  <table>${shortcutRows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
  <p>${t('Cliquez sur une image pour la sélectionner, glissez-la pour la déplacer. Les légendes vides ne sont pas enregistrées.')}</p>
  ${IS_EXT ? `<p><button class="settings" data-act="settings">${t('Réglages de l’extension…')}</button></p>` : ''}
</div></div>
<div class="rv panel" id="rv"></div>
<div class="bar panel" id="bar">
  <span class="status" id="status" data-act="status"><span class="brand">${I.brand}</span><span class="dot"></span><span id="status-txt">${t('Enregistré')}</span><span class="lock" id="lock"></span></span>
  <span class="modes e" id="modes" role="group"><span class="thumb" aria-hidden="true"></span><button data-act="mode-edit" data-tip="${t('Vous modifiez le texte directement.')}">${t('Éditer')}</button><button data-act="mode-comment" data-tip="${t('Le texte est verrouillé : sélectionnez un passage pour le commenter ({k}).', { k: `${K.mod}${K.alt}M` })}">${t('Commenter')}</button></span>
  <button class="e rvb" data-act="review" data-tip="${t('Revue : changements et commentaires')}" aria-label="${t('Revue : changements et commentaires')}">${I.panel}<span class="count" id="rv-count">0</span></button>
  <button class="xbtn end" data-act="export" aria-haspopup="menu" data-tip="${t('Exporter une version à relire ou une version propre')}">${t('Exporter HTML')}</button>
  <button class="cap end" data-act="help" data-tip="${t('Réglages et raccourcis ({k})', { k: `${K.mod}/` })}" aria-label="${t('Réglages et raccourcis ({k})', { k: `${K.mod}/` })}">${I.sliders}</button>
</div>
<div class="xmenu panel" id="xmenu" role="menu">
  <button data-x="review" role="menuitem"><i class="xi">${I.diff}</i><span class="xt"><b><span>${t('Version à relire')}</span></b><span>${t('Garde les changements et commentaires. Lisible sans Gomme.')}</span><em data-name="review"></em></span></button>
  <button data-x="page" role="menuitem"><i class="xi">${I.file}</i><span class="xt"><b><span>${t('Version propre')}</span><kbd>${K.mod}${K.shift}S</kbd></b><span>${t('Sans changements ni commentaires. Prête à partager.')}</span><em data-name="share"></em></span></button>
</div>`;
  // Thème sombre (forcé ou selon le système) et taille de l'interface, d'après les réglages.
  // La barre de sélection (pop) : claire en thème clair, sombre ici.
  const DARK = [
    ['.panel', 'background:#1c1c1f;color:#e4e4e7;border-color:rgba(255,255,255,.1);box-shadow:0 1px 2px rgba(0,0,0,.3),0 8px 28px rgba(0,0,0,.45)'],
    ['.panel button', 'color:#a1a1aa'],
    ['.panel button:hover, .panel button.cur', 'background:#2a2a2f;color:#fafafa'],
    ['.panel button.primary', 'background:#fafafa;color:#18181b'],
    ['.panel button.primary:hover', 'background:#fff'],
    ['.panel button.danger:hover', 'background:#3b1a1a;color:#fca5a5'],
    ['.panel button.seg.cur', 'background:#1e2a44;color:#93c5fd'],
    ['.sep', 'background:#3f3f46'],
    ['.status', 'color:#a1a1aa'],
    ['.lbl, .empty', 'color:#71717a'],
    ['.help', 'background:rgba(0,0,0,.5)'],
    ['.help h2, .dlg h2', 'color:#fafafa'],
    ['.dlg', 'background:rgba(0,0,0,.5)'],
    ['.dlg p', 'color:#d4d4d8'],
    ['.panel button.secondary', 'border-color:#3f3f46;color:#e4e4e7'],
    ['.help td', 'border-top-color:#2a2a2f;color:#d4d4d8'],
    ['.help td:last-child, .help p', 'color:#a1a1aa'],
    ['.bar .modes', 'background:#2a2a2f'],
    ['.bar .modes button', 'background:transparent;color:#d4d4d8'],
    ['.bar .modes button:not(.cur):hover', 'background:#34343a;color:#fafafa'],
    ['.bar button.xbtn', 'background:#46464e;color:#fff;box-shadow:0 0 0 1px oklch(1 0 0 / 0.1)'],
    ['.bar button.xbtn:hover', 'background:#4e4e57;color:#fff;box-shadow:0 0 0 1px oklch(1 0 0 / 0.16)'],
    ['.bar .modes .thumb', 'background:#3a3a41;box-shadow:0 0 0 1px oklch(1 0 0 / 0.08)'],
    ['.bar .modes button.cur, .bar .modes button.cur:hover', 'background:transparent;color:#fafafa'],
    ['.bar .modes button.cur::before', 'background:#fafafa'],
    ['.status.act, .xmenu b', 'color:#fafafa'],
    ['.rv-h, .rv-sub', 'border-bottom-color:#2a2a2f'],
    ['.rv-f', 'border-top-color:#2a2a2f'],
    ['.empty .et', 'color:#e4e4e7'],
    ['.empty .ghost', 'border-color:#3f3f46'],
    ['.empty .ghost i', 'background:#27272a'],
    ['.empty button.link', 'color:#60a5fa'],
    ['.rv-sum b', 'color:#fafafa'],
    ['.rv-sum button.raise, .rv-sum button.raise:hover', 'background:#fafafa;color:#18181b'],
    ['.card', 'background:#232327;border-color:#2f2f35'],
    ['.card:hover', 'border-color:#3f3f46'],
    ['.card.focus', 'border-color:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.2)'],
    ['.meta b, .txt', 'color:#e4e4e7'],
    ['.quote', 'color:#a1a1aa'],
    ['.rv textarea, .rv-h input.name', 'background:#18181b;color:#fafafa;border-color:#3f3f46'],
    ['.panel .who', 'color:#d4d4d8'],
    ['.diff del', 'background:#4A231A;color:#F2D2C9;text-decoration-color:#C0563E'],
    ['.diff ins', 'background:#243F57;color:#DCE6F0;border-bottom-color:#5E83A3'],
    ['.meta .kind:first-child, .card.legacy .txt', 'color:#d4d4d8'],
    ['.rv-sub button[aria-pressed="true"]', 'background:#27272a;color:#fafafa'],
    ['.rv-sub button.dtog', 'color:#d4d4d8;background:none;box-shadow:none'],
    ['.acts .ok', 'color:#fafafa'],
    ['.rv-top .since', 'color:#71717a'],
    ['.lock', 'color:#fbbf24'],
    ['.xmenu .xt span, .xmenu .xi', 'color:#a1a1aa'],
    ['.xmenu em, .xmenu kbd', 'color:#71717a'],
    ['.xmenu .xt b>span', 'color:#fafafa'],
    ['.pop', 'background:#1c1c1e;box-shadow:0 6px 24px rgba(0,0,0,.22),0 0 0 .5px rgba(0,0,0,.5)'],
    ['.pop button', 'color:#f4f4f5'],
    ['.pop button:hover, .pop button.kb', 'background:#2563eb;color:#fff'],
    ['.pop button+button', 'box-shadow:inset 1px 0 0 rgba(255,255,255,.07)'],
    ['.pop.col button+button', 'box-shadow:inset 0 1px 0 rgba(255,255,255,.07)'],
    ['.pop button:hover+button, .pop button.kb+button', 'box-shadow:none'],
    ['.pop .back', 'color:#a1a1aa'],
    ['.bar .rvb', 'color:#fafafa'],
    ['.count', 'background:#34343a;color:#d4d4d8'],
    ['.count.on', 'background:#B4533D;color:#fff'],
    ['.bar button.cap', 'background:#2a2a2f;color:#e4e4e7'],
    ['.bar button.cap:hover', 'background:#34343a;color:#fafafa'],
  ];
  const scoped = (pre) => DARK.map(([s, d]) => `${s.split(',').map((x) => `${pre} ${x.trim()}`).join(',')}{${d}}`).join('\n');
  const ZOOMED = ':is(.bar,.ctx,.pop,.rv,.xmenu,.help .panel)';
  const themeStyle = document.createElement('style');
  themeStyle.textContent = `${scoped(':host([data-theme="dark"])')}
@media (prefers-color-scheme: dark){${scoped(':host([data-theme="auto"])')}}
:host([data-size="s"]) ${ZOOMED}{zoom:.9}
:host([data-size="l"]) ${ZOOMED}{zoom:1.15}`;
  shadow.appendChild(themeStyle);
  const uiZoom = () => (SET && SET.ZOOM[S.size]) || 1;
  function applySettings(next) {
    S = next;
    host.dataset.theme = S.theme;
    host.dataset.size = S.size;
    if (SIDE.port) sendSideStyle();
  }
  applySettings(S);

  // Sons de la barre (synthétisés, aucun fichier) : clics secs façon appareil, coupables dans les réglages.
  // Joués seulement après un geste (clic, raccourci), jamais pour l'enregistrement automatique.
  let audioCtx = null;
  const actx = () => {
    if (!S || S.sound === 'off') return null;
    try {
      if (!audioCtx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; audioCtx = new C(); }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } catch { return null; }
    return audioCtx;
  };
  const blip = (ctx, at, type, f0, f1, glide, gain, len) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(f1, at + glide);
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0008, at + len);
    o.connect(g).connect(ctx.destination);
    o.start(at); o.stop(at + len + 0.004);
  };
  const sfx = {
    // Appui : bruit filtré très court + petit tic aigu.
    press() {
      const ctx = actx(); if (!ctx) return;
      const now = ctx.currentTime, dur = 0.012, len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
      const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; hp.type = 'highpass'; hp.frequency.setValueAtTime(2400, now);
      g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(hp).connect(g).connect(ctx.destination); src.start(now);
      blip(ctx, now, 'sine', 1800, 620, 0.008, 0.05, 0.009);
    },
    eject() { const ctx = actx(); if (ctx) blip(ctx, ctx.currentTime, 'triangle', 420, 880, 0.018, 0.06, 0.02); }, // ouverture du menu
    success() { const ctx = actx(); if (!ctx) return; const n = ctx.currentTime; blip(ctx, n, 'sine', 175, 68, 0.048, 0.14, 0.054); blip(ctx, n + 0.075, 'sine', 220, 68, 0.048, 0.17, 0.054); }, // double « toc »
    cancel() { const ctx = actx(); if (ctx) blip(ctx, ctx.currentTime, 'sine', 135, 60, 0.032, 0.11, 0.036); }, // relâché sec
    tick() { const ctx = actx(); if (ctx) blip(ctx, ctx.currentTime, 'sine', 1150, 700, 0.007, 0.035, 0.008); }, // changement de mode
  };

  document.documentElement.appendChild(host);
  // Accessibilité : un bouton fait d'une seule icône reçoit un nom lisible (son infobulle) pour les lecteurs d'écran.
  function labelIcons(root) {
    root.querySelectorAll('button[title]').forEach((b) => { if (!b.textContent.trim()) b.setAttribute('aria-label', b.title); });
  }
  labelIcons(shadow);

  const $ = (id) => shadow.getElementById(id);
  const bar = $('bar'), ctx = $('ctx'), selBox = $('sel'), toastEl = $('toast'), helpEl = $('help');

  // Les clics dans l'interface ne déplacent pas le curseur du document.
  shadow.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  helpEl.addEventListener('mousedown', (e) => { if (e.target === helpEl) helpEl.classList.remove('on'); });
  helpEl.addEventListener('click', (e) => {
    if (!e.target.closest('[data-act="settings"]')) return;
    helpEl.classList.remove('on');
    openSettings();
  });

  let toastTimer;
  // Message court, en bas à gauche : jamais sous la barre (en bas à droite), même pendant son apparition.
  const toast = (msg, ms = 3000) => {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
  };

  const refreshBar = () => {
    bar.classList.toggle('on', st.editing || st.dirty);
    bar.classList.toggle('editing', st.editing);
    bar.classList.toggle('dirty', st.dirty);
    const hhmm = st.savedAt ? st.savedAt.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }) : '';
    // Statut de l'enregistrement automatique ; cliquable quand il attend l'utilisateur (autorisation, pause).
    // Premier passage : tant que le fichier n'est pas relié, le statut propose de l'activer (même sans modification).
    // Dossier bloqué par Chrome : rien à activer ; le statut ne propose que la copie, et seulement s'il y a des modifications.
    const needs = LOCKED ? !!st.dirty : !!(IS_FILE && (st.needsAuth || (st.dirty && st.autoPaused))); // booléen : toggle(x, undefined) inverserait la classe
    $('status').classList.toggle('warn', !!(st.dirty || st.saving || needs));
    $('status').classList.toggle('act', needs);
    $('status').classList.toggle('show', needs || rv.others.length > 0);
    $('status-txt').textContent = LOCKED ? (st.dirty ? t('Non enregistré · télécharger une copie') : st.savedAt ? t('Téléchargé à {time}', { time: hhmm }) : t('Aucune modification'))
      : IS_FILE && st.saving ? t('Enregistrement…')
      : IS_FILE && st.needsAuth ? t('Activer l’enregistrement automatique')
        : IS_FILE && st.dirty && st.autoPaused ? t('Enregistrement en pause · reprendre')
          : st.dirty ? (IS_FILE ? t('Non enregistré') : t('Pas encore téléchargé'))
            : (st.savedAt ? (IS_FILE ? t('Enregistré à {time}', { time: hhmm }) : t('Téléchargé à {time}', { time: hhmm })) : t('Aucune modification'));
    // Statut compact : le détail (état + emplacement) passe dans l'infobulle, au même format que les autres.
    $('status').dataset.tip = $('status-txt').textContent + ' · ' + (LOCKED ? t('Chrome n’enregistre pas dans ce dossier ({path}). {k} télécharge une copie.', { path: folderLabel(), k: `${K.mod}S` }) : !IS_FILE ? t('Page web : vos modifications disparaissent si vous rechargez. ⌘S télécharge une copie.')
      : t('Fichier : {path}', { path: `${st.dir ? st.dir.name : docFolderName}/${docName}` }));
    bar.dataset.mode = rv.mode;
    shadow.querySelectorAll('#modes button').forEach((m) => { m.classList.toggle('cur', !st.diffOn && m.dataset.act === 'mode-' + rv.mode); m.setAttribute('aria-pressed', String(m.classList.contains('cur'))); });
    placeThumb();
    shadow.querySelector('[data-act="review"]').classList.toggle('cur', rv.panel);
    const others = rv.others.map((o) => o.author).join(', ');
    $('lock').textContent = others ? ' · ' + t('{names} aussi', { names: others }) : '';
    if (others) $('status').dataset.tip += ' · ' + t('{names} a aussi ce document ouvert. Le dernier à enregistrer remplace la version de l’autre.', { names: others });
  };

  // L'indicateur se place sous le mode courant : sans animation à l'apparition, en glissant ensuite.
  function placeThumb() {
    const modes = $('modes'), th = modes && modes.querySelector('.thumb'), cur = modes && modes.querySelector('button.cur');
    if (!th) return;
    th.style.opacity = cur || !st.editing ? '' : '0'; // changements affichés : aucun mode actif (page en lecture seule)
    if (!cur || !cur.offsetWidth) { th.dataset.placed = ''; return; } // barre ou modes cachés : pas de mesure possible
    const first = !th.dataset.placed;
    if (first) th.style.transition = 'none';
    th.style.width = cur.offsetWidth + 'px';
    th.style.transform = `translateX(${cur.offsetLeft}px)`;
    if (first) { void th.offsetWidth; th.style.transition = ''; th.dataset.placed = '1'; }
  }

  // edit: false : commentaire, réponse, résolution (le texte ne change pas : l'aperçu du fichier à relire reste).
  const markDirty = (opts) => {
    if (st.reviewCopy && !(opts && opts.edit === false)) st.copyEdited = true; // vous modifiez votre fichier à relire : ce n'est plus un aperçu
    st.rev = (st.rev || 0) + 1; // compteur de modifications : une frappe pendant l'écriture n'est pas perdue
    if (!st.dirty) { st.dirty = true; refreshBar(); }
    scheduleRefresh();
    scheduleReview();
    scheduleAutosave();
  };

  // ================================================================ utilitaires DOM
  const inDoc = (node) => !!node && document.body.contains(node) && !host.contains(node);
  const elOf = (node) => (node && node.nodeType === Node.TEXT_NODE ? node.parentElement : node);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fragment = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };
  function unwrap(el) { if (el.parentNode) el.replaceWith(...el.childNodes); }
  // Ancre de commentaire : un <span class="lhe-c"> autour du texte, ou l'attribut data-lhe-c posé sur une image,
  // une figure ou un tableau (rien n'est enveloppé). Retirer l'ancre : déplier le span, ou ôter les attributs.
  const isElAnchor = (a) => !(a.tagName === 'SPAN' && a.classList.contains('lhe-c'));
  function dropAnchor(a) {
    if (!isElAnchor(a)) { unwrap(a); return; }
    a.removeAttribute('data-lhe-c'); a.removeAttribute('data-lhe-draft'); a.removeAttribute('data-lhe-done');
  }
  // Une copie (dupliquer, coller) ne reprend pas le commentaire de l'original.
  const noElAnchors = (root) => { for (const a of [root, ...root.querySelectorAll('[data-lhe-c]')]) if (a.hasAttribute && a.hasAttribute('data-lhe-c') && isElAnchor(a)) dropAnchor(a); return root; };
  const placeCaret = (range) => { const s = getSelection(); s.removeAllRanges(); s.addRange(range); };
  const caretIn = (el, atEnd = false) => { const r = document.createRange(); r.selectNodeContents(el); r.collapse(!atEnd); placeCaret(r); };
  const focusDoc = () => { if (document.activeElement !== document.body && !document.body.contains(document.activeElement)) document.body.focus({ preventScroll: true }); };

  // Remet les attributs d'édition sur les images (après insertion, annulation, chargement).
  const prepareMedia = (root = document) => {
    root.querySelectorAll('.doc-grid, .doc-figure').forEach((el) => {
      if (el.getAttribute('contenteditable') !== 'false') el.setAttribute('contenteditable', 'false');
    });
    root.querySelectorAll('.doc-figure').forEach((fig) => {
      let cap = fig.querySelector(':scope > figcaption');
      if (!cap) { cap = document.createElement('figcaption'); fig.appendChild(cap); }
      if (cap.getAttribute('contenteditable') !== 'true') cap.setAttribute('contenteditable', 'true');
    });
  };

  // Marque l'élément racine d'un fragment HTML pour le retrouver après insertion.
  const tagNew = (html) => html.replace(/^(\s*<[a-z0-9-]+)/i, '$1 data-lhe-new=""');
  const takeNew = () => {
    const el = document.querySelector('[data-lhe-new]');
    if (el) el.removeAttribute('data-lhe-new');
    return el;
  };

  // --- Opérations annulables (pile native de Chrome) ---------------------------------
  // Remplace un élément par du HTML (vide = suppression). Renvoie le nouvel élément.
  const execReplace = (el, html) => {
    focusDoc();
    const r = document.createRange();
    r.selectNode(el);
    placeCaret(r);
    let ok;
    if (html) ok = document.execCommand('insertHTML', false, tagNew(html));
    else ok = document.execCommand('delete', false);
    let out = html ? takeNew() : null;
    if (!ok || (html && !out) || (!html && el.isConnected)) {
      // Repli sans historique si Chrome refuse l'opération.
      if (html) { const f = fragment(tagNew(html)); el.isConnected ? el.replaceWith(f) : null; out = takeNew(); }
      else if (el.isConnected) el.remove();
    }
    prepareMedia();
    markDirty();
    return out;
  };

  // Insère du HTML juste après un élément. Renvoie le nouvel élément.
  const execInsertAfter = (el, html) => {
    focusDoc();
    const r = document.createRange();
    r.setStartAfter(el);
    r.collapse(true);
    placeCaret(r);
    const needSpacer = !el.nextElementSibling && !el.closest('.doc-grid, td, th, li');
    const ok = document.execCommand('insertHTML', false, tagNew(html) + (needSpacer ? '<p data-lhe-spacer=""><br></p>' : ''));
    let out = takeNew();
    if (!ok || !out) { el.after(fragment(tagNew(html))); out = takeNew(); }
    prepareMedia();
    markDirty();
    return out;
  };

  // Insère du HTML juste avant un élément. Renvoie le nouvel élément.
  const execInsertBefore = (el, html) => {
    focusDoc();
    const r = document.createRange();
    r.setStartBefore(el);
    r.collapse(true);
    placeCaret(r);
    const ok = document.execCommand('insertHTML', false, tagNew(html));
    let out = takeNew();
    if (!ok || !out) { el.before(fragment(tagNew(html))); out = takeNew(); }
    prepareMedia();
    markDirty();
    return out;
  };

  // ================================================================ mode édition
  const warnScripts = () => {
    if (st.scriptWarned) return;
    const ext = [...document.scripts].filter((s) => s.src);
    if (!ext.length) return;
    st.scriptWarned = true;
    const names = ext.map((s) => s.src.split('/').pop().split('?')[0]).slice(0, 3).join(', ');
    toast(t('Ce document charge du JavaScript ({names}) : après sauvegarde, vérifiez que les éléments générés ne sont pas figés.', { names }), 8000);
  };

  // Page « complexe » : l'édition directe risque d'être écrasée ou de casser la page.
  const KNOWN_APPS = /(^|\.)((mail|docs|sheets|slides|drive|calendar|meet)\.google\.com|sharepoint\.com|office\.com|office365\.com|outlook\.(com|live\.com|office\.com)|teams\.microsoft\.com|notion\.(so|site)|figma\.com|miro\.com|atlassian\.net|slack\.com|canva\.com|airtable\.com|linkedin\.com|x\.com|facebook\.com)$/i;
  const complexityReasons = () => {
    const reasons = [];
    if (KNOWN_APPS.test(location.hostname)) reasons.push(t('application web connue (messagerie, suite bureautique, outil collaboratif, réseau social)'));
    if (document.querySelector('[contenteditable]:not(body):not(.doc-figure):not(.doc-grid):not(.doc-figure figcaption), [role="textbox"], .ProseMirror, .ql-editor, .CodeMirror, .monaco-editor, .cm-editor')) reasons.push(t('la page a déjà son propre éditeur'));
    if (document.querySelector('#__next, #__nuxt, #___gatsby, [data-reactroot], [ng-version], [data-v-app], [data-server-rendered], astro-island')) reasons.push(t('page pilotée par un framework JavaScript (React, Angular, Vue…), qui peut effacer vos modifications'));
    const n = document.getElementsByTagName('*').length;
    if (n > 6000) reasons.push(t('page très lourde ({n} éléments)', { n: n.toLocaleString(LOC) }));
    const shadowHosts = [...document.querySelectorAll('*')].filter((el) => el.shadowRoot && el !== host).length;
    if (shadowHosts > 10) reasons.push(t('composants isolés (Shadow DOM) dont le texte n’est pas modifiable'));
    if (document.querySelectorAll('iframe').length > 2) reasons.push(t('contenu dans des cadres (iframes) non modifiables'));
    if ([...document.querySelectorAll('canvas')].some((c) => c.clientWidth * c.clientHeight > 0.3 * innerWidth * innerHeight)) reasons.push(t('contenu dessiné (canvas), non modifiable'));
    return reasons;
  };
  // Pendant 3 s après l'activation : la page se modifie-t-elle toute seule ?
  const watchSelfMutation = () => {
    let lastInput = 0, count = 0;
    const onInput = () => { lastInput = Date.now(); };
    document.addEventListener('keydown', onInput, true);
    document.addEventListener('mousedown', onInput, true);
    const mo = new MutationObserver((list) => {
      if (Date.now() - lastInput < 400) return;
      for (const m of list) if (!host.contains(m.target) && m.target.id !== EDIT_CSS_ID) count++;
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    setTimeout(() => {
      mo.disconnect();
      document.removeEventListener('keydown', onInput, true);
      document.removeEventListener('mousedown', onInput, true);
      if (count > 40 && st.editing) toast(t('Attention : cette page se modifie toute seule. Vos modifications risquent d’être écrasées.'), 9000);
    }, 3000);
  };
  const warnComplexity = () => {
    if (st.complexWarned) return;
    st.complexWarned = true;
    const reasons = complexityReasons();
    if (reasons.length) {
      toast(t("Site complexe : l'édition peut échouer ou être perdue ({reasons}).", { reasons: reasons.join(' · ') }), 11000);
      console.warn('[Gomme] Site complexe :', reasons);
    } else if (IS_FILE) warnScripts();
    watchSelfMutation();
  };

  const setEditing = (on) => {
    if (on === st.editing) return;
    st.editing = on;
    if (on) {
      ensureStyle(EDIT_CSS_ID, EDIT_CSS);
      stripReadableLayer(); // couche de lecture d'un fichier à relire
      // État d'origine des <details> gardé en attribut (survit à l'annulation de la revue), remis à l'enregistrement.
      document.querySelectorAll('details').forEach((d) => {
        if (!d.hasAttribute('data-lhe-open')) d.setAttribute('data-lhe-open', d.open ? '1' : '0');
        d.open = true;
      });
      prepareMedia();
      document.documentElement.setAttribute('data-lhe-mode', rv.mode);
      document.body.setAttribute('contenteditable', 'true');
      document.body.focus({ preventScroll: true });
      warnComplexity();
      onEditStart();
      checkLinked();
    } else {
      hideDiff();
      document.body.removeAttribute('contenteditable');
      document.documentElement.removeAttribute('data-lhe-mode');
      document.getElementById(EDIT_CSS_ID)?.remove();
      document.querySelectorAll('details[data-lhe-open]').forEach((d) => { d.open = d.getAttribute('data-lhe-open') === '1'; d.removeAttribute('data-lhe-open'); });
      helpEl.classList.remove('on');
      hidePop();
      select(null);
      if (rv.draft) cancelDraft();
      hideCPlus();
      hideEplus();
      dropLock();
      // Édition coupée : le panneau n'a plus rien à montrer, on le ferme (sans compter comme une fermeture voulue).
      const p = SIDE.port;
      if (p) {
        SIDE.port = null; rv.panel = false; rv.naming = false;
        try { p.postMessage({ type: 'close', auto: true }); } catch { /* déjà fermé */ }
        setTimeout(() => { try { p.disconnect(); } catch { /* déjà fermé */ } }, 100);
      }
    }
    refreshBar();
    scheduleRefresh();
    refreshReview();
  };
  const toggle = () => { if (!st.retired) setEditing(!st.editing); };

  // ================================================================ curseur
  document.addEventListener('selectionchange', () => {
    if (!st.editing) return;
    const s = getSelection();
    if (s.rangeCount && inDoc(s.getRangeAt(0).startContainer)) st.range = s.getRangeAt(0).cloneRange();
    scheduleRefresh();
  });

  // Bloc après lequel insérer un média, à partir du curseur.
  const anchorBlock = (range) => {
    const node = elOf(range.startContainer);
    if (!node || !inDoc(node)) return null;
    if (node.closest('figcaption')) return node.closest('.doc-grid') || node.closest('.doc-figure');
    let block = node.closest('p,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,pre,table,figure,.doc-grid,hr,summary,dl');
    if (!block) return null;
    if (block.tagName === 'SUMMARY') return block;
    for (let l = block.parentElement && block.parentElement.closest('ul,ol'); l; l = l.parentElement && l.parentElement.closest('ul,ol')) block = l;
    if (block.tagName === 'TABLE' && block.parentElement !== document.body && block.parentElement.children.length === 1) block = block.parentElement;
    return block.closest('.doc-grid') || block;
  };

  const insertBlockHTML = (html) => {
    ensureStyle(MEDIA_CSS_ID, MEDIA_CSS);
    const range = st.range && inDoc(st.range.startContainer) ? st.range : null;
    let block = range ? anchorBlock(range) : null;
    if (!block && range && elOf(range.startContainer) !== document.body) {
      // Curseur dans un conteneur sans bloc identifiable : insertion au curseur.
      focusDoc();
      placeCaret(range);
      document.execCommand('insertHTML', false, tagNew(html));
      const out = takeNew();
      prepareMedia();
      markDirty();
      return out;
    }
    if (!block) {
      const main = document.querySelector('main, article') || document.body;
      block = main.lastElementChild || main.appendChild(document.createElement('p'));
      return execInsertAfter(block, html);
    }
    // Liste : coupée à l'élément du curseur, plutôt que d'insérer après la liste entière.
    const li = elOf(range.startContainer).closest('li');
    if (li && /^(UL|OL)$/.test(block.tagName) && block.contains(li)) {
      const kids = [...block.children];
      const item = kids.find((c) => c === li || c.contains(li));
      const i = item ? kids.indexOf(item) + (atBlockStart(item, range) ? 0 : 1) : kids.length;
      if (i <= 0) return execInsertBefore(block, html);
      if (i < kids.length) return splitListAt(block, i, html);
      return execInsertAfter(block, html);
    }
    // Curseur en tout début de bloc (ou ligne vide) : avant le bloc.
    if (block.tagName !== 'SUMMARY' && atBlockStart(block, range)) return execInsertBefore(block, html);
    return execInsertAfter(block, html);
  };

  // Le curseur est-il au tout début du bloc (rien de visible avant lui) ?
  const atBlockStart = (block, range) => {
    const r = document.createRange();
    try { r.setStart(block, 0); r.setEnd(range.startContainer, range.startOffset); } catch { return false; }
    if (!block.contains(range.startContainer)) return false;
    return !r.toString().trim() && !r.cloneContents().querySelector('img,svg,figure,.doc-grid');
  };

  // Coupe une liste avant son i-ème élément et place le média entre les deux morceaux.
  // Opération DOM directe (l'insertHTML de Chrome fusionne les blocs voisins), annulable en un coup.
  const splitListAt = (list, i, html) => {
    const media = fragment(html).firstElementChild;
    const tail = list.cloneNode(false);
    tail.removeAttribute('id');
    const moved = [...list.children].slice(i);
    if (list.tagName === 'OL' && !list.hasAttribute('reversed')) {
      const before = [...list.children].slice(0, i).filter((c) => c.tagName === 'LI').length;
      tail.setAttribute('start', String((parseInt(list.getAttribute('start'), 10) || 1) + before));
    }
    const apply = () => {
      if (!list.isConnected || media.isConnected) return false;
      tail.append(...moved); list.after(media, tail); prepareMedia(); select(media);
    };
    const revert = () => {
      if (!list.isConnected || !tail.isConnected) return false;
      list.append(...[...tail.children]); media.remove(); tail.remove(); select(null);
    };
    pushOp(revert, apply);
    apply();
    markDirty();
    return media;
  };

  // ================================================================ images
  const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };

  const processImage = async (file) => {
    const t = file.type;
    if (t === 'image/svg+xml' || t === 'image/gif') return { blob: file, ext: t === 'image/gif' ? 'gif' : 'svg' };
    const bmp = await createImageBitmap(file);
    let w = bmp.width, h = bmp.height;
    const resized = w > MAX_W;
    if (resized) { h = Math.round((h * MAX_W) / w); w = MAX_W; }
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', QUALITY));
    if (!blob) throw new Error('conversion impossible');
    if (!resized && blob.size >= file.size && /png|jpe?g|webp/.test(t)) return { blob: file, ext: t.split('/')[1].replace('jpeg', 'jpg') };
    return { blob, ext: 'webp' };
  };

  const figureHTML = async (file) => {
    const { blob, ext } = await processImage(file);
    const url = URL.createObjectURL(blob);
    st.pending.set(url, { blob, path: `img/${slug}-${stamp()}-${++st.seq}.${ext}` });
    const alt = /^image\.\w+$/i.test(file.name || '') ? '' : (file.name || '').replace(/\.[^.]+$/, '');
    return `<figure class="doc-figure" contenteditable="false"><img src="${url}" alt="${esc(alt)}" data-lhe-pending=""><figcaption contenteditable="true"></figcaption></figure>`;
  };

  const onlyImages = (files) => [...(files || [])].filter((f) => f.type && f.type.startsWith('image/'));
  const defaultCols = (n) => (n <= 1 ? 1 : n === 2 ? 2 : n === 3 ? 3 : n === 4 ? 2 : 3);
  const gridHTML = (figs, cols) => `<div class="doc-grid" data-cols="${cols}" contenteditable="false">${figs.join('')}</div>`;
  const cleanOuter = (el) => el.outerHTML.replace(/\sdata-lhe-new=""/g, '');

  const insertImages = async (files, { asGrid = false } = {}) => {
    files = onlyImages(files);
    if (!files.length) return;
    if (!st.editing) setEditing(true);
    try {
      const figs = [];
      for (const f of files) figs.push(await figureHTML(f));
      const html = figs.length === 1 && !asGrid ? figs[0] : gridHTML(figs, defaultCols(figs.length));
      const el = insertBlockHTML(html);
      if (el) select(el);
    } catch (err) {
      console.error('[Gomme]', err);
      toast(t('Impossible de traiter cette image'));
    }
  };

  const pickFiles = (multiple) => new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = multiple;
    input.onchange = () => resolve([...(input.files || [])]);
    input.click();
  });

  // Ajoute des figures (HTML) à une grille ou transforme une figure seule en grille.
  const addFiguresTo = (target, figsHTML) => {
    const grid = target.classList.contains('doc-grid') ? target : target.closest('.doc-grid');
    if (grid) {
      const c = grid.cloneNode(true);
      c.insertAdjacentHTML('beforeend', figsHTML.join(''));
      return execReplace(grid, cleanOuter(c));
    }
    const n = 1 + figsHTML.length;
    return execReplace(target, gridHTML([cleanOuter(target), ...figsHTML], defaultCols(n)));
  };

  // ================================================================ actions sur figures / grilles
  const gridOf = (el) => (el.classList.contains('doc-grid') ? el : el.closest('.doc-grid'));
  const indexIn = (el) => [...el.parentElement.children].indexOf(el);

  const figAct = {
    move(fig, dir) {
      const grid = gridOf(fig);
      if (!grid || fig === grid) return;
      const i = indexIn(fig), j = i + dir;
      const c = grid.cloneNode(true);
      const kids = [...c.children];
      if (j < 0 || j >= kids.length) return;
      dir < 0 ? kids[j].before(kids[i]) : kids[j].after(kids[i]);
      const ng = execReplace(grid, cleanOuter(c));
      if (ng) select(ng.children[j]);
    },
    remove(el) {
      const grid = gridOf(el);
      if (grid && grid !== el) {
        const c = grid.cloneNode(true);
        c.children[indexIn(el)].remove();
        const rest = c.querySelectorAll(':scope > .doc-figure');
        execReplace(grid, rest.length === 1 ? cleanOuter(rest[0]) : rest.length ? cleanOuter(c) : '');
      } else execReplace(el, '');
      select(null);
    },
    cols(el, n) {
      const grid = gridOf(el);
      if (!grid) return;
      const c = grid.cloneNode(true);
      c.dataset.cols = String(n);
      const ng = execReplace(grid, cleanOuter(c));
      if (ng) select(el === grid ? ng : ng.children[indexIn(el)]);
    },
    async add(el) {
      const files = onlyImages(await pickFiles(true));
      if (!files.length) return;
      const figs = [];
      for (const f of files) figs.push(await figureHTML(f));
      const ng = addFiguresTo(el, figs);
      if (ng) select(ng);
    },
    duplicate(el) {
      const grid = gridOf(el);
      if (grid && grid !== el) {
        const c = grid.cloneNode(true);
        const i = indexIn(el);
        c.children[i].after(noElAnchors(c.children[i].cloneNode(true)));
        const ng = execReplace(grid, cleanOuter(c));
        if (ng) select(ng.children[i + 1]);
      } else {
        const n = execInsertAfter(el, cleanOuter(noElAnchors(el.cloneNode(true))));
        if (n) select(n);
      }
    },
  };

  // ================================================================ tableaux
  const cellPos = (cell) => {
    const table = cell.closest('table');
    const rows = [...table.rows];
    return { table, r: rows.indexOf(cell.parentElement), c: cell.cellIndex };
  };
  const focusCell = (table, r, c) => {
    const row = table && table.rows[Math.max(0, Math.min(r, table.rows.length - 1))];
    const cell = row && row.cells[Math.max(0, Math.min(c, row.cells.length - 1))];
    if (cell) caretIn(cell, true);
  };
  const emptyCell = (tag = 'td') => { const c = document.createElement(tag); c.innerHTML = '<br>'; return c; };

  const tableOps = {
    rowAdd(cell) {
      const { table, r, c } = cellPos(cell);
      const t = table.cloneNode(true);
      const tr = t.rows[r];
      const row = document.createElement('tr');
      for (let i = 0; i < tr.cells.length; i++) row.appendChild(emptyCell());
      let newIndex = r + 1;
      if (tr.parentElement.tagName === 'THEAD') {
        let tb = t.tBodies[0];
        if (!tb) { tb = document.createElement('tbody'); t.appendChild(tb); }
        tb.insertBefore(row, tb.firstChild);
        newIndex = [...t.rows].indexOf(row);
      } else tr.after(row);
      const nt = execReplace(table, cleanOuter(t));
      focusCell(nt, newIndex, c);
    },
    rowDel(cell) {
      const { table, r, c } = cellPos(cell);
      const t = table.cloneNode(true);
      t.rows[r].remove();
      const nt = execReplace(table, t.rows.length ? cleanOuter(t) : '');
      if (nt) focusCell(nt, r, c);
    },
    colAdd(cell) {
      const { table, r, c } = cellPos(cell);
      const t = table.cloneNode(true);
      for (const row of t.rows) {
        const ref = row.cells[Math.min(c, row.cells.length - 1)];
        const n = emptyCell(ref ? ref.tagName.toLowerCase() : 'td');
        ref ? ref.after(n) : row.appendChild(n);
      }
      const nt = execReplace(table, cleanOuter(t));
      focusCell(nt, r, c + 1);
    },
    colDel(cell) {
      const { table, r, c } = cellPos(cell);
      const t = table.cloneNode(true);
      for (const row of [...t.rows]) if (row.cells[c]) row.cells[c].remove();
      const keep = t.rows[0] && t.rows[0].cells.length;
      const nt = execReplace(table, keep ? cleanOuter(t) : '');
      if (nt) focusCell(nt, r, c - 1);
    },
  };

  // ================================================================ déplacer une image / grille dans le document
  // Blocs de premier niveau du flux visible (un tableau seul dans son conteneur compte pour le conteneur).
  const FLOW_SEL = 'p,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,pre,table,figure,.doc-grid,hr,dl,details';
  const isFlow = (el) => el.matches(FLOW_SEL) && !(el.tagName === 'DETAILS' && el.open);
  const flowBlocks = (skip) => {
    const out = [];
    for (const el of document.body.querySelectorAll(FLOW_SEL)) {
      if (!isFlow(el) || skip === el || skip.contains(el) || el.closest('summary') || !el.getClientRects().length) continue;
      let nested = false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (isFlow(p)) { nested = true; break; }
      if (nested) continue;
      const wrap = el.tagName === 'TABLE' && el.parentElement !== document.body && el.parentElement.children.length === 1;
      out.push(wrap ? el.parentElement : el);
    }
    return out;
  };

  // Déplacement : une seule entrée d'annulation, sans recréer les nœuds (la pile native de Chrome reste valable).
  const moveBlock = (el, target, before, keep = el) => {
    if (!target || target === el || target.contains(el)) return;
    if ((before ? target.previousElementSibling : target.nextElementSibling) === el) return;
    const from = { parent: el.parentNode, next: el.nextSibling };
    before ? target.before(el) : target.after(el);
    const to = { parent: el.parentNode, next: el.nextSibling };
    const put = (p) => {
      if (!el.isConnected || !p.parent.isConnected) return false; // l'image a été retirée entre-temps
      p.parent.insertBefore(el, p.next && p.next.parentNode === p.parent ? p.next : null);
      select(keep.isConnected ? keep : el);
      el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    };
    pushOp(() => put(from), () => put(to));
    markDirty();
    select(keep.isConnected ? keep : el);
    el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  };
  const nudgeBlock = (sel, dir) => {
    const el = gridOf(sel) || sel;
    const blocks = flowBlocks(el);
    let i = blocks.findIndex((b) => el.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING && !b.contains(el));
    if (i < 0) i = blocks.length; // blocks[i - 1] précède, blocks[i] suit
    const tgt = dir < 0 ? blocks[i - 1] : blocks[i];
    if (!tgt) return; // déjà tout en haut / en bas
    moveBlock(el, tgt, dir < 0, sel);
  };

  // ================================================================ sélection et barre contextuelle
  const select = (el) => {
    st.selected = el && el.isConnected ? el : null;
    ctx.dataset.key = '';
    scheduleRefresh();
  };

  const currentCell = () => {
    if (!st.editing) return null;
    const s = getSelection();
    if (!s.rangeCount) return null;
    const n = elOf(s.getRangeAt(0).startContainer);
    return n && inDoc(n) && !n.closest('figcaption') ? n.closest('td,th') : null;
  };

  const b = (act, html, cls = '', title = '') => `<button data-act="${act}" class="${cls}" title="${esc(title)}">${html}</button>`;
  const sep = '<span class="sep"></span>';

  const renderCtx = (kind, target) => {
    const grid = kind === 'table' ? null : gridOf(target);
    const key = [kind, grid ? grid.dataset.cols : '', kind === 'fig' && grid ? indexIn(target) : ''].join(':');
    if (ctx.dataset.key === key) return;
    ctx.dataset.key = key;
    let h = '';
    if (kind === 'table') {
      h = `<span class="lbl">${t('Tableau')}</span>` +
        b('rowAdd', `${I.plus}${t('Ligne')}`, '', t('Ajouter une ligne dessous')) + b('rowDel', `${I.minus}${t('Ligne')}`, 'danger', t('Supprimer la ligne')) + sep +
        b('colAdd', `${I.plus}${t('Colonne')}`, '', t('Ajouter une colonne à droite')) + b('colDel', `${I.minus}${t('Colonne')}`, 'danger', t('Supprimer la colonne')) + sep +
        b('comment', I.comment, 'icon', t('Commenter le tableau'));
    } else {
      const inGrid = kind === 'fig' && grid;
      const kUp = { k: `${K.alt}↑` }, kDown = { k: `${K.alt}↓` };
      h += b('up', I.up, 'icon', grid ? t('Monter la grille ({k}), ou glisser', kUp) : t('Monter ({k}), ou glisser', kUp))
        + b('down', I.down, 'icon', grid ? t('Descendre la grille ({k}), ou glisser', kDown) : t('Descendre ({k}), ou glisser', kDown)) + sep;
      if (inGrid) h += b('left', I.left, 'icon', t('Déplacer à gauche ({k})', { k: `${K.alt}←` })) + b('right', I.right, 'icon', t('Déplacer à droite ({k})', { k: `${K.alt}→` })) + sep;
      h += b('add', `${I.plus}${t('Image')}`, '', grid ? t('Ajouter des images à la grille') : t('Ajouter des images à côté (crée une grille)'));
      if (grid) {
        h += sep + `<span class="lbl">${t('Colonnes')}</span>`;
        for (const n of [1, 2, 3, 4]) h += b('cols' + n, String(n), 'seg' + (String(n) === (grid.dataset.cols || '2') ? ' cur' : ''));
      }
      if (kind === 'fig') h += sep + b('comment', I.comment, 'icon', t('Commenter l’image ({k})', { k: `${K.mod}${K.alt}M` }));
      h += sep + b('dup', I.copy, 'icon', t('Dupliquer ({k})', { k: `${K.mod}D` }));
      h += b('del', I.trash, 'icon danger', kind === 'grid' ? t('Supprimer la grille (Suppr)') : (grid ? t('Retirer de la grille (Suppr)') : t('Supprimer (Suppr)')));
    }
    ctx.innerHTML = h;
    labelIcons(ctx);
  };

  const place = (rect, box) => {
    ctx.classList.add('on');
    const z = uiZoom(), cb = ctx.getBoundingClientRect();
    const h = cb.height || 36 * z, w = cb.width || 220 * z;
    let top = rect.top - h - 8;
    if (top < 8) top = Math.min(rect.bottom + 8, innerHeight - h - 8);
    ctx.style.top = top / z + 'px';
    ctx.style.left = Math.max(8, Math.min(rect.left, innerWidth - w - 8)) / z + 'px';
    if (box) {
      Object.assign(selBox.style, { display: 'block', top: rect.top - 4 + 'px', left: rect.left - 4 + 'px', width: rect.width + 8 + 'px', height: rect.height + 8 + 'px' });
    } else selBox.style.display = 'none';
  };

  const hideCtx = () => { ctx.classList.remove('on'); selBox.style.display = 'none'; ctx.dataset.kind = ''; ctx.dataset.key = ''; };

  let rafId = 0;
  function scheduleRefresh() { if (!rafId) rafId = requestAnimationFrame(refreshCtx); }
  function refreshCtx() {
    rafId = 0;
    if (!st.editing || rv.mode !== 'edit' || drag.on) return hideCtx();
    if (st.selected && !st.selected.isConnected) st.selected = null;
    if (st.selected) {
      const kind = st.selected.classList.contains('doc-grid') ? 'grid' : 'fig';
      renderCtx(kind, st.selected);
      ctx.dataset.kind = kind;
      return place(st.selected.getBoundingClientRect(), true);
    }
    const cell = currentCell();
    if (cell) {
      renderCtx('table', cell);
      ctx.dataset.kind = 'table';
      ctx._cell = cell;
      return place(cell.getBoundingClientRect(), false);
    }
    hideCtx();
  }
  addEventListener('scroll', scheduleRefresh, { passive: true, capture: true });
  addEventListener('resize', scheduleRefresh);

  ctx.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const act = btn.dataset.act;
    if (ctx.dataset.kind === 'table') {
      const cell = ctx._cell && ctx._cell.isConnected ? ctx._cell : currentCell();
      if (cell && act === 'comment') { addComment(cell.closest('table')); return; }
      if (cell && tableOps[act]) tableOps[act](cell);
      ctx.dataset.key = '';
      return scheduleRefresh();
    }
    const t = st.selected;
    if (!t) return;
    if (act.startsWith('cols')) figAct.cols(t, +act.slice(4));
    else if (act === 'up' || act === 'down') nudgeBlock(t, act === 'up' ? -1 : 1);
    else if (act === 'left') figAct.move(t, -1);
    else if (act === 'right') figAct.move(t, 1);
    else if (act === 'add') figAct.add(t);
    else if (act === 'dup') figAct.duplicate(t);
    else if (act === 'del') figAct.remove(t);
    else if (act === 'comment') addComment(t);
  });

  // Clic sur une image / une grille : sélection.
  document.addEventListener('mousedown', (e) => {
    if (!st.editing || rv.mode !== 'edit' || host.contains(e.target) || !e.target.closest) return;
    const t = e.target;
    if (t.closest('figcaption')) { st.selected = null; scheduleRefresh(); return; }
    const hit = t.closest('.doc-figure') || t.closest('.doc-grid');
    if (hit) {
      e.preventDefault();
      select(hit);
      if (e.button === 0) Object.assign(drag, { el: gridOf(hit) || hit, x: e.clientX, y: e.clientY, on: false, blocks: null, target: null });
    } else if (st.selected) select(null);
  }, true);

  // Glisser une image / une grille sélectionnée : un trait indique où elle sera posée.
  const dropEl = $('drop');
  function pickDrop(x, y) {
    let best = null, bd = Infinity;
    for (const bl of drag.blocks) {
      const r = bl.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
      const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
      const d = dx * 3 + dy; // privilégie la colonne sous le pointeur
      if (d < bd) { bd = d; best = { bl, r }; }
    }
    if (!best) return;
    drag.target = best.bl;
    drag.before = y < best.r.top + best.r.height / 2;
    Object.assign(dropEl.style, { display: 'block', top: (drag.before ? best.r.top - 4 : best.r.bottom + 2) + 'px', left: best.r.left + 'px', width: best.r.width + 'px' });
  }
  function endDrag(commit) {
    const { el, on, target, before } = drag;
    Object.assign(drag, { el: null, on: false, blocks: null, target: null });
    dropEl.style.display = 'none';
    if (!el) return;
    el.removeAttribute('data-lhe-drag');
    document.documentElement.removeAttribute('data-lhe-dragging');
    if (on && commit && target) moveBlock(el, target, before, st.selected || el);
    scheduleRefresh();
  }
  document.addEventListener('mousemove', (e) => {
    if (!drag.el) return;
    if (!(e.buttons & 1)) { endDrag(false); return; }
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.on = true;
      drag.blocks = flowBlocks(drag.el);
      drag.el.setAttribute('data-lhe-drag', '');
      document.documentElement.setAttribute('data-lhe-dragging', '');
      hideCtx();
    }
    e.preventDefault();
    if (e.clientY < 48) scrollBy(0, -18); else if (e.clientY > innerHeight - 48) scrollBy(0, 18);
    pickDrop(e.clientX, e.clientY);
  }, true);
  document.addEventListener('mouseup', () => { if (drag.el) endDrag(true); }, true);

  // ================================================================ copier / couper / coller
  const clipHTML = (el) => {
    const c = el.cloneNode(true);
    c.setAttribute(CLIP_MARK, '');
    c.querySelectorAll('[contenteditable]').forEach((n) => n.removeAttribute('contenteditable'));
    c.removeAttribute('contenteditable');
    return c.outerHTML;
  };
  const clipText = (el) => [...el.querySelectorAll('figure, .doc-figure')].concat(el.matches('.doc-figure') ? [el] : [])
    .map((f) => (f.querySelector('figcaption')?.textContent || f.querySelector('img')?.alt || '[image]').trim()).join('\n');

  const inCaption = (e) => !!(e.target && e.target.closest && e.target.closest('figcaption'));

  document.addEventListener('copy', (e) => {
    if (!st.editing || !st.selected || inCaption(e)) return;
    e.preventDefault();
    e.clipboardData.setData('text/html', clipHTML(noElAnchors(st.selected.cloneNode(true)))); // copier : sans le commentaire (couper le garde)
    e.clipboardData.setData('text/plain', clipText(st.selected));
  }, true);

  document.addEventListener('cut', (e) => {
    if (!st.editing || e.target === host) return;
    if (rv.mode !== 'edit') {
      // Commenter : couper = copier, rien n'est retiré.
      e.preventDefault();
      const r = selRange();
      if (!r || r.collapsed) return;
      e.clipboardData.setData('text/plain', selText());
      nudge('comment');
      return;
    }
    if (!st.selected || inCaption(e)) return;
    e.preventDefault();
    e.clipboardData.setData('text/html', clipHTML(st.selected));
    e.clipboardData.setData('text/plain', clipText(st.selected));
    figAct.remove(st.selected);
  }, true);

  // Collage depuis l'extérieur : on ne garde que la structure utile (pas de styles Word/Teams).
  const ALLOWED = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'A', 'UL', 'OL', 'LI', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'SPAN', 'CODE', 'PRE', 'SUB', 'SUP']);
  const DROP = new Set(['STYLE', 'SCRIPT', 'META', 'LINK', 'TITLE', 'HEAD', 'IMG', 'SVG', 'IFRAME', 'OBJECT', 'XML', 'TEMPLATE']);
  const sanitize = (html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === Node.COMMENT_NODE) { child.remove(); continue; }
        if (child.nodeType !== Node.ELEMENT_NODE) continue;
        const tag = child.tagName.toUpperCase();
        if (DROP.has(tag) || tag.includes(':')) { child.remove(); continue; }
        walk(child);
        if (!ALLOWED.has(tag)) {
          if ((tag === 'DIV' || tag === 'SECTION') && child.nextSibling) child.after(doc.createElement('br'));
          child.replaceWith(...child.childNodes);
          continue;
        }
        for (const a of [...child.attributes]) {
          const keep = (a.name === 'href' && tag === 'A' && !/^\s*javascript:/i.test(a.value)) ||
            (a.name === 'class' && !/mso|apple-|docs-|ui-|lhe-/i.test(a.value)) || a.name === 'colspan' || a.name === 'rowspan';
          if (!keep) child.removeAttribute(a.name);
        }
        if (tag === 'SPAN' && !child.attributes.length) child.replaceWith(...child.childNodes);
      }
    };
    walk(doc.body);
    return doc.body.innerHTML;
  };

  const pasteFigures = (html) => {
    const f = fragment(html);
    const roots = [...f.querySelectorAll(`[${CLIP_MARK}]`)];
    if (!roots.length) return false;
    roots.forEach((r) => r.removeAttribute(CLIP_MARK));
    const figs = roots.flatMap((r) => (r.matches('.doc-grid') ? [r] : [r]));
    const target = st.selected;
    if (target && gridOf(target) && figs.every((x) => x.matches('.doc-figure'))) {
      const ng = addFiguresTo(gridOf(target), figs.map((x) => x.outerHTML));
      if (ng) select(ng);
    } else if (target) {
      const n = execInsertAfter(target, figs.map((x) => x.outerHTML).join(''));
      if (n) select(n);
    } else {
      const n = insertBlockHTML(figs.map((x) => x.outerHTML).join(''));
      if (n) select(n);
    }
    return true;
  };

  document.addEventListener('paste', (e) => {
    if (!st.editing || host.contains(e.target)) return;
    if (rv.mode !== 'edit') { e.preventDefault(); nudge('comment'); return; }
    const cd = e.clipboardData;
    const plain = st.plainPaste;
    const files = plain ? [] : onlyImages(cd.files);
    const html = plain ? '' : cd.getData('text/html');
    const text = cd.getData('text/plain');
    const caption = inCaption(e);
    let run = null;
    if (files.length) {
      run = () => {
        if (st.selected) {
          // Image collée sur une image sélectionnée : ajout à côté (grille).
          Promise.all(files.map(figureHTML)).then((figs) => { const ng = addFiguresTo(st.selected, figs); if (ng) select(ng); });
        } else insertImages(files);
      };
    } else if (html && html.includes(CLIP_MARK)) run = () => pasteFigures(html);
    else if (caption || plain) run = () => { document.execCommand('insertText', false, caption ? text.replace(/\s*\n\s*/g, ' ') : text); markDirty(); };
    else if (html) run = () => { document.execCommand('insertHTML', false, sanitize(html)); markDirty(); };
    if (!run) return;
    e.preventDefault();
    // Collage lancé depuis la barre (execCommand('paste')) : Chrome refuse un execCommand imbriqué, on diffère.
    st.pasteViaExec ? setTimeout(run, 0) : run();
  }, true);

  // ================================================================ glisser-déposer
  const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  document.addEventListener('dragover', (e) => {
    if (!st.editing || !hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, true);
  document.addEventListener('drop', async (e) => {
    if (!st.editing || !hasFiles(e)) return;
    e.preventDefault();
    if (rv.mode !== 'edit') { toast(t('Les images s’ajoutent en mode Éditer')); return; }
    const files = onlyImages(e.dataTransfer.files);
    if (!files.length) { toast(t('Seules les images peuvent être déposées')); return; }
    const onMedia = e.target.closest && (e.target.closest('.doc-figure') || e.target.closest('.doc-grid'));
    if (onMedia) {
      const figs = [];
      for (const f of files) figs.push(await figureHTML(f));
      const ng = addFiguresTo(onMedia, figs);
      if (ng) select(ng);
      return;
    }
    const r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY);
    if (r && inDoc(r.startContainer)) st.range = r;
    insertImages(files);
  }, true);

  // ================================================================ barre de sélection (façon PopClip)
  // Apparaît quand on sélectionne du texte à la souris (glisser, double ou triple clic, Maj+clic),
  // sur appui long sans sélection, ou au clavier avec ⌘⇧K (navigation ← → ↓ ↑ ↵ Échap).
  const popEl = $('pop');
  const pop = { open: false, kb: false, items: [], path: [], idx: 0, rect: null };
  const MODIFIERS = ['Shift', 'Meta', 'Control', 'Alt', 'CapsLock'];

  const selRange = () => {
    const s = getSelection();
    return s.rangeCount && inDoc(s.getRangeAt(0).commonAncestorContainer) ? s.getRangeAt(0) : null;
  };
  const selText = () => getSelection().toString();

  // Re-sélectionne le texte transformé (du début d'origine jusqu'au curseur).
  const reselect = (sc, so) => {
    const s = getSelection();
    if (!s.rangeCount || !sc.isConnected) return;
    const end = s.getRangeAt(0);
    try {
      const r = document.createRange();
      r.setStart(sc, Math.min(so, sc.nodeType === Node.TEXT_NODE ? sc.length : sc.childNodes.length));
      r.setEnd(end.endContainer, end.endOffset);
      if (!r.collapsed) placeCaret(r);
    } catch { /* sélection impossible à reconstituer : on laisse le curseur */ }
  };

  // Transforme le texte sélectionné en conservant gras, liens… (annulable avec ⌘Z).
  const transformText = (fn) => {
    const r = selRange();
    if (!r || r.collapsed) return;
    const frag = r.cloneContents();
    const walker = document.createTreeWalker(frag, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const state = { prev: '', cap: true };
    for (const n of nodes) n.nodeValue = fn(n.nodeValue, state);
    const sc = r.startContainer, so = r.startOffset;
    if (frag.querySelector('*')) {
      const d = document.createElement('div');
      d.appendChild(frag);
      document.execCommand('insertHTML', false, d.innerHTML);
    } else document.execCommand('insertText', false, nodes.map((n) => n.nodeValue).join(''));
    reselect(sc, so);
    markDirty();
  };

  const isLetter = (c) => /\p{L}/u.test(c);
  // Casse selon la langue du document (règles du turc, du néerlandais IJ…), sinon celle de l'interface.
  const CASE_LOC = (() => { try { const l = document.documentElement.lang; return l && Intl.getCanonicalLocales(l)[0]; } catch { return null; } })() || LOC;
  const up = (c) => c.toLocaleUpperCase(CASE_LOC);
  const low = (c) => c.toLocaleLowerCase(CASE_LOC);
  const CASES = {
    upper: (t) => up(t),
    lower: (t) => low(t),
    words: (t, s) => {
      let out = '';
      for (const c of t) { out += isLetter(c) && !isLetter(s.prev) && !/[\p{N}'’]/u.test(s.prev) ? up(c) : c; s.prev = c; }
      return out;
    },
    sentence: (t, s) => {
      let out = '';
      for (const c of t) {
        if (isLetter(c)) { out += s.cap ? up(c) : low(c); s.cap = false; }
        else { out += c; if (/[.!?…]/.test(c)) s.cap = true; }
      }
      return out;
    },
  };

  const QUOTES = { fr: ['« ', ' »'], en: ['“', '”'], straight: ['"', '"'] };
  const wrapQuotes = (kind) => {
    const r = selRange();
    if (!r || r.collapsed) return;
    const [open, close] = QUOTES[kind];
    const start = r.cloneRange(); start.collapse(true);
    const end = r.cloneRange(); end.collapse(false);
    placeCaret(end.cloneRange());
    document.execCommand('insertText', false, close);
    placeCaret(start);
    document.execCommand('insertText', false, open);
    try {
      const after = getSelection().getRangeAt(0);
      const sel = document.createRange();
      sel.setStart(after.startContainer, after.startOffset);
      sel.setEnd(end.startContainer, end.startOffset);
      if (!sel.collapsed) placeCaret(sel);
    } catch { /* garde le curseur */ }
    markDirty();
  };

  const BLOCKS = 'p,div,li,h1,h2,h3,h4,h5,h6,ul,ol,table,tr,td,th,blockquote,figure,section,article';
  const toggleMark = () => {
    const r = selRange();
    if (!r || r.collapsed) return;
    ensureStyle(MEDIA_CSS_ID, MEDIA_CSS);
    const m = elOf(r.commonAncestorContainer).closest('mark');
    if (m && inDoc(m)) {
      const rr = document.createRange();
      rr.selectNode(m);
      placeCaret(rr);
      document.execCommand('insertHTML', false, m.innerHTML);
    } else {
      const frag = r.cloneContents();
      if (frag.querySelector(BLOCKS)) document.execCommand('hiliteColor', false, '#fef08a'); // sélection sur plusieurs blocs
      else {
        const d = document.createElement('div');
        d.appendChild(frag);
        document.execCommand('insertHTML', false, `<mark>${d.innerHTML}</mark>`);
      }
    }
    markDirty();
  };

  const doPaste = async (plain) => {
    focusDoc();
    st.plainPaste = plain;
    st.pasteViaExec = true;
    let ok = false;
    try { ok = document.execCommand('paste'); } catch { ok = false; }
    st.plainPaste = false;
    st.pasteViaExec = false;
    if (ok) return;
    // Repli : API presse-papiers (Chrome peut demander l'autorisation une fois).
    try {
      if (plain) { document.execCommand('insertText', false, await navigator.clipboard.readText()); markDirty(); return; }
      const items = await navigator.clipboard.read();
      for (const it of items) {
        const t = it.types.find((x) => x.startsWith('image/'));
        if (t) { insertImages([new File([await it.getType(t)], 'image.' + t.split('/')[1], { type: t })]); return; }
      }
      for (const it of items) {
        if (it.types.includes('text/html')) {
          const h = await (await it.getType('text/html')).text();
          if (h.includes(CLIP_MARK)) pasteFigures(h);
          else { document.execCommand('insertHTML', false, sanitize(h)); markDirty(); }
          return;
        }
        if (it.types.includes('text/plain')) {
          document.execCommand('insertText', false, await (await it.getType('text/plain')).text());
          markDirty();
          return;
        }
      }
    } catch {
      toast(t('Collage refusé par Chrome : utilisez {k}', { k: `${K.mod}V` }));
    }
  };

  const POP_SEARCH = { id: 'search', html: I.search, tip: t('Rechercher sur le web') };
  // Dans la barre : icônes seules (le nom est dans l'infobulle). Dans Plus : icône + texte (voir popItem).
  const POP_COMMENT = { id: 'comment', html: I.comment, tip: t('Commenter la sélection ({k})', { k: `${K.mod}${K.alt}M` }) };
  // Toutes les actions de premier niveau ; l'ordre et celles affichées viennent des réglages.
  const POP_ALL = [
    POP_SEARCH,
    POP_COMMENT,
    { id: 'cut', html: I.cut, tip: t('Couper') },
    { id: 'copy', html: I.copy, tip: t('Copier') },
    { id: 'paste', html: I.paste, tip: t('Coller') },
    { id: 'bold', html: I.bold, tip: t('Gras ({k})', { k: `${K.mod}B` }) },
    { id: 'italic', html: I.italic, tip: t('Italique ({k})', { k: `${K.mod}I` }) },
    { id: 'underline', html: I.underline, tip: t('Souligné ({k})', { k: `${K.mod}U` }) },
    { id: 'mark', html: I.highlight, tip: t('Surligner (ou retirer le surlignage)') },
    { id: 'link', html: I.link, tip: t('Ajouter un lien ({k})', { k: `${K.mod}K` }) },
    { id: 'case', html: I.textCase, tip: t('Majuscules et minuscules'), folder: [
      { id: 'upper', html: t('MAJUSCULES') },
      { id: 'lower', html: t('minuscules') },
      { id: 'words', html: t('Mots Capitalisés') },
      { id: 'sentence', html: t('Début de phrase') },
    ] },
    { id: 'quotes', html: I.quotes, tip: t('Mettre entre guillemets'), folder: [
      { id: 'q-fr', html: t('« français »') },
      { id: 'q-en', html: t('“anglais”') },
      { id: 'q-straight', html: t('"droits"') },
    ] },
    { id: 'plain', html: I.plain, tip: t('Retirer toute mise en forme (gras, liens, surlignage…)') },
    { id: 'pastePlain', html: I.pastePlain, tip: t('Coller sans format') },
    { id: 'despace', html: I.despace, tip: t('Retirer tous les espaces') },
    { id: 'del', html: I.trash, tip: t('Supprimer la sélection') },
  ];
  // Appui long sans sélection (ou ⌘⇧K) : ajouter une image au curseur. Coller passe par ⌘V.
  const POP_EMPTY = [{ id: 'media', html: `<span class="mi">${I.image}</span><span>${t('Ajouter une image')}</span>` }];
  // IA : une consigne par entrée, lues dans les réglages à chaque ouverture (modifiables à chaud).
  const popAI = () => ({ id: 'ai', html: I.ai, tip: t('Demander à l’IA'), vertical: true,
    folder: (SET ? SET.promptsOf(S, t) : []).map((p, i) => ({ id: 'ai:' + i, html: esc(p) })) });
  // Titre : balises nues, qui prennent le style que le document prévoit déjà (aucune classe ajoutée).
  const POP_HEADING = { id: 'heading', html: I.heading, tip: t('Transformer en titre'), folder: [
    { id: 'h-p', html: t('Paragraphe') }, { id: 'h-h2', html: t('Titre 2') }, { id: 'h-h3', html: t('Titre 3') },
  ] };
  // Barre et sous-menu Plus (⋯) d'après les réglages ; `only` : actions permises dans le mode courant.
  // Dans Plus, chaque action est écrite en toutes lettres (liste verticale), pas en icône.
  const allowed = (id, only) => !only || only.includes(id);
  const usable = (p) => p && (!p.folder || p.folder.length);
  const shortLabel = (id) => { const d = SET && SET.ACTIONS.find((a) => a.id === id); return d ? esc(t(d.fr).replace(/\s*\(.*\)$/, '')) : ''; };
  const popItem = (id, only) => {
    if (id === 'ai') return popAI();
    if (id === 'heading') return POP_HEADING;
    if (id === 'more') {
      const kids = (S.more || []).filter((a) => a.on && allowed(a.id, only)).map((a) => popItem(a.id, only)).filter(usable)
        .map((p) => ({ ...p, html: `<span class="mi">${p.html}</span><span>${shortLabel(p.id) || p.tip || ''}</span>` }));
      return { id: 'more', html: I.more, tip: t('Plus d’actions'), vertical: true, folder: kids };
    }
    return POP_ALL.find((p) => p.id === id);
  };
  const popEnabled = (only) => {
    const order = S.actions && S.actions.length ? S.actions : POP_ALL.map((p) => ({ id: p.id, on: true }));
    return order.filter((a) => a.on && (a.id === 'more' || allowed(a.id, only))).map((a) => popItem(a.id, only)).filter(usable);
  };
  // Commenter : lecture seule, seules les actions qui ne modifient pas le texte.
  const popMain = () => (st.diffOn ? popEnabled(['search', 'ai', 'copy']) // affichage des changements : rien qui touche au texte
    : rv.mode === 'edit' ? popEnabled() : popEnabled(['search', 'ai', 'comment', 'copy']));

  // Copie synchrone (dans le geste de l'utilisateur, avant d'ouvrir un onglet qui prendrait le focus).
  const copyText = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('style', 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0');
    shadow.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  };
  function askAI(i) {
    const text = selText().trim();
    if (!text || !SET) return;
    const prompt = SET.promptsOf(S, t)[i];
    if (!prompt) return;
    const req = SET.aiRequest(S, prompt, text.slice(0, 20000));
    if (!req.url) { toast(t('Adresse de l’assistant invalide : corrigez-la dans les réglages de l’extension')); return; }
    if (req.paste) {
      const done = (ok) => toast(ok ? t('Demande copiée : collez-la dans l’assistant ({k})', { k: `${K.mod}V` }) : t('Copie refusée par Chrome : copiez le texte vous-même'), 5000);
      if (copyText(req.text)) done(true);
      else if (navigator.clipboard) navigator.clipboard.writeText(req.text).then(() => done(true), () => done(false)); // 2e essai, lancé avant l'ouverture de l'onglet
      else done(false);
      window.open(req.url, '_blank', 'noopener');
      return;
    }
    window.open(req.url, '_blank', 'noopener');
  }
  const popEmpty = () => (rv.mode === 'edit' && !st.diffOn ? POP_EMPTY : null); // images : mode Éditer seulement

  const popList = () => (pop.path.length ? pop.path[pop.path.length - 1].folder : pop.items);
  const renderPop = () => {
    const list = popList();
    // Chevrons : retour vers le début de la ligne, sous-menu vers la fin (inversés de droite à gauche).
    const CHEV = DIR === 'rtl' ? { back: '›', open: '‹' } : { back: '‹', open: '›' };
    let h = pop.path.length ? `<button data-i="back" class="back" title="${t('Retour (↑)')}"><span class="g">${CHEV.back}</span></button>` : '';
    h += list.map((it, i) => `<button data-i="${i}" class="${pop.kb && i === pop.idx ? 'kb' : ''}" title="${esc(it.tip || '')}">${it.html}${it.folder ? `<span class="chev">${CHEV.open}</span>` : ''}</button>`).join('');
    popEl.innerHTML = h;
    labelIcons(popEl);
    const cur = pop.path[pop.path.length - 1];
    popEl.classList.toggle('col', !!(cur && cur.vertical)); // consignes IA : liste verticale
  };
  const positionPop = () => {
    // Taille visible (zoom des réglages compris) ; top/left d'un élément zoomé sont multipliés par le zoom.
    const z = uiZoom(), b = popEl.getBoundingClientRect();
    const r = pop.rect, h = b.height || 32 * z, w = b.width || 300 * z;
    let top = r.top - h - 10;
    if (top < 8) top = r.bottom + 10;
    popEl.style.top = Math.max(8, Math.min(top, innerHeight - h - 8)) / z + 'px';
    popEl.style.left = Math.max(8, Math.min(r.x - w / 2, innerWidth - w - 8)) / z + 'px';
  };
  const showPop = (items, rect, kb = false, empty = false) => {
    Object.assign(pop, { open: true, kb, items, path: [], idx: 0, rect, empty, media: null });
    renderPop();
    popEl.classList.add('on');
    positionPop();
  };
  function hidePop() {
    if (!pop.open) return;
    pop.open = false;
    popEl.classList.remove('on');
  }

  const showPopForSelection = (x = null, kb = false) => {
    const r = selRange();
    if (!r || st.selected) return;
    if (r.collapsed) {
      const items = popEmpty();
      if (!kb || !items) return;
      const b = r.getClientRects()[0] || elOf(r.startContainer).getBoundingClientRect();
      showPop(items, { top: b.top, bottom: b.bottom, x: b.left }, true, true);
      return;
    }
    if (!selText().trim()) {
      // Image seule sélectionnée : une seule action, Commenter.
      const m = mediaIn(r);
      if (!m) return;
      const mb = m.getBoundingClientRect();
      showPop([POP_COMMENT], { top: mb.top, bottom: mb.bottom, x: x ?? mb.left + mb.width / 2 }, kb);
      pop.media = m;
      return;
    }
    const b = r.getBoundingClientRect();
    const items = popMain();
    if (items.length) showPop(items, { top: b.top, bottom: b.bottom, x: x ?? b.left + b.width / 2 }, kb);
  };

  const activate = (it) => {
    if (!it) return;
    if (it.folder) { pop.path.push(it); pop.idx = 0; renderPop(); positionPop(); return; }
    const kb = pop.kb, media = pop.media;
    hidePop();
    if (it.id === 'comment' && media && media.isConnected) { addComment(media); return; } // image cliquée : sans dépendre de la sélection
    runPop(it.id, kb);
  };

  const runPop = (id, kb) => {
    if (id.startsWith('ai:')) { askAI(+id.slice(3)); return; }
    focusDoc();
    if (id.startsWith('h-')) { formatBlock(id.slice(2)); return; }
    switch (id) {
      case 'media': pickFiles(true).then((f) => { if (f.length) insertImages(f, { asGrid: f.length > 1 }); }); break;
      case 'search': {
        const q = selText().trim().slice(0, 400);
        if (!q) break;
        const url = SET ? SET.searchURL(S, q) : 'https://www.google.com/search?q=' + encodeURIComponent(q);
        if (url) window.open(url, '_blank', 'noopener');
        else toast(t('Adresse de recherche invalide : corrigez-la dans les réglages de l’extension'));
        break;
      }
      case 'cut': document.execCommand('cut'); markDirty(); break;
      case 'copy': document.execCommand('copy'); break;
      case 'paste': doPaste(false); break;
      case 'pastePlain': doPaste(true); break;
      case 'bold': case 'italic': case 'underline': document.execCommand(id); markDirty(); break;
      case 'mark': toggleMark(); break;
      case 'link': makeLink(); break;
      case 'upper': case 'lower': case 'words': case 'sentence': transformText(CASES[id]); break;
      case 'q-fr': wrapQuotes('fr'); break;
      case 'q-en': wrapQuotes('en'); break;
      case 'q-straight': wrapQuotes('straight'); break;
      case 'plain': { const t = selText(); if (t) { document.execCommand('insertText', false, t); markDirty(); } break; }
      case 'despace': transformText((t) => t.replace(/[   \t]+/g, '')); break;
      case 'del': document.execCommand('delete'); markDirty(); break;
      case 'comment': addComment(); break;
      case 'selectBlock': {
        const r = selRange() || st.range;
        const n = r && elOf(r.startContainer);
        const blk = n && n.closest('p,li,h1,h2,h3,h4,h5,h6,td,th,figcaption,blockquote,summary');
        if (blk) {
          const rr = document.createRange();
          rr.selectNodeContents(blk);
          placeCaret(rr);
          setTimeout(() => showPopForSelection(null, kb), 0);
        }
        break;
      }
    }
  };

  popEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.i === 'back') { pop.path.pop(); pop.idx = 0; renderPop(); positionPop(); return; }
    activate(popList()[+btn.dataset.i]);
  });

  // Souris : apparition après une sélection, ou sur appui long (0,5 s) sans bouger.
  let press = null;
  document.addEventListener('mousedown', (e) => {
    if (host.contains(e.target)) return;
    hidePop();
    if (press) clearTimeout(press.timer);
    press = null;
    if (!st.editing || e.button !== 0 || !e.target.closest) return;
    if (e.target.closest('.doc-figure, .doc-grid') && !e.target.closest('figcaption')) return;
    const p = { x: e.clientX, y: e.clientY, long: false };
    p.timer = setTimeout(() => {
      if (press !== p) return;
      const s = getSelection();
      const items = popEmpty();
      if ((s.rangeCount && !s.isCollapsed) || !items) return;
      p.long = true;
      showPop(items, { top: p.y - 6, bottom: p.y + 6, x: p.x }, false, true);
    }, 500);
    press = p;
  }, true);
  document.addEventListener('mousemove', (e) => {
    if (press && !press.long && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5) clearTimeout(press.timer);
  }, true);
  document.addEventListener('mouseup', (e) => {
    if (!press) return;
    const p = press;
    press = null;
    clearTimeout(p.timer);
    if (p.long || !st.editing) return;
    setTimeout(() => showPopForSelection(e.clientX), 10);
  }, true);
  addEventListener('scroll', hidePop, { passive: true, capture: true });
  addEventListener('resize', hidePop);
  document.addEventListener('selectionchange', () => {
    if (pop.open && !pop.kb && !pop.empty && getSelection().isCollapsed) hidePop();
  });

  // Clavier dans la barre. Renvoie true si la touche a été consommée.
  const popKey = (e) => {
    if (!pop.open || MODIFIERS.includes(e.key)) return false;
    if (e.key === 'Escape') { e.preventDefault(); hidePop(); return true; }
    if (!pop.kb) { hidePop(); return false; } // en mode souris, toute frappe ferme la barre
    const list = popList();
    switch (e.key) {
      case 'ArrowRight': case 'ArrowLeft':
        pop.idx = (pop.idx + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
        renderPop();
        break;
      case 'ArrowDown': if (list[pop.idx] && list[pop.idx].folder) activate(list[pop.idx]); break;
      case 'ArrowUp': if (pop.path.length) { pop.path.pop(); pop.idx = 0; renderPop(); positionPop(); } break;
      case 'Enter': activate(list[pop.idx]); break;
      default: hidePop(); return false;
    }
    e.preventDefault();
    return true;
  };

  // ================================================================ clavier
  const formatBlock =(tag) => { focusDoc(); document.execCommand('formatBlock', false, tag); markDirty(); };
  const makeLink = () => {
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) { toast(t('Sélectionnez d’abord le texte du lien')); return; }
    const a = elOf(s.anchorNode)?.closest('a');
    const url = prompt(t('Adresse du lien (vide pour retirer) :'), a ? a.getAttribute('href') : 'https://');
    if (url === null) return;
    document.execCommand(url.trim() ? 'createLink' : 'unlink', false, url.trim());
    markDirty();
  };
  // Pile de la revue si la dernière action est une opération de revue (ou hors mode Éditer), sinon pile native.
  // Changements affichés : on revient au document le temps d'annuler, puis on réaffiche.
  const undoRedo = (redo) => { if (st.diffOn) withDiffOff(() => undoRedo0(redo)); else undoRedo0(redo); };
  const undoRedo0 = (redo) => {
    const stack = redo ? rv.redo : rv.undo;
    const top = stack[stack.length - 1];
    if (top && (rv.mode !== 'edit' || top.at >= rv.nativeAt)) { reviewUndo(redo); return; }
    if (rv.mode !== 'edit') return; // rien à annuler
    // Si Chrome n'a plus rien à annuler (ou refuse), on passe à la pile de l'extension.
    const mo = new MutationObserver(() => {});
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
    focusDoc(); document.execCommand(redo ? 'redo' : 'undo');
    const changed = mo.takeRecords().length > 0;
    mo.disconnect();
    if (!changed && top) { reviewUndo(redo); return; }
    prepareMedia(); markDirty();
  };
  const editOnly = () => { if (rv.mode === 'edit') return true; nudge('comment'); return false; };

  // Changements affichés (lecture seule) : un clic dans le texte revient au document modifiable, au même endroit.
  document.addEventListener('pointerdown', (e) => {
    if (!st.editing || !st.diffOn || e.button !== 0 || e.target === host || e.composedPath().includes(host)) return;
    setDiff(false);
  }, true);

  document.addEventListener('keydown', (e) => {
    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();

    if (mod && key === 's' && (st.editing || st.dirty)) { e.preventDefault(); e.shiftKey ? exportShare() : save(); return; }
    if (!st.editing || e.target === host) return; // frappe dans le panneau Revue
    if (st.diffOn) {
      // Changements affichés : lecture seule. Échap revient au document ; ⌘Z, copier et les flèches restent possibles.
      if (e.key === 'Escape') { e.preventDefault(); setDiff(false); return; }
      if (mod && /^[zyac]$/.test(key)) { if (key === 'z' || key === 'y') { e.preventDefault(); undoRedo(key === 'y' || e.shiftKey); } return; }
      if (e.key.length === 1 || /^(Backspace|Delete|Enter|Tab)$/.test(e.key)) { e.preventDefault(); nudge('diff'); }
      return;
    }

    if (drag.on && e.key === 'Escape') { e.preventDefault(); endDrag(false); return; }
    if (popKey(e)) return;
    if (mod && e.altKey && e.code === 'KeyM') { e.preventDefault(); addComment(); return; }
    if (mod && e.shiftKey && key === 'k') { e.preventDefault(); showPopForSelection(null, true); return; }
    if (mod && (e.key === '/' || e.code === 'Slash')) { e.preventDefault(); if (IS_EXT) openSettings('raccourcis'); else helpEl.classList.toggle('on'); return; }
    if (e.key === 'Escape' && helpEl.classList.contains('on')) { helpEl.classList.remove('on'); return; }
    if (mod && e.shiftKey && key === 'u') { e.preventDefault(); if (editOnly()) pickFiles(true).then((f) => insertImages(f, { asGrid: f.length > 1 })); return; }
    if (mod && !e.shiftKey && key === 'k') { e.preventDefault(); if (editOnly()) makeLink(); return; }
    if (mod && e.altKey && /^Digit[0234]$/.test(e.code)) {
      e.preventDefault();
      if (editOnly()) formatBlock({ Digit0: 'p', Digit2: 'h2', Digit3: 'h3', Digit4: 'h4' }[e.code]);
      return;
    }
    if (mod && key === 'z') {
      // Annulation native, mais on la déclenche nous-mêmes pour qu'elle marche même si une image est sélectionnée.
      e.preventDefault();
      undoRedo(e.shiftKey);
      return;
    }
    if (mod && key === 'y' && !IS_MAC) { e.preventDefault(); undoRedo(true); return; }

    const cap = inCaption(e);
    if (cap && e.key === 'Enter') { e.preventDefault(); return; }

    if (st.selected && !cap) {
      if (e.key === 'Escape') { e.preventDefault(); select(null); return; }
      if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); figAct.remove(st.selected); return; }
      if (mod && key === 'd') { e.preventDefault(); figAct.duplicate(st.selected); return; }
      if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); figAct.move(st.selected, e.key === 'ArrowLeft' ? -1 : 1); return; }
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); nudgeBlock(st.selected, e.key === 'ArrowUp' ? -1 : 1); return; }
      // Toute autre frappe sur une image sélectionnée est ignorée (évite de la remplacer par du texte).
      if (!mod && e.key.length === 1) { e.preventDefault(); return; }
    }

    if (e.key === 'Tab' && !mod) {
      const cell = currentCell();
      if (!cell) return;
      e.preventDefault();
      const { table, r, c } = cellPos(cell);
      const cells = [...table.querySelectorAll('th, td')].filter((x) => x.closest('table') === table);
      const i = cells.indexOf(cell);
      if (e.shiftKey) { if (i > 0) caretIn(cells[i - 1], true); }
      else if (i < cells.length - 1) caretIn(cells[i + 1], true);
      else if (rv.mode === 'edit') tableOps.rowAdd(cell);
      void r; void c;
    }
  }, true);

  document.addEventListener('input', (e) => {
    if (!st.editing || host.contains(e.target)) return;
    markDirty();
    // Une annulation native n'est pas une nouvelle modification : elle ne doit ni dater la pile native ni vider « rétablir ».
    if (rv.mode === 'edit' && !/^history/.test(e.inputType || '')) { rv.nativeAt = Date.now(); rv.redo.length = 0; }
  }, true);
  addEventListener('beforeunload', (e) => { if (st.dirty) { e.preventDefault(); e.returnValue = ''; } });

  // ================================================================ sérialisation
  // HTML propre : sans interface, sans attributs d'édition, <details> remis dans leur état d'origine.
  // forShare : export (images intégrées). keepReview : garder la revue, versions et commentaires (fichier à relire, copie téléchargée).
  const serialize = ({ forShare = false, keepReview = false } = {}) => {
    const clone = document.documentElement.cloneNode(true);
    clone.querySelector('#' + HOST_ID)?.remove();
    clone.querySelector('#' + EDIT_CSS_ID)?.remove();
    clone.removeAttribute('data-lhe-mode');
    const body = clone.querySelector('body');
    if (body) {
      body.removeAttribute('contenteditable');
      if (body.getAttribute('style') === '') body.removeAttribute('style');
    }
    clone.querySelectorAll('details[data-lhe-open]').forEach((d) => {
      d.toggleAttribute('open', d.getAttribute('data-lhe-open') === '1');
      d.removeAttribute('data-lhe-open');
    });
    clone.querySelectorAll('[data-lhe-flash]').forEach((el) => el.removeAttribute('data-lhe-flash'));
    clone.querySelectorAll('[data-lhe-c][data-lhe-draft]').forEach(dropAnchor);
    stripReadableLayer(clone);
    // Changements affichés (rouge / vert) : jamais enregistrés, même si l'affichage est en cours.
    clone.querySelectorAll('.lhe-d').forEach((el) => el.remove());
    clone.querySelectorAll('[data-lhe-d], [data-lhe-d-hide], [data-lhe-dk]').forEach((el) => { el.removeAttribute('data-lhe-d'); el.removeAttribute('data-lhe-d-hide'); el.removeAttribute('data-lhe-dk'); });
    clone.querySelector('#' + DIFF_CSS_ID)?.remove();
    if (forShare && !keepReview) {
      // Export sans la revue : commentaires et versions retirés ; anciennes suggestions ignorées (texte d'origine gardé).
      clone.querySelectorAll('ins.lhe-ins').forEach((el) => el.remove());
      clone.querySelectorAll('del.lhe-del, span.lhe-c').forEach(unwrap);
      clone.querySelectorAll('[data-lhe-c]').forEach(dropAnchor); // images, figures, tableaux commentés
      clone.querySelector('#' + REVIEW_ID)?.remove();
      clone.querySelector('#' + REVIEW_CSS_ID)?.remove();
      clone.querySelectorAll('[data-lhe-b]').forEach((el) => el.removeAttribute('data-lhe-b')); // repères de version
      clone.querySelectorAll('[data-lhe-src]').forEach((el) => el.removeAttribute('data-lhe-src')); // chemins d'origine des images
    }
    clone.normalize();
    clone.querySelectorAll('[data-lhe-new]').forEach((el) => el.removeAttribute('data-lhe-new'));
    clone.querySelectorAll('.doc-figure, .doc-grid, figcaption').forEach((el) => el.removeAttribute('contenteditable'));
    clone.querySelectorAll('figcaption').forEach((cap) => { if (!cap.textContent.trim()) cap.remove(); });
    clone.querySelectorAll('p[data-lhe-spacer]').forEach((p) => {
      if (!p.textContent.trim() && !p.querySelector('img')) p.remove(); else p.removeAttribute('data-lhe-spacer');
    });
    const images = [];
    clone.querySelectorAll('img[data-lhe-pending]').forEach((img) => {
      const p = st.pending.get(img.getAttribute('src'));
      img.removeAttribute('data-lhe-pending');
      if (!p) return;
      images.push({ img, ...p });
      if (!forShare) img.setAttribute('src', p.path);
    });
    return { clone, images };
  };
  const toHTML = (clone) => '<!DOCTYPE html>\n' + clone.outerHTML + '\n';

  // ================================================================ accès disque (File System Access)
  const idb = (mode, fn) => new Promise((resolve) => {
    try {
      const req = indexedDB.open('local-html-editor', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('dirs');
      req.onerror = () => resolve(null);
      req.onsuccess = () => {
        try {
          const tx = req.result.transaction('dirs', mode);
          const r = fn(tx.objectStore('dirs'));
          tx.oncomplete = () => resolve(r && 'result' in r ? r.result : null);
          tx.onerror = () => resolve(null);
        } catch { resolve(null); }
      };
    } catch { resolve(null); }
  });

  const hasPerm = async (h, request) => {
    const opts = { mode: 'readwrite' };
    try {
      if ((await h.queryPermission(opts)) === 'granted') return true;
      if (request && (await h.requestPermission(opts)) === 'granted') return true;
    } catch { /* handle périmé */ }
    return false;
  };

  // Le dossier choisi doit être celui du document : sinon les images de img/ seraient introuvables
  // depuis la page. Vérification réelle : on y écrit un pixel, et on le charge par une URL relative à la page.
  const PIXEL = Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'), (c) => c.charCodeAt(0));
  const resolvesHere = (path) => new Promise((res) => {
    const im = new Image();
    const timer = setTimeout(() => res(false), 4000);
    im.onload = () => { clearTimeout(timer); res(true); };
    im.onerror = () => { clearTimeout(timer); res(false); };
    im.src = new URL(path, location.href).href + '?lhe=' + Date.now();
  });
  // Trois issues : 'ok' (c'est le dossier du document), 'missing' (le document n'y est pas), 'nowrite' (Chrome ne peut pas y écrire).
  // Le document doit s'y trouver sous son nom. L'image test (écrite puis chargée par la page) confirme ;
  // si elle ne s'affiche pas alors que le dossier porte le bon nom et contient le document, on l'accepte quand même :
  // ce test échoue sur certains postes (dossier synchronisé, fichier pas encore disponible) et faisait boucler le sélecteur.
  const checkDir = async (h) => {
    try { await h.getFileHandle(docName); } catch { return 'missing'; }
    const name = `.lhe-check-${Date.now()}.gif`;
    try {
      await writeFile(h, name, new Blob([PIXEL], { type: 'image/gif' }));
    } catch (err) { console.warn('[Gomme] Écriture impossible dans le dossier', err); return 'nowrite'; }
    try {
      if (await resolvesHere(name)) return 'ok';
      console.warn('[Gomme] Image test non affichée ; dossier accepté sur son nom et la présence du document');
      return h.name === docFolderName ? 'ok' : 'missing';
    } finally { h.removeEntry(name).catch(() => {}); }
  };
  const isDocDir = async (h) => (await checkDir(h)) === 'ok';

  // Dialogue de Gomme (remplace confirm) : titre court, deux phrases, boutons qui disent ce qu'ils font.
  // Renvoie true (bouton principal) ou false (Échap, clic à côté, bouton secondaire).
  function ask({ title, body, ok, cancel, danger = false }) {
    const dlg = $('dlg');
    return new Promise((resolve) => {
      let settled = false;
      dlg.innerHTML = `<div class="panel" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-b">
        <h2 id="dlg-t">${esc(title)}</h2><p id="dlg-b">${esc(body)}</p>
        <div class="dlg-a"><button data-r="0">${esc(cancel)}</button><button class="${danger ? 'danger-solid' : 'primary'}" data-r="1">${esc(ok)}</button></div></div>`;
      dlg.classList.add('on');
      const done = (v) => {
        if (settled) return;
        settled = true;
        dlg.classList.remove('on');
        dlg.innerHTML = '';
        document.removeEventListener('keydown', onKey, true);
        resolve(v);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); } // fermer ≠ « non » : null
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(true); }
      };
      dlg.onclick = (e) => { const b = e.target.closest('button[data-r]'); if (b) done(b.dataset.r === '1'); else if (e.target === dlg) done(null); };
      document.addEventListener('keydown', onKey, true);
      dlg.querySelector('button[data-r="1"]').focus();
    });
  }

  const getDir = async () => {
    if (st.dir && (await hasPerm(st.dir, true))) return st.dir; // déjà vérifié pendant cette session
    if (LOCKED) throw new DOMException('Dossier bloqué par Chrome', 'NotNow');
    if (FILE_ONLY) return getFileLink();
    { const fh = await idb('readonly', (s) => s.get(fileKey)); if (fh && fh.kind === 'file' && (await hasPerm(fh, true))) { st.dir = fileDir(fh); return st.dir; } }
    const saved = await idb('readonly', (s) => s.get(docDirKey));
    if (saved && (await hasPerm(saved, true))) {
      if (await isDocDir(saved)) { st.dir = saved; return saved; }
      idb('readwrite', (s) => s.delete(docDirKey)); // mémorisé à tort : on l'oublie
    }
    if (!('showDirectoryPicker' in window)) throw Object.assign(new Error('API indisponible'), { name: 'NoFSA' });
    // Un dossier parent déjà relié (et encore autorisé) : on descend jusqu'au document, sans rien demander.
    const known = await knownDirs();
    const anc = known.find((d) => d.anc);
    if (anc && (await hasPerm(anc.h, false))) { const dir = await linkFrom(anc); if (dir) return dir; }
    // Première fois : une question, le bénéfice, et une porte de sortie (une copie téléchargée).
    // Le clic sur le bouton autorise l'ouverture du sélecteur de Chrome.
    const yes = await ask({
      title: t('Enregistrer directement dans « {name} » ?', { name: docName }),
      body: t('Vos modifications seront enregistrées automatiquement.') + '\n' + t('Chrome vous demandera une seule fois de choisir son dossier : « {folder} » ({path})', { folder: docFolderName, path: folderLabel() }) + downloadsNote(),
      ok: t('Enregistrer dans le fichier'), cancel: t('Pas maintenant (télécharger une copie)'),
    });
    if (yes === null) throw new DOMException('Annulé', 'AbortError');
    if (!yes) throw new DOMException('Plus tard', 'NotNow');
    // Parent connu mais plus autorisé : Chrome redemande l'accès (une petite fenêtre, pas de navigation).
    if (anc && (await hasPerm(anc.h, true))) { const dir = await linkFrom(anc); if (dir) return dir; }
    // Chrome n'accepte pas un chemin comme point de départ : seulement un dossier déjà autorisé ou un dossier système.
    // On part donc du dossier connu le plus proche, sinon du Bureau / Documents / Téléchargements du Mac s'il s'agit d'eux.
    const close = known.find((d) => !d.anc);
    const home = FOLDER_SEGS[0] === 'Users' && { Desktop: 'desktop', Documents: 'documents', Downloads: 'downloads' }[FOLDER_SEGS[2]];
    let near = close ? close.h : home || null; // après un mauvais choix, le sélecteur rouvre à cet endroit
    let tries = 0;
    for (;;) {
      // Identifiant commun à tous les documents : sans point de départ, Chrome rouvre le dernier dossier choisi dans Gomme.
      const opts = { id: 'gomme-doc', mode: 'readwrite' };
      if (near) opts.startIn = near;
      let h;
      try { h = await window.showDirectoryPicker(opts); } catch (err) {
        if (err.name !== 'AbortError') throw err;
        // Aucun dossier : annulé, ou refusé par Chrome (« fichiers système »). Le fichier seul reste possible.
        const alt = await ask({
          title: t('Aucun dossier choisi'),
          body: t('Si Chrome a refusé ce dossier (« fichiers système »), Gomme peut relier le fichier lui-même : « {name} ». Les nouvelles images seront alors intégrées au HTML.', { name: docName }),
          ok: t('Choisir le fichier'), cancel: t('Annuler'),
        });
        if (alt !== true) throw new DOMException('Annulé', 'AbortError');
        return getFileLink({ asked: true });
      }
      const verdict = await checkDir(h);
      const dir = verdict === 'ok' ? h : verdict === 'missing' ? await descendToDoc(h) : null;
      if (dir) {
        st.dir = dir;
        idb('readwrite', (s) => s.put(dir, docDirKey));
        return dir;
      }
      near = h;
      tries++;
      if (verdict === 'nowrite') {
        // Bon dossier, mais Chrome n'a pas le droit d'y écrire : choisir à nouveau n'y changerait rien.
        const dl0 = await ask({
          title: t('Chrome ne peut pas écrire dans « {name} »', { name: h.name }),
          body: t('Rien n’a été enregistré. Sur Mac, autorisez Chrome dans Réglages Système › Confidentialité et sécurité › Fichiers et dossiers, puis réessayez.'),
          ok: t('Télécharger une copie'), cancel: t('Fermer'),
        });
        if (dl0 !== true) throw new DOMException('Annulé', 'AbortError');
        throw new DOMException('Plus tard', 'NotNow');
      }
      if (tries >= 2) {
        // Deuxième mauvais choix : on arrête de proposer le sélecteur en boucle.
        const dl = await ask({
          title: t('Le dossier n’a pas été trouvé'),
          body: t('Gomme cherche le dossier qui contient « {doc} » :\n{path}', { doc: docName, path: folderLabel() }) + downloadsNote() + '\n' + t('Vous pourrez réessayer avec {k}.', { k: `${K.mod}S` }),
          ok: t('Télécharger une copie'), cancel: t('Fermer'),
        });
        if (dl !== true) throw new DOMException('Annulé', 'AbortError');
        throw new DOMException('Plus tard', 'NotNow');
      }
      const again = await ask({
        title: t('Ce n’est pas le dossier du document'),
        body: t('« {name} » ne contient pas ce document. Choisissez ce dossier :\n{path}', { name: h.name, path: folderLabel() }) + downloadsNote(),
        ok: t('Choisir un autre dossier'), cancel: t('Télécharger une copie'),
      });
      if (again === null) throw new DOMException('Annulé', 'AbortError');
      if (!again) throw new DOMException('Plus tard', 'NotNow');
    }
  };
  // Chemin du dossier du document, lisible : « OneDrive › Desktop › Downloads » plutôt que /Users/…/Library/CloudStorage/…
  function folderLabel() {
    const i = FOLDER_SEGS.indexOf('CloudStorage');
    const segs = i >= 0 ? FOLDER_SEGS.slice(i + 1) : FOLDER_SEGS[0] === 'Users' ? ['~', ...FOLDER_SEGS.slice(2)] : FOLDER_SEGS;
    return segs.join(' › ');
  }
  const fileKey = 'file-only:' + docDirKey + docName;
  // Un « dossier » qui ne contient que le document : le reste du code (écriture, verrous) s'en sert sans changement ;
  // les autres fichiers (images, verrous, test) sont simplement refusés.
  const fileDir = (fh) => ({
    kind: 'directory', name: docFolderName, fileOnly: true, fh,
    getFileHandle: async (n) => { if (n === docName) return fh; throw new DOMException('Fichier seul', 'NotAllowedError'); },
    getDirectoryHandle: async () => { throw new DOMException('Fichier seul', 'NotAllowedError'); },
    removeEntry: async () => {},
    entries: async function* () {},
    isSameEntry: async () => false,
    queryPermission: (o) => fh.queryPermission(o),
    requestPermission: (o) => fh.requestPermission(o),
  });
  // Le fichier choisi est-il bien ce document ? Même nom, et même titre que la page à l'ouverture.
  async function isThisDoc(fh) {
    if (fh.name !== docName) return false;
    try {
      const text = await (await fh.getFile()).text();
      // Identifiant de document (bloc de revue) : plus sûr que le titre, quand les deux fichiers en ont un.
      const idm = rv.docId && text.match(/"docId":"([^"]+)"/);
      if (idm) return idm[1] === rv.docId;
      const m = text.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const tmp = document.createElement('textarea');
      tmp.innerHTML = m ? m[1] : '';
      return tmp.value.trim() === LOADED_TITLE.trim();
    } catch { return false; }
  }
  async function getFileLink({ asked = false } = {}) {
    const saved = await idb('readonly', (s) => s.get(fileKey));
    if (saved && saved.kind === 'file' && (await hasPerm(saved, true))) { st.dir = fileDir(saved); return st.dir; }
    if (!('showOpenFilePicker' in window)) throw Object.assign(new Error('API indisponible'), { name: 'NoFSA' });
    const yes = asked || await ask({
      title: t('Enregistrer directement dans « {name} » ?', { name: docName }),
      body: t('Vos modifications seront enregistrées automatiquement.') + '\n'
        + t('Chrome ne donne pas accès au dossier « {folder} » en entier : il vous demandera une seule fois de choisir le fichier lui-même, « {name} ».', { folder: docFolderName, name: docName }),
      ok: t('Choisir le fichier'), cancel: t('Pas maintenant (télécharger une copie)'),
    });
    if (yes === null) throw new DOMException('Annulé', 'AbortError');
    if (!yes) throw new DOMException('Plus tard', 'NotNow');
    for (let tries = 1; ; tries++) {
      const opts = { id: 'gomme-file', multiple: false, types: [{ description: 'HTML', accept: { 'text/html': ['.html', '.htm'] } }] };
      if (HOME_SUB) opts.startIn = HOME_SUB;
      let fh;
      try { [fh] = await window.showOpenFilePicker(opts); } catch (err) {
        if (err.name !== 'AbortError') throw err;
        const dl = await ask({
          title: t('Aucun fichier choisi'),
          body: t('Si Chrome refuse aussi le fichier, il est rangé dans un dossier système (pièce jointe ouverte depuis Teams ou Outlook, par exemple). Enregistrez-le d’abord dans un dossier à vous, par exemple Documents › Gomme, puis rouvrez-le.'),
          ok: t('Télécharger une copie'), cancel: t('Fermer'),
        });
        if (dl !== true) throw new DOMException('Annulé', 'AbortError');
        throw new DOMException('Plus tard', 'NotNow');
      }
      if (await isThisDoc(fh)) {
        if (!(await hasPerm(fh, true))) throw new DOMException('Écriture refusée', 'NotAllowedError');
        idb('readwrite', (s) => s.put(fh, fileKey));
        st.dir = fileDir(fh);
        return st.dir;
      }
      const again = await ask({
        title: t('Ce n’est pas ce document'),
        body: t('Choisissez « {name} », dans {path}.', { name: docName, path: folderLabel() }),
        ok: tries < 2 ? t('Choisir un autre fichier') : t('Réessayer'), cancel: t('Télécharger une copie'),
      });
      if (again === null) throw new DOMException('Annulé', 'AbortError');
      if (!again) throw new DOMException('Plus tard', 'NotNow');
    }
  }
  // Un dossier nommé « Downloads » qui n'est pas celui du Mac : on prévient, le nom prête à confusion.
  function downloadsNote() {
    if (!/^(downloads|téléchargements)$/i.test(docFolderName)) return '';
    const isMacDownloads = FOLDER_SEGS.length === 3 && FOLDER_SEGS[0] === 'Users';
    return isMacDownloads ? '' : '\n' + t('Attention : ce n’est pas le dossier Téléchargements du Mac, mais celui qui est dans « {parent} ».', { parent: FOLDER_SEGS[FOLDER_SEGS.length - 2] || '' });
  }
  // Dossier choisi trop haut (un dossier parent) : on descend le long du chemin connu jusqu'au dossier du document.
  // Le parent choisi est mémorisé sous son propre chemin : les autres documents qu'il contient seront reliés sans sélecteur.
  const dirKey = (segs) => 'file:///' + segs.join('/') + '/';
  async function descendToDoc(h) {
    for (let i = FOLDER_SEGS.length - 2; i >= 0; i--) {
      if (FOLDER_SEGS[i] !== h.name) continue;
      try {
        let d = h;
        for (const seg of FOLDER_SEGS.slice(i + 1)) d = await d.getDirectoryHandle(seg);
        if (await isDocDir(d)) { idb('readwrite', (s) => s.put(h, dirKey(FOLDER_SEGS.slice(0, i + 1)))); return d; }
      } catch { /* chemin absent à partir de ce dossier */ }
    }
    return null;
  }
  // Dossiers déjà reliés (tous documents confondus), classés : parents du document d'abord (le plus proche en tête),
  // puis les voisins, du plus proche au plus lointain (moins de niveaux à remonter dans le sélecteur).
  async function knownDirs() {
    if (!IS_FILE) return [];
    const keys = (await idb('readonly', (s) => s.getAllKeys())) || [];
    const out = [];
    for (const k of keys) {
      if (typeof k !== 'string' || !k.startsWith('file:///') || k === docDirKey) continue;
      const segs = k.slice(8).split('/').filter(Boolean);
      let common = 0;
      while (common < segs.length && segs[common] === FOLDER_SEGS[common]) common++;
      if (common < 3) continue; // seulement « /Users/nom » en commun : trop loin pour aider
      const h = await idb('readonly', (s) => s.get(k));
      if (!h || h.kind !== 'directory' || h.name !== segs[segs.length - 1]) continue;
      out.push({ h, segs, anc: common === segs.length, up: segs.length - common, common });
    }
    return out.sort((a, b) => (b.anc - a.anc) || (a.anc ? b.common - a.common : (a.up - b.up) || (b.common - a.common)));
  }
  async function linkFrom(anc) {
    try {
      let d = anc.h;
      for (const seg of FOLDER_SEGS.slice(anc.segs.length)) d = await d.getDirectoryHandle(seg);
      if (!(await isDocDir(d))) return null;
      st.dir = d;
      idb('readwrite', (s) => s.put(d, docDirKey));
      return d;
    } catch { return null; }
  }

  const writeFile = async (dir, name, data) => {
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(data);
    await w.close();
    return fh;
  };
  const writePath = async (dir, path, data) => {
    const parts = path.split('/');
    let d = dir;
    for (const seg of parts.slice(0, -1)) d = await d.getDirectoryHandle(seg, { create: true });
    return writeFile(d, parts[parts.length - 1], data);
  };
  const readPath = async (dir, rel) => {
    if (!dir) throw new Error('pas de dossier');
    const parts = rel.split(/[?#]/)[0].split('/').filter((s) => s && s !== '.').map(decodeURIComponent);
    if (parts.includes('..')) throw new Error('chemin hors du dossier : ' + rel);
    let d = dir;
    for (const seg of parts.slice(0, -1)) d = await d.getDirectoryHandle(seg);
    return (await d.getFileHandle(parts[parts.length - 1])).getFile();
  };
  const download = (name, data, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  // ================================================================ enregistrer
  let busy = false;
  // Enregistrement automatique : quelques secondes après la dernière modification, et en quittant l'onglet.
  // Jamais de fenêtre à l'improviste : sans autorisation sur le dossier, le statut propose de l'activer (un clic).
  let autoTimer = 0;
  function scheduleAutosave(delay = 2500) {
    if (!IS_FILE || LOCKED || st.retired) return; // dossier bloqué : aucune écriture possible, rien à programmer
    clearTimeout(autoTimer);
    autoTimer = setTimeout(autosave, delay);
  }
  async function autosave() {
    if (LOCKED || !st.dirty || st.autoPaused || st.retired) return;
    if (busy) { scheduleAutosave(1500); return; }
    let dir = null;
    // Autorisation illisible ou trop lente : on propose de l'activer plutôt que de rester bloqué.
    try { dir = await Promise.race([quietDir(), new Promise((r) => setTimeout(() => r(null), 1500))]); } catch { dir = null; }
    if (!dir) { if (!st.needsAuth) { st.needsAuth = true; refreshBar(); } return; }
    if (st.needsAuth) { st.needsAuth = false; refreshBar(); }
    save({ auto: true });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && st.dirty) autosave(); });

  // Détail : la gomme du logo frotte et lâche des miettes (canvas : direction du geste, gravité, frottement au sol).
  const CRUMB_PAL = ['#e58973', '#d96b52', '#f0a694', '#c95e46', '#7b7f87'];
  let crumbs = [], crumbCv = null, crumbRAF = 0, crumbLast = 0, crumbBox = null;
  function spawnCrumbs(x, y, dir, n) {
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) {
      const dust = Math.random() < 0.22, ang = dir + rnd(-1.2, 1.2), sp = rnd(18, 93);
      crumbs.push({
        x: x + rnd(-2, 2), y: y + rnd(-1, 1),
        vx: Math.cos(ang) * sp, vy: rnd(-50, -15),
        rx: dust ? rnd(0.9, 2) : rnd(1.6, 4.7), ry: dust ? rnd(0.9, 2) : rnd(1.1, 3),
        rot: rnd(0, Math.PI), vrot: rnd(-4.5, 4.5),
        c: CRUMB_PAL[(Math.random() * CRUMB_PAL.length) | 0], alpha: dust ? 0.55 : 0.95,
        life: 1, settled: false,
      });
    }
    if (!crumbRAF) { crumbLast = performance.now(); crumbRAF = requestAnimationFrame(drawCrumbs); }
  }
  function drawCrumbs(now) {
    const dt = Math.min(0.05, (now - crumbLast) / 1000); crumbLast = now;
    const ctx = crumbCv.getContext('2d'), W = crumbCv.width / devicePixelRatio, H = crumbCv.height / devicePixelRatio, floor = crumbBox.floor;
    ctx.clearRect(0, 0, W, H);
    for (const p of crumbs) {
      if (!p.settled) {
        p.vy += 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
        p.vx *= Math.pow(0.08, dt); p.vy *= Math.pow(0.18, dt); p.vrot *= Math.pow(0.06, dt);
        if (p.y > floor) { p.y = floor; p.vy *= -0.25; p.vx *= 0.6; }
        if (p.y >= floor - 0.5 && Math.hypot(p.vx, p.vy) < 4) p.settled = true;
      }
      p.life -= dt / (p.settled ? 0.35 : 1.1);
      if (p.life <= 0) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha * p.life;
      ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(0.6, 1, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    crumbs = crumbs.filter((p) => p.life > 0);
    if (crumbs.length) crumbRAF = requestAnimationFrame(drawCrumbs);
    else { crumbRAF = 0; crumbCv.remove(); crumbCv = null; }
  }
  let hoverRub = 0;
  shadow.addEventListener('mouseover', (e) => {
    if (!e.target.closest || !e.target.closest('#bar .brand') || Date.now() - hoverRub < 1000) return;
    hoverRub = Date.now(); rubLogo();
  });
  function rubLogo() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const b = shadow.querySelector('#bar .brand');
    if (!b || !bar.classList.contains('on')) return;
    b.classList.remove('rub'); void b.offsetWidth; b.classList.add('rub');
    setTimeout(() => b.classList.remove('rub'), 650);
    // Une petite zone de dessin accrochée au logo (elle suit la barre), qui disparaît avec la dernière miette.
    const W = 120, H = 60;
    if (!crumbCv) {
      crumbCv = document.createElement('canvas');
      crumbCv.className = 'crumbs';
      crumbCv.width = W * devicePixelRatio; crumbCv.height = H * devicePixelRatio;
      crumbCv.style.cssText = `left:${b.offsetWidth / 2 - W / 2}px;top:${b.offsetHeight - H + 6}px;width:${W}px;height:${H}px`;
      crumbCv.getContext('2d').scale(devicePixelRatio, devicePixelRatio);
      b.appendChild(crumbCv);
      crumbBox = { floor: H - 3 }; // sol : juste sous le logo, dans la marge de la barre
    }
    // Deux passes, comme les deux allers-retours de la gomme : vers la gauche, puis vers la droite.
    // Les miettes partent des bords de la gomme (le logo fait 24 px), pour rester visibles.
    const x = W / 2, y = H - 9;
    setTimeout(() => spawnCrumbs(x - 10, y, Math.PI, 7), 110);
    setTimeout(() => spawnCrumbs(x + 10, y, 0, 7), 330);
  }

  // « Pas maintenant » : une copie autonome (images intégrées) dans Téléchargements ; le fichier d'origine ne change pas,
  // le statut reste ambre et propose toujours d'activer l'enregistrement automatique.
  async function downloadCopy() {
    const html = await buildShareHTML(st.dir, { keepReview: true });
    download(docName, String(html), 'text/html;charset=utf-8');
    st.needsAuth = true;
    if (LOCKED) { st.dirty = false; st.savedAt = new Date(); } // seule sauvegarde possible ici : le statut le dit
    refreshBar();
  }
  async function save({ auto = false } = {}) {
    if (busy) { if (auto) scheduleAutosave(1500); return; }
    if (!auto) st.autoPaused = false; // ⌘S ou clic sur le statut : reprend aussi l'enregistrement automatique
    clearTimeout(autoTimer);
    busy = true;
    try {
      if (!IS_FILE) {
        if (auto) return;
        const name = webName();
        const html = await buildShareHTML(null, { web: true });
        download(name, String(html), 'text/html;charset=utf-8');
        st.dirty = false;
        st.savedAt = new Date();
        refreshBar();
        return;
      }
      const rev0 = st.rev || 0;
      const { clone, images } = serialize();
      if (!auto && st.declined && !(await quietDir())) { await downloadCopy(); return; }
      const dir = auto ? await quietDir() : await getDir();
      if (!dir) { st.needsAuth = true; refreshBar(); return; }
      st.needsAuth = false;
      st.saving = true;
      refreshBar();
      const fh = await dir.getFileHandle(docName, { create: true });
      const onDisk = await fh.getFile();
      const ref = st.lastWrite ?? LOADED_AT;
      if (onDisk.size && onDisk.lastModified > ref + 1500) {
        const ok = await ask({
          title: t('« {name} » a été modifié ailleurs', { name: docName }),
          body: t('Quelqu’un a modifié ce fichier depuis que vous l’avez ouvert. Si vous enregistrez, cette autre version sera perdue.'),
          ok: t('Remplacer par ma version'), cancel: t('Garder l’autre version'), danger: true,
        });
        if (!ok) { if (auto) st.autoPaused = true; toast(t('Rien n’a été enregistré. Rechargez la page pour voir la version du disque.'), 6000); return; }
      }
      const others = await otherLocks(dir);
      rv.others = others;
      if (others.length && !rv.lockAck) {
        const ok = await ask({
          title: t('Quelqu’un d’autre édite ce document'),
          body: t('{names} l’a ouvert en édition (depuis {time}).\nSi vous enregistrez tous les deux, le dernier enregistrement remplace l’autre.', { names: others.map((o) => o.author).join(', '), time: hhmm(others[0].since) }),
          ok: t('Enregistrer quand même'), cancel: t('Ne pas enregistrer'),
        });
        if (!ok) { if (auto) st.autoPaused = true; toast(t('Rien n’a été enregistré.')); refreshBar(); return; }
        rv.lockAck = true;
      }
      if (dir.fileOnly) { for (const im of images) { im.img.setAttribute('data-lhe-src', im.path); im.img.setAttribute('src', await blobToDataURL(im.blob)); } }
      else for (const im of images) await writePath(dir, im.path, im.blob);
      await writeFile(dir, docName, toHTML(clone));
      st.lastWrite = (await (await dir.getFileHandle(docName)).getFile()).lastModified;
      // Les images écrites pointent désormais vers leur fichier, mais seulement si la page les retrouve
      // (sinon on garde l'aperçu en mémoire : une image ne doit jamais disparaître à l'écran).
      let unreachable = 0;
      if (dir.fileOnly) {
        // Images intégrées : la page affiche la même donnée que le fichier, plus rien n'est en attente.
        for (const im of images) {
          const live = [...document.querySelectorAll('img[data-lhe-pending]')].find((x) => st.pending.get(x.getAttribute('src'))?.path === im.path);
          if (live) { live.setAttribute('data-lhe-src', im.path); live.setAttribute('src', im.img.getAttribute('src')); live.removeAttribute('data-lhe-pending'); }
        }
      }
      for (const img of dir.fileOnly ? [] : document.querySelectorAll('img[data-lhe-pending]')) {
        const p = st.pending.get(img.getAttribute('src'));
        if (!p || !images.some((im) => im.path === p.path)) continue;
        if (await resolvesHere(p.path)) { img.setAttribute('src', p.path); img.removeAttribute('data-lhe-pending'); }
        else unreachable++;
      }
      st.dirty = (st.rev || 0) !== rev0; // modifié pendant l'écriture : reste à enregistrer
      st.savedAt = new Date();
      st.saving = false;
      holdLock(dir);
      refreshBar();
      rubLogo();
      if (!auto) sfx.success();
      // Enregistré : le témoin vert et la gomme suffisent. Seul un problème d'images se signale.
      if (unreachable) toast(tn(unreachable, '1 image introuvable : vérifiez le dossier img/', '{n} images introuvables : vérifiez le dossier img/'), 6000);
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (err.name === 'NotNow') { st.declined = true; await downloadCopy(); return; }
      console.error('[Gomme]', err);
      if (auto) { // jamais de téléchargement à l'improviste : on suspend et on prévient
        st.autoPaused = true;
        toast(t('Enregistrement automatique suspendu : {err}. {k} pour réessayer.', { err: err.message || err.name, k: `${K.mod}S` }), 8000);
        return;
      }
      // Dossier refusé par Chrome (dossier système) ou API indisponible : version autonome téléchargée.
      try {
        const html = await buildShareHTML(st.dir, { keepReview: true });
        download(docName, String(html), 'text/html;charset=utf-8');
        toast(t('Écriture impossible dans le dossier ({err}) : version autonome téléchargée.', { err: err.message || err.name }), 9000);
      } catch {
        toast(t('Échec de l’enregistrement : {err}', { err: err.message || err.name }), 8000);
      }
    } finally {
      busy = false;
      if (st.saving) { st.saving = false; refreshBar(); }
      if (st.dirty && !st.autoPaused && IS_FILE) scheduleAutosave(); // modifié pendant l'écriture
    }
  }

  // ================================================================ export pour partage
  const blobToDataURL = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
  const isRelative = (u) => !!u && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u);

  async function buildShareHTML(dir, { web = false, keepReview = web, readable = false, changes = [] } = {}) {
    const { clone, images } = serialize({ forShare: true, keepReview });
    if (readable) addReadableLayer(clone, changes);
    const missing = [];
    if (web) {
      // Copie d'une page web : les scripts du site réécriraient la page à l'ouverture, on les retire ;
      // une balise <base> fait pointer les chemins relatifs (styles, images) vers le site d'origine.
      clone.querySelectorAll(`script:not(#${REVIEW_ID}), link[rel="preload"], link[rel="modulepreload"]`).forEach((el) => el.remove());
      const head = clone.querySelector('head');
      if (head && !head.querySelector('base[href]')) {
        const base = document.createElement('base');
        base.href = location.href;
        head.prepend(base);
      }
    }
    // Revue gardée : chaque image intégrée garde son chemin d'origine (empreinte stable, voir imgSig).
    const keepSrc = (img, path) => { if (keepReview && path && !img.hasAttribute('data-lhe-src')) img.setAttribute('data-lhe-src', path); };
    for (const im of images) { keepSrc(im.img, im.path); im.img.setAttribute('src', await blobToDataURL(im.blob)); }
    for (const img of clone.querySelectorAll('img[src]')) {
      const src = img.getAttribute('src');
      if (src.startsWith('blob:')) {
        const p = st.pending.get(src);
        if (p) { keepSrc(img, p.path); img.setAttribute('src', await blobToDataURL(p.blob)); continue; }
      }
      if (web || !isRelative(src)) continue;
      try { const data = await blobToDataURL(await readPath(dir, src)); keepSrc(img, src); img.setAttribute('src', data); } catch { missing.push(src); }
    }
    if (!web) for (const link of clone.querySelectorAll('link[rel~="stylesheet"][href]')) {
      const href = link.getAttribute('href');
      if (!isRelative(href)) continue;
      try {
        const style = document.createElement('style');
        style.textContent = await (await readPath(dir, href)).text();
        link.replaceWith(style);
      } catch { missing.push(href); }
    }
    if (missing.length) console.warn('[Gomme] Non intégrés :', missing);
    return Object.assign(new String(toHTML(clone)), { missing });
  }

  // Suggestions non traitées : l'export garde le texte d'origine. On le dit avant chaque export.
  async function confirmPending(nS) {
    if (!nS) return true;
    return ask({
      title: tn(nS, 'Exporter avec 1 suggestion en attente ?', 'Exporter avec {n} suggestions en attente ?'),
      body: tn(nS, 'Le fichier exporté garde le texte d’origine : cette suggestion n’y sera pas, les commentaires non plus.',
        'Le fichier exporté garde le texte d’origine : ces suggestions n’y seront pas, les commentaires non plus.'),
      ok: t('Exporter quand même'), cancel: tn(nS, 'Revenir à la suggestion', 'Revenir aux suggestions'),
    });
  }

  // Fichier à relire : versions et commentaires gardés (Gomme peut les traiter), plus une couche
  // lisible sans l'extension : un bandeau en tête, un numéro après chaque passage commenté, la liste à la fin.
  // Tout porte la classe lhe-x : Gomme la retire à l'ouverture et ne l'enregistre jamais.
  const STORE_URL = 'https://chromewebstore.google.com/detail/dimkomcopbncfjlaheipedcbpejgfmek';
  // Icône de Gomme (48 px, WebP : 2,4 Ko au lieu de 7) intégrée une fois au CSS : barre et pied de page la partagent, le fichier reste autonome.
  const X_ICON = 'data:image/webp;base64,UklGRuIGAABXRUJQVlA4WAoAAAAQAAAALwAALwAAQUxQSAICAAABoLNtmyHb1v9WfbXtyLYzZbb3jhTatm3btveOfGyf0Lat+qrezZnuiogJQLZGLCCCZC2AsqUBaxIRYMStj9470xGQFIyg1W0+dl8FuPwEGPcbVUPQwHfbw9p8jEPV86TysZ7/TAMkDwv0/oQa+cRAXq4OZzJzKLme9Cw0Kj/tBWOzsRatX2QMLFIZVzlIFgJM+J2exYfIpxpDTDFGUPMiqcxU+cMIQAoTYNAX1MiMldxfEa4Qh7LbSGX2MfDdDrD2cdag7ZsMgbl6/jsDkEcEmPY3PfNW8loNCCCofYMMzD8qP+sGEfT+ghqZpGcYBgxRKlNV/tWm+vdUpqs8MYGBCYf42uaoSfGlTUzs5kqGlJQn5qa2eWJagUtHpjZxaFqR/TpGJhzDD1Urfx5COv9zGTCePiYSPS87K9hOjUmEyIPOGFgsIUMCSs6FMYCxGP4HNTfP73pBDB51aPcefT5R+XJjODzRoeotaswhRB4pC4cCBW43GTJT/jcVsCjYGoz/j5qR51fdIAZFGkHHz+mziMpXGsAhQ4d6z9PHomLk0bIQZCooc5QxFKGMswGLjC0wm9SCPH8YADHI3AgG/kh9UvR8qyUccnVo8Q59fEyIPFcJgpwdqlxkUDJ6ciFgkbsAy0lG8ss+sAYJGoNuzyt/OlQLgkQFaNG+GiBIVgBALLIFVlA4ILoEAAAQFwCdASowADAAPjEShkKiIQ1WAqoQAYJbACdMoSB74p5glS/p/3q4aMpUIDxQOlf5gOhr6AH936g30APLf9hv9wvYA/XLqAOEA7DP6j0anpE/LwwsgXeFkn3QjK/ERpAsdH/A9lH+f/8Pky+ZP+99qv2Bfy7+l/6H+4ezp7Ev2O9kz9ZW2bAS4SWH/1VGtIvci6m/2n/gJCcan8WUJAQrE9SjAM609VZXmvE6+2d9gz/p/HdbvCa6cOUhz7HD7IAAAP7/90YLTUa9kjpN/OfxQmNIe2XkPUeVzWWjBR7b6n4aFNec9OvU+cQ+kpxqNVczIpsZGLaz73T1sTB6FAYxmjvfkW2u89ncimACu5Zg+GmP48cC8v+Yf4nTxNrIjI+npCjkfSvuKcpRth1dg3A/hEdYmvmtuclMxRpKV6aLhFTKg5dn6HfMNzkZaTpTzp3mNuZFdUYA/3veVGiFvZzELQ3/FDSl0RaXUCWqZyF2LzIe7tY5+5oc/tOxMg0EwU+UoySR+dJxY8r+E5Vno/oCUlEMiL2wmQKpoXUMQqEkDbTJ9fYCKvwOZje1P+5mzX2gs2WvSK+wYI2Ak4r//aFarxb8XR9PhMeN014Qv8Go3xiYYa0RZ2D1Kkj88t7xvxDMntTBk4GBZLM3cdw91qZApzHhPw0DQnoMNq//NJ1pSwWO9KzsMdRATzh/1wJ2/41aB3kOc3sQxXAWOI8vE/scKbtyRTjZSkSwl1PLDOqGIZGKhCxiNAv+R36C1IsFSPZcfZY1gRAJaDX9PQs8F6hMu1yHqQJtbJHA09WvN7AZMZ1Hn430FqNIJR49YIkHT1+X3JVh5v9MbQn+Zvu42Pb/0zPJ5LBBYaJ9U/WKg9O1q27qymhwmqG0S/Sq1odNR4lu2TyVIeSfznfcw3CiHguE/E5c+k+fy0j6rTrsWHy/K+104nRi0/NI3Ho+KExfNCxSwwVV3YmL7tFW31OQLlWcjIxqbezOAM39z0/huJl2VE1SyIpV1HYJPTI06AdNpvtpjcCof3xmwHJ6idCboYfw6ecaJXSBrMnNREaacujnvm5EVPOVcR3PjOeqsYtCX3anNpyQnXPu6BZR7svIJpNkvMFB/8T+DCe1sCo4NrYU41zImhl7lng7su2aFkaMJj9kG6dIHf0ZvIPlyS+aJDJU31PC7qe0iNDdDNF9taq9G0UmmtR1h4R8DOna7DlnZqnvcsiZWqC4Sp7CO4WZvIxrnQdHreiXg8fhzQNoB/elPiWDUZZitVKsVgXzPAHVUHKsAWNJgoSwgLn9rOQLw8Y83Bm2cSVwvoAvh36S4TycpSH6LCgHKHirbl2lNa9tfdwad1gdskp55pWxhi5xNWrkuIE/+ngJTKPr0b2R4TUp78VhQ4IbbSjzQkl1NvDWHS0r5qEZvWKU9Hy9xFnYCnzIpZb20hFC+InYUn5bIMm11fGQq5fQOQIrQ+2WnrwhWRdsjcrw/3oOtg7qZjdqqezzdZmWXmeGg1PxTNZ7AvZrQ1lfOXwr+noiW64JWwMu1R+LJu0t/rENCe4iklPexWCZ4MMvFfI5qKFIW4oRPReRSbeHgYV8SQoHXt92GRdg6GUyqfZr9SGQAAAA';
  // Arrondis repris de la barre du bas : 6 px pour les boutons, 4 px pour les petits éléments, rien de tout rond.
  // Fichier à relire : barre blanche collée en haut, texte encre (17,6:1), boutons terracotta #B4533D (blanc dessus : 4,95:1),
  // interrupteur éteint gris #8C8780 (3,56:1 sur blanc). Deux tailles seulement : 15 px (barre, commentaires), 13 px (auteur, numéros, pied).
  // « Afficher les changements (n) » et « n commentaires » ; les commentaires en cartes à la fin, puis « Fait avec Gomme ».
  const X_CSS = `.lhe-x{font:15px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;color:#1A1918}
.lhe-x-logo{display:inline-block;flex:none;width:24px;height:24px;background:url(${X_ICON}) center/contain no-repeat}
.lhe-x-top{position:sticky;top:0;z-index:2147483000;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 12px;min-height:56px;margin:0;padding:10px 24px;background:#fff;color:#1A1918;font-size:15px;line-height:1.4;border-bottom:1px solid rgba(26,25,24,.12)}
.lhe-x-top .who{display:flex;align-items:center;gap:10px;min-width:0}
.lhe-x-top b{font-weight:600}
.lhe-x-top .acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.lhe-x-toggle,.lhe-x-btn{display:inline-flex;align-items:center;gap:8px;height:36px;border:1px solid transparent;border-radius:6px;font:500 15px/1 system-ui,-apple-system,'Segoe UI',sans-serif;text-decoration:none;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .15s ease-out}
.lhe-x-toggle{padding:0 14px 0 9px;background:#fff;border-color:#E8C6BD;color:#7A2E1D}
.lhe-x-toggle input{appearance:none;-webkit-appearance:none;position:relative;flex:none;width:32px;height:18px;margin:0;border-radius:4px;background:#8C8780;cursor:pointer;transition:background-color .15s ease-out}
.lhe-x-toggle input::before{content:"";position:absolute;top:2px;inset-inline-start:2px;width:14px;height:14px;border-radius:2px;background:#fff;transition:transform .15s ease-out}
.lhe-x-toggle input:checked{background:#B4533D}
.lhe-x-toggle input:checked::before{transform:translateX(14px)}
[dir="rtl"] .lhe-x-toggle input:checked::before{transform:translateX(-14px)}
.lhe-x-toggle:has(input:focus-visible),.lhe-x-btn:focus-visible{outline:2px solid #B4533D;outline-offset:2px}
.lhe-x-toggle input:focus-visible{outline:none}
.lhe-x-btn{padding:0 14px 0 12px;background:#B4533D;color:#fff}
.lhe-x-btn svg{width:16px;height:16px;flex:none}
@media (hover:hover){.lhe-x-toggle:hover{background:#FBEEEA}.lhe-x-btn:hover{background:#9E4734}}
@media (prefers-reduced-motion:reduce){.lhe-x-toggle,.lhe-x-btn,.lhe-x-toggle input,.lhe-x-toggle input::before{transition:none}}
sup.lhe-x{display:inline-block;margin-inline-start:3px;font:600 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;vertical-align:super}
sup.lhe-x a{display:inline-block;padding:2px 4px;border:1px solid #E5E5E0;border-radius:3px;background:#F7F7F4;color:#111110;text-decoration:none}
.lhe-x-notes{max-width:760px;margin:40px auto 0;padding:22px 24px 0;border-top:1px solid #E5E5E0;scroll-margin-top:72px}
.lhe-x-notes h2{margin:0 0 14px;font-size:15px;font-weight:600;color:#111110}
.lhe-x-notes ol{margin:0;padding:0;list-style:none}
.lhe-x-notes li{margin:0;padding:12px 0;border-top:1px solid #E5E5E0;scroll-margin-top:72px}
.lhe-x-notes li:first-child{border-top:0;padding-top:0}
.lhe-x-notes .n{display:inline-block;margin-inline-end:7px;padding:1px 5px;border-radius:3px;background:#111110;color:#fff;font:600 13px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace}
.lhe-x-notes q{color:#5C5B57;font-style:italic}
.lhe-x-notes .m{margin:6px 0 0;color:#27272a}
.lhe-x-notes .by{display:block;margin-top:4px;font-size:13px;color:#5C5B57}
.lhe-x-notes .by b{font-weight:600;color:#3f3f3a}
.lhe-x-made{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;max-width:760px;margin:28px auto 40px;padding:0 24px;font-size:13px;color:#5C5B57}
.lhe-x-made .lhe-x-logo{width:16px;height:16px}
.lhe-x-made a{color:#1A1918;font-weight:500;text-decoration:underline;text-underline-offset:2px}
.lhe-x-alt,.lhe-x-ghost{display:none}
.lhe-x-del+.lhe-x-ins{margin-inline-start:3px}
.lhe-x-del{color:#7A2E1D;background:#F9ECE9;text-decoration:line-through;text-decoration-color:#C0563E}
.lhe-x-ins{color:inherit;background:#EBF1F6;text-decoration:none;border-bottom:1.5px solid #5E83A3}
body:has(#lhe-x-diff:checked) [data-lhe-x-mod],body:has(#lhe-x-diff:checked) [data-lhe-x-orig]{display:none}
body:has(#lhe-x-diff:checked) .lhe-x-alt{display:revert}
body:has(#lhe-x-diff:checked) .lhe-x-ghost{display:block;color:#7A2E1D;background:#F9ECE9;box-shadow:-3px 0 0 #C0563E;padding:4px 8px;margin:8px 0;text-decoration:line-through;text-decoration-color:#C0563E}
body:has(#lhe-x-diff:checked) [data-lhe-x-add]{background:#EBF1F6;box-shadow:-3px 0 0 #5E83A3}
body:has(#lhe-x-diff:checked) :is(img,figure)[data-lhe-x-add]{background:none;box-shadow:none;outline:2px solid #5E83A3;outline-offset:3px}
body:has(#lhe-x-diff:checked) [data-lhe-x-img]{outline:2px solid #5E83A3;outline-offset:3px}`;
  // changes : changements depuis la version de référence. Sans Gomme, une case à cocher (pur CSS, aucun script)
  // les affiche : le bloc d'origine est masqué et sa copie annotée apparaît ; les blocs supprimés aussi.
  // Repose les passages commentés de src dans sa copie rouge/bleu (hors texte barré), morceau par morceau.
  function markComments(src, alt) {
    const seen = new Set();
    for (const s of src.querySelectorAll('span.lhe-c[data-lhe-c]')) {
      const id = s.dataset.lheC, q = s.textContent;
      if (seen.has(id) || !q.trim()) continue;
      seen.add(id);
      const nodes = []; let all = '';
      const w = document.createTreeWalker(alt, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) { if (n.parentElement.closest('.lhe-x-del')) continue; nodes.push([n, all.length]); all += n.nodeValue; }
      const at = all.indexOf(q);
      if (at < 0) continue;
      const end = at + q.length;
      for (const [n, off] of nodes) {
        const a = Math.max(at, off) - off, b = Math.min(end, off + n.nodeValue.length) - off;
        if (b <= a) continue;
        const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b);
        const sp = document.createElement('span'); sp.className = 'lhe-c'; sp.dataset.lheC = id;
        r.surroundContents(sp);
      }
    }
  }

  function addReadableLayer(clone, changes = []) {
    const body = clone.querySelector('body');
    if (!body) return;
    const inClone = (el) => { const id = el && el.getAttribute('data-lhe-b'); return id ? clone.querySelector(`[data-lhe-b="${CSS.escape(id)}"]`) : null; };
    for (const c of changes) {
      if (c.kind === 'del') {
        const g = document.createElement('div');
        g.className = 'lhe-x-ghost';
        g.textContent = c.old.txt || t('Image supprimée');
        const a = inClone(c.anchor), tb = a && a.closest('table');
        if (tb) tb.after(g); else if (a) a.after(g);
        else { const first = clone.querySelector('[data-lhe-b]'); if (first) first.before(g); else body.prepend(g); }
        continue;
      }
      if (c.kind === 'add' && c.els) { for (const el of c.els) inClone(el)?.setAttribute('data-lhe-x-add', ''); continue; } // ligne ajoutée
      const e = inClone(c.el);
      if (!e) continue;
      if (c.kind === 'add') e.setAttribute('data-lhe-x-add', '');
      else if (MEDIA_TAGS.test(c.cur.tag) || c.old.txt === c.cur.txt || (CELL_TAGS.test(c.cur.tag) && e.querySelector('img'))) e.setAttribute('data-lhe-x-img', '');
      else if (CELL_TAGS.test(c.cur.tag)) {
        // Cellule : contenu mis de côté, rouge/vert dans la même cellule (une copie à côté ajouterait une colonne).
        const keep = document.createElement('span');
        keep.setAttribute('data-lhe-x-orig', '');
        keep.append(...e.childNodes);
        const alt = document.createElement('span');
        alt.className = 'lhe-x-alt';
        alt.innerHTML = diffHtml(c.old.txt, c.cur.txt, 'lhe-x-del', 'lhe-x-ins', 0, opsOf(c));
        e.append(keep, alt);
      } else {
        // Copie de même balise (et mêmes classes) : elle garde le style du document. Pas de classe lhe-x ici,
        // dont la police d'interface écraserait celle du titre ou du paragraphe.
        const alt = document.createElement(e.tagName);
        alt.className = (e.className ? e.className + ' ' : '') + 'lhe-x-alt';
        alt.innerHTML = diffHtml(c.old.txt, c.cur.txt, 'lhe-x-del', 'lhe-x-ins', 0, opsOf(c));
        markComments(e, alt);
        e.setAttribute('data-lhe-x-mod', '');
        e.after(alt);
      }
    }
    const head = clone.querySelector('head') || body;
    // Fils ouverts, dans l'ordre du document ; le numéro suit le dernier passage commenté.
    const order = [];
    clone.querySelectorAll('[data-lhe-c]').forEach((a) => { if (!order.includes(a.dataset.lheC)) order.push(a.dataset.lheC); });
    const open = order.map(threadOf).filter((th) => th && th.status === 'open');
    open.forEach((th, i) => {
      const as = [...clone.querySelectorAll(`[data-lhe-c="${CSS.escape(th.id)}"]`)];
      const el = as.find(isElAnchor);
      if (el) {
        // Élément : le numéro dans la légende, sinon juste après (dans la figure : une grille d'images garde ses colonnes).
        const sup = document.createElement('sup');
        sup.className = 'lhe-x';
        sup.innerHTML = `<a href="#lhe-x-${i + 1}">${i + 1}</a>`;
        const cap = el.tagName === 'TABLE' ? el.querySelector(':scope > caption') : el.tagName === 'FIGURE' ? el.querySelector('figcaption') : null;
        if (cap && cap.textContent.trim()) cap.append(sup);
        else if (el.tagName === 'FIGURE') el.append(sup);
        else el.after(sup);
        return;
      }
      // Un numéro dans le texte et un dans sa copie rouge/bleu : chacun reste visible dans sa vue.
      for (const grp of [as.filter((a) => !a.closest('.lhe-x-alt')), as.filter((a) => a.closest('.lhe-x-alt'))]) {
        if (!grp.length) continue;
        const sup = document.createElement('sup');
        sup.className = 'lhe-x';
        sup.innerHTML = `<a href="#lhe-x-${i + 1}">${i + 1}</a>`;
        grp[grp.length - 1].after(sup);
      }
    });
    const nD = changes.length;
    const style = document.createElement('style');
    style.id = 'lhe-x-css';
    style.textContent = X_CSS;
    head.appendChild(style);
    const top = document.createElement('aside');
    top.className = 'lhe-x lhe-x-top';
    top.lang = LANG; top.dir = DIR; // langue de la personne qui exporte
    // Qui l'envoie et quand (date complète : le fichier est souvent ouvert un autre jour), puis les deux actions.
    const sent = lastSnap(), sd = sent ? new Date(sent.t) : null;
    const from = sd && !isNaN(sd) ? ' ' + escS(t('de {name}, le {date} à {time}', { name: sent.a, date: sd.toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' }), time: hhmm(sd) })) : '';
    const nC = open.length;
    const bubble = I.comment; // la même icône que « Commenter » dans Gomme (Remix Icon)
    top.innerHTML = `<span class="who"><span><b>${escS(t('Version à relire'))}</b>${from}</span></span><span class="acts">`
      + (nD ? `<label class="lhe-x-toggle"><input type="checkbox" id="lhe-x-diff" role="switch" checked>${escS(t('Afficher les changements ({n})', { n: nD }))}</label>` : '')
      + (nC ? `<a class="lhe-x-btn" href="#lhe-x-notes">${bubble}${escS(tn(nC, '{n} commentaire', '{n} commentaires'))}</a>` : '')
      + '</span>';
    if (nD || nC) body.prepend(top); // rien à relire : pas de barre
    if (nC) {
      const notes = document.createElement('section');
      notes.className = 'lhe-x lhe-x-notes';
    notes.lang = LANG; notes.dir = DIR; // langue de la personne qui exporte
      notes.id = 'lhe-x-notes';
      notes.innerHTML = `<h2>${escS(t('Commentaires'))} (${nC})</h2><ol>${open.map((th, i) => `<li id="lhe-x-${i + 1}"><span class="n">${i + 1}</span>`
        + ((q) => (q ? `<q>${escS(q.length > 160 ? q.slice(0, 157) + '…' : q)}</q>` : ''))(quoteOf(th))
        + th.msgs.map((m) => `<p class="m">${escS(m.txt)}<span class="by"><b>${escS(m.a)}</b> · ${escS(when(m.t))}</span></p>`).join('') // le commentaire d'abord, puis qui et quand
        + '</li>').join('')}</ol>`;
      body.appendChild(notes);
    }
    const made = document.createElement('div'); // pas <footer> : le document peut déjà le styler
    made.className = 'lhe-x lhe-x-made';
    made.lang = LANG; made.dir = DIR; // langue de la personne qui exporte
    made.innerHTML = `<span class="lhe-x-logo" aria-hidden="true"></span><span>${escS(t('Relu avec Gomme, l’extension Chrome pour commenter et éditer du HTML.'))}</span><a href="${STORE_URL}" target="_blank" rel="noreferrer">${escS(t('Installer Gomme'))}</a>`;
    body.appendChild(made);
  }

  async function exportReview() {
    if (busy) return;
    busy = true;
    const name = reviewName();
    let before = null; // versions avant l'export : remises si l'export échoue
    try {
      let dir = null;
      // Page web : rien à lire sur le disque ; la copie est téléchargée (styles et images d'origine chargés depuis le site).
      if (IS_FILE) try { dir = await getDir(); } catch (err) { if (err.name === 'AbortError') return; }
      // Changements depuis la version de référence (affichables sans Gomme), puis l'état actuel devient une version :
      // le relecteur partira de là, et vous verrez ensuite ce qu'il aura changé.
      // Le document lui-même n'est pas marqué modifié : exporter n'enregistre rien. La version part dans le fichier
      // exporté (c'est lui qui revient, avec elle) ; dans le document, elle sera enregistrée avec la prochaine modification.
      hideDiff();
      const base = sendBase() || refSnap();
      const changes = computeDiff(base);
      before = { snaps: rv.snaps.slice(), acked: { ...rv.acked }, ref: rv.ref, docId: rv.docId };
      // Votre export précédent, pas encore relu par personne : remplacé par celui-ci (même base).
      const prev = lastSnap();
      if (prev && prev.u === rv.id && prev.b) rv.snaps.pop();
      captureSnap({ base: base ? base.id : '' });
      const html = await buildShareHTML(dir, { web: !IS_FILE, keepReview: true, readable: true, changes });
      const nM = html.missing.length;
      if (dir && !dir.fileOnly) { await writeFile(dir, name, String(html)); toast(tn(changes.length, 'Version à relire enregistrée : « {name} » ({n} changement)', 'Version à relire enregistrée : « {name} » ({n} changements)', { name }), 6000); }
      else download(name, String(html), 'text/html;charset=utf-8');
      sfx.success(); // Chrome montre le téléchargement ; dans le dossier, le message et le son confirment l'écriture
      if (nM) toast(tn(nM, '1 image ou style non intégré', '{n} images ou styles non intégrés'), 6000);
    } catch (err) {
      // Rien n'est parti : la version prise pour cet export est retirée, les validations reviennent.
      if (before) { Object.assign(rv, before); writeReview(); }
      console.error('[Gomme]', err);
      toast(t('Échec de l’export : {err}', { err: err.message || err.name }), 8000);
    } finally {
      busy = false;
      refreshReview(); // nouvelle version de référence : plus aucun changement en attente
    }
  }

  async function exportShare() {
    if (busy) return;
    const nS = countSuggestions();
    if (!(await confirmPending(nS))) return;
    busy = true;
    const name = shareName();
    try {
      let dir = null;
      if (IS_FILE) try { dir = await getDir(); } catch (err) { if (err.name === 'AbortError') return; }
      const html = await buildShareHTML(dir, { web: !IS_FILE, keepReview: false });
      const nM = html.missing.length;
      if (dir && !dir.fileOnly) { await writeFile(dir, name, String(html)); toast(t('Version propre enregistrée : « {name} »', { name }), 5000); }
      else download(name, String(html), 'text/html;charset=utf-8');
      sfx.success();
      if (nM) toast(tn(nM, '1 image ou style non intégré', '{n} images ou styles non intégrés'), 6000);
    } catch (err) {
      console.error('[Gomme]', err);
      toast(t('Échec de l’export : {err}', { err: err.message || err.name }), 8000);
    } finally {
      busy = false;
    }
  }

  // ================================================================ revue à plusieurs
  // Tout est dans le fichier HTML, rien sur un serveur :
  //  - commentaire : passage ancré par <span class="lhe-c" data-lhe-c="id">, fils en JSON dans <script type="application/json" id="lhe-review"> ;
  //  - versions : instantanés du texte dans le même JSON, blocs repérés par data-lhe-b (voir « historique des versions »).
  // Éditer : frappe libre. Commenter : toute modification est bloquée.
  const panelEl = $('rv');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const nowISO = () => new Date().toISOString();
  function hhmm(d) { return new Date(d).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' }); }
  const when = (iso) => {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toDateString() === new Date().toDateString() ? hhmm(d) : `${d.toLocaleDateString(LOC, { day: '2-digit', month: '2-digit' })} ${hhmm(d)}`;
  };
  // Signature : le nom choisi, sinon une ville tirée de l'identifiant (voir settings.js).
  const me = () => rv.author || rv.pseudo || 'Anonyme';
  // Ville déjà portée par un autre relecteur dans ce document (identifiant différent) : on prend la suivante.
  const othersNames = () => {
    const names = new Set();
    document.querySelectorAll('ins.lhe-ins, del.lhe-del').forEach((el) => { if (el.dataset.lheU !== rv.id && el.dataset.lheA) names.add(el.dataset.lheA); });
    for (const th of rv.threads || []) for (const m of th.msgs || []) if (m.u !== rv.id && m.a) names.add(m.a);
    for (const o of rv.others || []) names.add(o.author);
    return [...names];
  };
  const computePseudo = () => { rv.pseudo = SET ? SET.pseudoFor(rv.id, othersNames()) : (rv.id ? `Anonyme ${rv.id}` : 'Anonyme'); };
  const hue = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11) % 360;
  const initials = (s) => String(s).trim().split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase() || '?';
  // Teintes sourdes (saturation basse) : elles s'accordent au bleu ardoise, à la terre cuite et à l'ocre de la revue.
  const avatar = (name) => `<span class="av" style="background:hsl(${hue(name)} 22% 44%)">${esc(initials(name))}</span>`;
  const clip = (s, n = 140) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  // Le style de la revue est enregistré dans le document : une ancienne copie (anciennes couleurs) est remise à jour.
  const ensureReviewCss = () => { const el = document.getElementById(REVIEW_CSS_ID); if (!el) ensureStyle(REVIEW_CSS_ID, REVIEW_CSS); else if (el.textContent !== REVIEW_CSS) el.textContent = REVIEW_CSS; };
  if (document.getElementById(REVIEW_CSS_ID)) ensureReviewCss();

  // --- auteur : identifiant généré d'office (« Anonyme 7K3P »), nom facultatif ------------
  // Rien n'est demandé : le nom se règle d'un clic dans l'en-tête du panneau Revue, et reste mémorisé.
  const AUTHOR_KEY = 'lhe-author', AUTHOR_ID_KEY = 'lhe-author-id';
  const loadKV = (keys) => new Promise((res) => {
    try {
      if (IS_EXT && chrome.storage && SET) { SET.store.get(keys).then((o) => res(o || {})); return; }
    } catch { /* contexte d'extension invalidé */ }
    const o = {};
    try { for (const k of keys) o[k] = localStorage.getItem(k) || ''; } catch { /* stockage indisponible */ }
    res(o);
  });
  const storeKV = (key, val) => {
    try { if (IS_EXT && chrome.storage && SET) { SET.store.set({ [key]: val }); return; } } catch { /* idem */ }
    try { localStorage.setItem(key, val); } catch { /* stockage indisponible */ }
  };
  const newId = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(4))].map((b) => a[b % a.length]).join(''); };
  const authorReady = loadKV([AUTHOR_KEY, AUTHOR_ID_KEY]).then((o) => {
    rv.author = o[AUTHOR_KEY] || '';
    rv.id = o[AUTHOR_ID_KEY] || '';
    if (!rv.id) { rv.id = newId(); storeKV(AUTHOR_ID_KEY, rv.id); }
    computePseudo();
    if (rv.snaps.length) refreshReview(); // « votre dernière version » n'est connue qu'avec votre identifiant
  });
  // fromSettings : nom changé dans la page de réglages (déjà enregistré, pas de message).
  function setAuthor(name, fromSettings = false) {
    name = String(name || '').trim().slice(0, 40);
    if (name === rv.author) return;
    const oldLock = rv.lockFile;
    rv.author = name;
    if (!fromSettings) storeKV(AUTHOR_KEY, name);
    if (oldLock && oldLock !== lockFile()) quietDir().then((d) => { if (d) { d.removeEntry(oldLock).catch(() => {}); writeLock(d); } });
    refreshBar();
    if (fromSettings) { refreshReview(); return; }
  }
  // Réglages modifiés pendant que la page est ouverte : appliqués tout de suite (la langue au prochain chargement).
  if (IS_EXT && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== 'local' && area !== 'sync') return;
      if (ch['lhe-settings'] && SET) {
        const next = SET.normalize(ch['lhe-settings'].newValue);
        const langChanged = next.lang !== S.lang;
        applySettings(next);
        hidePop();
        scheduleRefresh();
        if (langChanged) toast(t('La nouvelle langue s’applique au prochain chargement de la page.'), 4000);
      }
      if (ch['lhe-author']) setAuthor(ch['lhe-author'].newValue || '', true);
    });
  }
  function editName() {
    showPanel();
    rv.naming = true;
    rv.typed.name = rv.author;
    refreshBar();
    renderPanel();
  }

  // --- données de revue (JSON dans le document, v2) ------------------------------------------
  // { v: 2, docId, threads: [fils], snaps: [{ id, a, u, t, blocks: [{ id, tag, txt, img? }] }], acked: { bloc: empreinte } }
  // Les fichiers v1 (threads seuls) se lisent tels quels.
  const SNAP_MAX = 10;
  const readReview = () => {
    const out = { threads: [], snaps: [], acked: {}, docId: '' };
    const s = document.getElementById(REVIEW_ID);
    if (!s) return out;
    try {
      const d = JSON.parse(s.textContent);
      out.threads = (Array.isArray(d.threads) ? d.threads : []).filter((t) => t && typeof t.id === 'string' && Array.isArray(t.msgs))
        .map((t) => ({ id: t.id, quote: String(t.quote || ''), ...(t.kind === 'el' ? { kind: 'el', tag: ['img', 'figure', 'table'].includes(t.tag) ? t.tag : 'img' } : {}),
          status: t.status === 'resolved' ? 'resolved' : 'open',
          msgs: t.msgs.map((m) => ({ a: String(m.a || 'Anonyme'), ...(m.u ? { u: String(m.u) } : {}), t: String(m.t || ''), txt: String(m.txt || '') })) }));
      out.docId = typeof d.docId === 'string' ? d.docId.slice(0, 40) : '';
      out.snaps = (Array.isArray(d.snaps) ? d.snaps : []).filter((x) => x && Array.isArray(x.blocks)).slice(-SNAP_MAX)
        .map((x) => ({ id: String(x.id || ''), a: String(x.a || 'Anonyme'), u: String(x.u || ''), t: String(x.t || ''), ...(x.o ? { o: 1 } : {}), ...(x.b ? { b: String(x.b) } : {}),
          blocks: x.blocks.filter((b) => b && typeof b.id === 'string')
            .map((b) => ({ id: b.id, tag: String(b.tag || 'p'), txt: String(b.txt || ''), ...(b.img ? { img: String(b.img) } : {}) })) }));
      if (d.acked && typeof d.acked === 'object') for (const [k, v] of Object.entries(d.acked)) if (typeof v === 'string') out.acked[k] = v;
    } catch { /* bloc illisible : revue vide */ }
    return out;
  };
  // Couche de lecture d'un fichier à relire (bandeau, copies rouge/vert, blocs supprimés) : gardée à l'ouverture
  // (le fichier s'affiche comme sans Gomme, changements compris), retirée à l'édition, à l'affichage des changements
  // de Gomme et à l'enregistrement. Le texte du document n'y est jamais : on retire, on ne déplie rien.
  function stripReadableLayer(root = document) {
    root.querySelectorAll('.lhe-x, #lhe-x-css, .lhe-x-alt, .lhe-x-ghost').forEach((el) => el.remove());
    root.querySelectorAll('[data-lhe-x-orig]').forEach((el) => el.replaceWith(...el.childNodes));
    root.querySelectorAll('[data-lhe-x-mod], [data-lhe-x-add], [data-lhe-x-img]').forEach((el) => {
      el.removeAttribute('data-lhe-x-mod'); el.removeAttribute('data-lhe-x-add'); el.removeAttribute('data-lhe-x-img');
    });
  }
  // Fichier à relire (sa couche de lecture est là à l'ouverture) : sert à reconnaître votre propre export.
  st.reviewCopy = !!document.querySelector('.lhe-x-top, #lhe-x-css');
  Object.assign(rv, readReview());
  // Le bloc JSON n'est retiré que s'il n'a plus rien à garder (ni fil, ni version, ni identifiant).
  const writeReview = () => {
    let s = document.getElementById(REVIEW_ID);
    if (!rv.threads.length && !rv.snaps.length && !rv.docId) { s?.remove(); return; }
    if (!s) {
      s = document.createElement('script');
      s.type = 'application/json'; // donnée, jamais exécutée
      s.id = REVIEW_ID;
      document.head.appendChild(s);
    }
    const data = { v: 2, docId: rv.docId, threads: rv.threads, snaps: rv.snaps };
    if (Object.keys(rv.acked).length) data.acked = rv.acked;
    s.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  };
  const threadOf = (id) => rv.threads.find((t) => t.id === id);
  const anchorsOf = (id) => [...document.querySelectorAll(`[data-lhe-c="${CSS.escape(id)}"]`)];
  const countSuggestions = () => new Set([...document.querySelectorAll('ins.lhe-ins, del.lhe-del')].map((el) => el.dataset.lheS || el)).size;

  // ================================================================ historique des versions
  // On édite librement ; Gomme garde des instantanés du texte (pas des images : une empreinte courte) dans le fichier,
  // pris à l'export « à relire » (et une fois au tout début : « version d'origine »). Les changements se calculent
  // à la demande, bloc par bloc (repère data-lhe-b), puis mot à mot.
  const DBLOCK = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,dd,dt,pre,figure.doc-figure,.doc-grid,img';
  const MEDIA_TAGS = /^(figure|grid|img)$/; // pas de copie rouge/vert ni de restauration pour ces blocs
  // Cellules de tableau : texte comparé comme un paragraphe, mais affiché dans la cellule (une copie à côté
  // ajouterait une colonne). Lignes supprimées ou ajoutées en entier : un seul changement.
  const CELL_TAGS = /^(td|th)$/;
  const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
  const bid = () => Math.random().toString(36).slice(2, 8);
  const newDocId = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 10);
  // Empreinte d'une image : longueur + hachage de la source (une image pas encore écrite : son futur chemin).
  // Une image intégrée en base64 (export, fichier seul) garde son chemin d'origine dans data-lhe-src : son empreinte
  // ne change donc pas d'une copie à l'autre. Une image pas encore écrite : son futur chemin.
  const imgSig = (img) => {
    let src = img.getAttribute('data-lhe-src') || img.getAttribute('src') || '';
    const p = st.pending.get(src);
    if (p && p.path) src = p.path;
    return src.length + ':' + fnv(src);
  };
  const SKIP_TXT = 'del.lhe-del,.lhe-d,.lhe-x,.lhe-x-alt,.lhe-x-ghost,script,style,noscript,template';
  const textOf = (el) => {
    let out = '';
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && n.parentElement.closest(SKIP_TXT) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let n = w.nextNode(); n; n = w.nextNode()) out += n.nodeValue;
    return out.replace(/\s+/g, ' ').trim();
  };
  // Blocs du document, sans les blocs imbriqués (un paragraphe dans un élément de liste compte avec lui).
  const docBlocks = () => {
    const out = [];
    for (const el of document.body.querySelectorAll(DBLOCK)) {
      if (host.contains(el) || el.closest('.lhe-d, .lhe-x, .lhe-x-alt, .lhe-x-ghost, script, template')) continue;
      const up = el.parentElement && el.parentElement.closest(DBLOCK);
      if (up && up !== document.body && document.body.contains(up)) continue;
      out.push(el);
    }
    return out;
  };
  const blockInfo = (el) => {
    const imgs = el.tagName === 'IMG' ? [el] : [...el.querySelectorAll('img')];
    const img = imgs.map(imgSig).join(',');
    const tag = el.matches('.doc-figure') ? 'figure' : el.matches('.doc-grid') ? 'grid' : el.tagName.toLowerCase();
    return { tag, txt: el.tagName === 'IMG' ? '' : textOf(el), ...(img ? { img } : {}) };
  };
  const sigOf = (b) => b.txt + (b.img ? '\u0001' + b.img : '');
  const isEmptyBlock = (b) => !b.txt && !b.img;

  // Instantané : l'état actuel devient une version, sous votre nom. Repères en double (Entrée dans Chrome
  // recopie les attributs du paragraphe précédent) : le second reçoit un nouveau repère.
  // base : la version par rapport à laquelle les changements exportés ont été calculés (fichier à relire).
  function captureSnap({ origin = false, base = '' } = {}) {
    const seen = new Set(), blocks = [];
    for (const el of docBlocks()) {
      let id = el.getAttribute('data-lhe-b');
      if (!id || seen.has(id)) { do id = bid(); while (seen.has(id)); el.setAttribute('data-lhe-b', id); }
      seen.add(id);
      const b = blockInfo(el);
      if (!isEmptyBlock(b)) blocks.push({ id, ...b });
    }
    if (!rv.docId) rv.docId = newDocId();
    rv.snaps.push({ id: bid(), a: me(), u: rv.id, t: nowISO(), ...(origin ? { o: 1 } : {}), ...(base ? { b: base } : {}), blocks });
    while (rv.snaps.length > SNAP_MAX) rv.snaps.shift();
    rv.acked = {};
    rv.ref = null; // référence par défaut : la nouvelle version
    writeReview();
  }
  // Version de référence : votre dernière version (ce que les autres ont changé depuis), sinon la dernière du fichier.
  const lastSnap = () => rv.snaps[rv.snaps.length - 1] || null;
  const mySnap = () => { for (let i = rv.snaps.length - 1; i >= 0; i--) if (rv.snaps[i].u === rv.id) return rv.snaps[i]; return null; };
  // Version reçue d'un autre (fichier à relire) : on compare avec la version d'avant cet export, pour voir ce que
  // l'auteur a changé (plus vos propres modifications), comme le fichier l'affiche sans Gomme.
  // Votre propre fichier à relire, rouvert sans le modifier : aperçu en lecture seule de ce que vous envoyez
  // (mêmes changements que le bandeau, sans Valider ni Restaurer : on corrige le document de travail, puis on réexporte).
  const selfReview = () => { const l = lastSnap(); return !!(st.reviewCopy && !st.copyEdited && l && l.u === rv.id && l.b && rv.snaps.some((x) => x.id === l.b)); };
  // Base d'envoi : on remonte vos propres exports successifs jusqu'à la dernière version reçue (ou l'origine).
  // Exporter deux fois de suite donne donc le même écart, au lieu de zéro changement.
  const sendBase = () => { let x = lastSnap(); while (x && x.u === rv.id && x.b) { const p = rv.snaps.find((y) => y.id === x.b); if (!p) break; x = p; } return x; };
  const sentBase = () => { if (!rv.id) return null; const l = lastSnap(); if (!l || !l.b) return null; if (selfReview()) return sendBase(); return l.u !== rv.id ? rv.snaps.find((x) => x.id === l.b) || null : null; };
  const refSnap = () => (rv.ref === 'last' ? lastSnap() : rv.ref === 'mine' ? mySnap() || lastSnap() : sentBase() || mySnap() || lastSnap());

  // Changements par rapport à une version, dans l'ordre du document. Un bloc supprimé se place après le dernier
  // bloc conservé qui le précédait. Les blocs validés (même empreinte qu'à la validation) sont ignorés.
  function computeDiff(base = refSnap()) {
    if (!base) return [];
    const old = new Map(base.blocks.map((b) => [b.id, b]));
    const seen = new Set(), cur = [];
    for (const el of docBlocks()) {
      let id = el.getAttribute('data-lhe-b');
      if (id && seen.has(id)) id = null;
      // Repère posé seulement pendant l'édition (avant : simple décompte, la page n'est pas touchée).
      if (!id) { do id = bid(); while (seen.has(id) || old.has(id)); if (st.editing) el.setAttribute('data-lhe-b', id); }
      seen.add(id);
      cur.push({ el, id, b: blockInfo(el) });
    }
    const gone = new Map(); // repère du bloc conservé précédent (ou '') → blocs supprimés juste après
    let prev = '';
    for (const b of base.blocks) {
      if (seen.has(b.id)) { prev = b.id; continue; }
      if (rv.acked[b.id] === '-') continue;
      if (!gone.has(prev)) gone.set(prev, []);
      gone.get(prev).push(b);
    }
    const out = [];
    // Cellules supprimées à la suite (une ou plusieurs lignes) : un seul changement, leurs textes réunis.
    const pushGone = (key, anchor) => {
      const list = gone.get(key) || [];
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (!CELL_TAGS.test(b.tag)) { out.push({ k: 'd:' + b.id, type: 'd', kind: 'del', id: b.id, old: b, anchor }); continue; }
        const run = [b];
        while (i + 1 < list.length && CELL_TAGS.test(list[i + 1].tag)) run.push(list[++i]);
        const txt = run.map((x) => x.txt).filter(Boolean).join(' · ');
        out.push({ k: 'd:' + b.id, type: 'd', kind: 'del', id: b.id, ids: run.map((x) => x.id), old: { tag: 'tr', txt, ...(run.some((x) => x.img) ? { img: '1' } : {}) }, anchor });
      }
    };
    pushGone('', null);
    for (const c of cur) {
      const o = old.get(c.id);
      const sig = sigOf(c.b);
      if (rv.acked[c.id] !== sig) {
        if (!o) { if (!isEmptyBlock(c.b)) out.push({ k: 'd:' + c.id, type: 'd', kind: 'add', id: c.id, el: c.el, cur: c.b }); }
        else if (sigOf(o) !== sig) out.push({ k: 'd:' + c.id, type: 'd', kind: 'mod', id: c.id, el: c.el, old: o, cur: c.b });
      }
      if (o) pushGone(c.id, c.el);
    }
    // Ligne entièrement nouvelle (toutes ses cellules ajoutées) : un seul changement, sur la ligne.
    const rows = new Map();
    for (const c of out) if (c.kind === 'add' && c.el && CELL_TAGS.test(c.el.tagName.toLowerCase())) {
      const tr = c.el.closest('tr');
      if (tr) { if (!rows.has(tr)) rows.set(tr, []); rows.get(tr).push(c); }
    }
    for (const [tr, cs] of rows) {
      if (cs.length < 2 || cs.length !== tr.querySelectorAll(':scope > td, :scope > th').length) continue;
      const first = cs[0];
      const merged = { k: first.k, type: 'd', kind: 'add', id: first.id, ids: cs.map((x) => x.id), sigs: cs.map((x) => sigOf(x.cur)), el: tr, els: cs.map((x) => x.el),
        cur: { tag: 'tr', txt: cs.map((x) => x.cur.txt).filter(Boolean).join(' · ') } };
      out.splice(out.indexOf(first), 1, merged);
      for (const x of cs.slice(1)) out.splice(out.indexOf(x), 1);
    }
    return out;
  }

  // Différence mot à mot (plus longue sous-séquence commune), espaces et ponctuation conservés.
  // Au-delà de ~250 000 comparaisons : le bloc entier est remplacé, pour ne jamais figer l'onglet.
  const tokenize = (str) => String(str || '').match(/(\S+|\s+)/g) || [];
  function diffWords(oldStr, newStr) {
    const a = tokenize(oldStr), b = tokenize(newStr);
    const n = a.length, m = b.length;
    if (n * m > 250000) return [{ op: -1, v: oldStr }, { op: 1, v: newStr }];
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const out = [];
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) { out.push({ op: 0, v: a[i++] }); j++; }
      // À égalité, la suppression d'abord : l'ancien texte se lit avant le nouveau.
      else if (i < n && (j === m || dp[i + 1][j] >= dp[i][j + 1])) out.push({ op: -1, v: a[i++] });
      else out.push({ op: 1, v: b[j++] });
    }
    // Recolle les jetons voisins de même nature : moins de balises, lecture plus calme.
    // Un simple espace entre deux changements en fait partie : « presque toujours » reste un seul ajout, d'un trait.
    for (let k = 1; k < out.length - 1; k++) if (out[k].op === 0 && /^\s+$/.test(out[k].v) && out[k - 1].op && out[k + 1].op) out[k] = { op: 2, v: out[k].v };
    // Puis chaque suite de changements : tout le retiré d'abord, tout l'ajouté ensuite.
    const res = [];
    for (let k = 0; k < out.length;) {
      if (out[k].op === 0) { const l = res[res.length - 1]; if (l && l.op === 0) l.v += out[k].v; else res.push({ ...out[k] }); k++; continue; }
      let del = '', ins = '';
      for (; k < out.length && out[k].op !== 0; k++) { if (out[k].op !== 1) del += out[k].v; if (out[k].op !== -1) ins += out[k].v; }
      // Espace final commun : rendu au texte inchangé, pour que le trait s'arrête au dernier mot.
      const tail = (del.match(/\s+$/) || [''])[0];
      const keep = tail && ins.endsWith(tail) ? tail : '';
      if (keep) { del = del.slice(0, -keep.length); ins = ins.slice(0, -keep.length); }
      if (del.trim()) res.push({ op: -1, v: del });
      if (ins.trim()) res.push({ op: 1, v: ins });
      if (keep) res.push({ op: 0, v: keep });
    }
    return res;
  }
  // HTML d'une différence. ctx : nombre de mots gardés autour des changements (aperçu du panneau), sinon tout.
  // Opérations mot à mot d'un changement, calculées une fois (panneau, affichage, export et décompte s'en servent).
  const opsOf = (c) => c.ops || (c.ops = diffWords(c.old.txt, c.cur.txt));
  function diffHtml(oldStr, newStr, delCls, insCls, ctx = 0, ops = diffWords(oldStr, newStr)) {
    return ops.map((x, i) => {
      if (x.op === -1) return `<del${delCls ? ` class="${delCls}"` : ''}>${esc(x.v)}</del>`;
      if (x.op === 1) return `<ins${insCls ? ` class="${insCls}"` : ''}>${esc(x.v)}</ins>`;
      if (!ctx) return esc(x.v);
      const w = tokenize(x.v), head = i === 0, tail = i === ops.length - 1;
      if (w.length <= ctx * 2 + 1) return esc(x.v);
      return (head ? '…' : esc(w.slice(0, ctx).join(''))) + (head || tail ? '' : ' … ') + (tail ? '…' : esc(w.slice(-ctx).join('')));
    }).join('');
  }

  // --- affichage dans Gomme : rouge et vert, page en lecture seule ----------------------------
  // Le bloc d'origine est masqué et une copie annotée s'affiche à côté : rien n'est réécrit dans le document,
  // et tout disparaît d'un coup à la fin de l'affichage (mise en forme intacte).
  const ghostAt = (anchor, el) => {
    const t0 = anchor && anchor.closest('table');
    if (t0) { t0.after(el); return; }
    if (anchor) { anchor.after(el); return; }
    const first = docBlocks()[0];
    if (first) first.before(el); else document.body.prepend(el);
  };
  function hideDiff() {
    if (!st.diffOn && !document.getElementById(DIFF_CSS_ID)) return;
    document.querySelectorAll('.lhe-d').forEach((el) => el.remove());
    document.querySelectorAll('[data-lhe-d-orig]').forEach((el) => el.replaceWith(...el.childNodes)); // cellules : contenu remis
    document.querySelectorAll('[data-lhe-d], [data-lhe-d-hide], [data-lhe-dk]').forEach((el) => { el.removeAttribute('data-lhe-d'); el.removeAttribute('data-lhe-d-hide'); el.removeAttribute('data-lhe-dk'); });
    document.getElementById(DIFF_CSS_ID)?.remove();
    if (st.editing) document.body.setAttribute('contenteditable', 'true');
    st.diffOn = false;
  }
  function showDiff() {
    hideDiff();
    stripReadableLayer(); // l'affichage de Gomme remplace celui du fichier à relire
    const changes = computeDiff();
    rv.changes = changes;
    if (!changes.length) return 0;
    ensureStyle(DIFF_CSS_ID, DIFF_CSS);
    document.body.setAttribute('contenteditable', 'false'); // taper dans un affichage calculé recréerait les bugs du mode Suggérer
    for (const c of changes) {
      if (c.kind === 'del') {
        const g = document.createElement(c.anchor && c.anchor.tagName === 'LI' && c.old.tag === 'li' ? 'li' : 'div');
        g.className = 'lhe-d lhe-d-ghost';
        g.textContent = c.old.txt || t('Image supprimée');
        g.setAttribute('data-lhe-dk', c.k);
        ghostAt(c.anchor, g);
      } else if (c.kind === 'add') {
        for (const el of c.els || [c.el]) el.setAttribute('data-lhe-d', 'add'); // ligne ajoutée : chaque cellule
        c.el.setAttribute('data-lhe-dk', c.k);
      } else if (MEDIA_TAGS.test(c.cur.tag) || c.old.txt === c.cur.txt || (CELL_TAGS.test(c.cur.tag) && c.el.querySelector('img'))) {
        c.el.setAttribute('data-lhe-d', 'img');
        c.el.setAttribute('data-lhe-dk', c.k);
      } else if (CELL_TAGS.test(c.cur.tag)) {
        // Cellule : le contenu est mis de côté (masqué) et le rouge/vert s'affiche dans la même cellule.
        const keep = document.createElement('span');
        keep.setAttribute('data-lhe-d-orig', '');
        keep.append(...c.el.childNodes);
        const alt = document.createElement('span');
        alt.className = 'lhe-d';
        alt.innerHTML = diffHtml(c.old.txt, c.cur.txt, 'lhe-d-del', 'lhe-d-ins', 0, opsOf(c));
        c.el.append(keep, alt);
        c.el.setAttribute('data-lhe-dk', c.k);
      } else {
        const alt = document.createElement(c.el.tagName);
        alt.className = 'lhe-d' + (c.el.className ? ' ' + c.el.className : '');
        alt.innerHTML = diffHtml(c.old.txt, c.cur.txt, 'lhe-d-del', 'lhe-d-ins', 0, opsOf(c));
        alt.setAttribute('data-lhe-dk', c.k);
        c.el.setAttribute('data-lhe-d-hide', '');
        c.el.after(alt);
      }
    }
    st.diffOn = true;
    return changes.length;
  }
  // Une action pendant l'affichage (valider, restaurer, annuler) : on revient au document, on agit, on réaffiche.
  function withDiffOff(fn) {
    const was = st.diffOn;
    hideDiff();
    try { fn(); } finally { if (was) showDiff(); refreshReview(); }
  }
  function setDiff(on) {
    if (on) {
      if (!showDiff()) { refreshReview(); return; }
      select(null); hidePop(); hideCPlus(); hideEplus();
      getSelection().removeAllRanges();
    } else hideDiff();
    refreshBar();
    refreshReview();
  }
  const changeOf = (k) => rv.changes.find((c) => c.k === k);
  // Valider : le bloc quitte la liste tant qu'il ne change plus (empreinte gardée dans le fichier). Annulable (⌘Z).
  function ackChange(k) {
    const c = changeOf(k);
    if (!c || selfReview()) return;
    withDiffOff(() => {
      pushUndo();
      if (c.ids) c.ids.forEach((id, i) => { rv.acked[id] = c.kind === 'del' ? '-' : c.sigs[i]; });
      else rv.acked[c.id] = c.kind === 'del' ? '-' : sigOf(c.cur);
      writeReview();
      markDirty();
    });
  }
  // Tout valider : l'état actuel devient votre version de référence (un nouvel instantané). Annulable (⌘Z).
  function ackAll() {
    if (selfReview()) return;
    withDiffOff(() => {
      pushUndo();
      captureSnap();
      markDirty();
    });
  }
  const canRestore = (c) => !(c.kind !== 'add' && MEDIA_TAGS.test((c.cur || c.old).tag))
    && !(c.kind === 'del' && (c.ids || CELL_TAGS.test(c.old.tag)))
    && !(c.kind === 'add' && CELL_TAGS.test(c.cur.tag))
    && !(c.kind === 'mod' && (c.old.txt === c.cur.txt || c.el.querySelector('img')))
    && !(c.kind === 'del' && !c.old.txt);
  // Restaurer : le texte de la version de référence revient (sans sa mise en forme, qui n'est pas gardée). Annulable (⌘Z).
  function restoreChange(k) {
    const c = changeOf(k);
    if (!c || !canRestore(c) || selfReview()) return;
    withDiffOff(() => {
      pushUndo();
      if (c.kind === 'mod') c.el.textContent = c.old.txt;
      else if (c.kind === 'add') c.el.remove();
      else {
        const tag = /^(p|li|h[1-6]|blockquote|dd|dt|pre)$/.test(c.old.tag) && !(c.old.tag === 'li' && !(c.anchor && c.anchor.tagName === 'LI')) ? c.old.tag : 'p';
        const el = document.createElement(tag);
        el.textContent = c.old.txt;
        el.setAttribute('data-lhe-b', c.id);
        ghostAt(c.anchor && c.anchor.isConnected ? c.anchor : null, el);
      }
      markDirty();
    });
  }

  // --- annulation propre à la revue (instantanés du <body>) -----------------------------
  const pathOf = (node) => {
    const p = [];
    for (let n = node; n && n !== document.body; n = n.parentNode) {
      if (!n.parentNode) return null;
      p.unshift([...n.parentNode.childNodes].indexOf(n));
    }
    return p;
  };
  const nodeAt = (p) => { let n = document.body; for (const i of p || []) { if (!n) return null; n = n.childNodes[i]; } return n; };
  const snap = () => {
    const s = getSelection();
    const r = s.rangeCount ? s.getRangeAt(0) : null;
    return { html: document.body.innerHTML, threads: JSON.stringify(rv.threads), snaps: rv.snaps.slice(), acked: { ...rv.acked }, at: Date.now(),
      caret: r && inDoc(r.startContainer) ? { path: pathOf(r.startContainer), off: r.startOffset } : null };
  };
  function pushUndo() {
    rv.undo.push(snap());
    if (rv.undo.length > 60) rv.undo.shift();
    rv.redo.length = 0;
  }
  function pushOp(undo, redo) {
    rv.undo.push({ at: Date.now(), fn: { undo, redo } });
    if (rv.undo.length > 60) rv.undo.shift();
    rv.redo.length = 0;
  }
  const restoreSnap = (s) => {
    rv.draft = null; rv.reply = null;
    document.body.innerHTML = s.html;
    rv.threads = JSON.parse(s.threads);
    if (s.snaps) rv.snaps = s.snaps.slice();
    if (s.acked) rv.acked = { ...s.acked };
    writeReview();
    prepareMedia();
    select(null);
    try {
      const n = s.caret && nodeAt(s.caret.path);
      if (n) {
        const r = document.createRange();
        r.setStart(n, Math.min(s.caret.off, n.nodeType === Node.TEXT_NODE ? n.length : n.childNodes.length));
        r.collapse(true);
        focusDoc();
        placeCaret(r);
      }
    } catch { /* curseur non restaurable */ }
    markDirty();
  };
  function reviewUndo(redo) {
    const from = redo ? rv.redo : rv.undo, to = redo ? rv.undo : rv.redo;
    const s = from.pop();
    if (!s) return;
    if (s.fn) {
      // Opération sur des nœuds (déplacer une image, couper une liste) : rejouée sans recréer le document.
      let ok = true;
      try { ok = (redo ? s.fn.redo() : s.fn.undo()) !== false; } catch (err) { ok = false; console.warn('[Gomme]', err); }
      if (!ok) { undoRedo(redo); return; } // plus applicable : on l'abandonne et on passe à l'étape suivante
      s.at = Date.now();
      to.push(s);
      markDirty();
      return;
    }
    to.push(snap());
    restoreSnap(s);
  }


  // --- messages d'aide quand une action n'est pas possible dans le mode courant ---------
  const NUDGE = {
    comment: t('Mode Commenter : le texte n’est pas modifiable. Sélectionnez un passage puis « Commenter » ({k}).', { k: `${K.mod}${K.alt}M` }),
    diff: t('Changements affichés : la page est en lecture seule. Échap pour revenir au texte.'),
  };
  let nudgedAt = 0;
  function nudge(kind) { if (Date.now() - nudgedAt < 4000) return; nudgedAt = Date.now(); toast(NUDGE[kind], 5500); }

  // --- outils de plage (commentaires) ----------------------------------------------------
  // Élément commentable sous un nœud : la figure entière, sinon l'image, sinon le tableau (hors cellules : leur texte
  // se commente comme un paragraphe). Rien dans la couche de lecture ni dans les changements affichés.
  const mediaOf = (n) => {
    const e = elOf(n);
    if (!e || !e.closest || !inDoc(e) || e.closest('.lhe-x, .lhe-x-alt, .lhe-x-ghost, .lhe-d, svg')) return null;
    const fig = e.closest('figure');
    if (e.tagName === 'IMG') return fig || e;
    if (fig && (!e.closest('figcaption') || fig.matches('.doc-figure'))) return fig;
    const tb = e.closest('table');
    return tb && !e.closest('td, th') ? tb : null;
  };
  const elTag = (el) => (el.tagName === 'TABLE' ? 'table' : el.tagName === 'FIGURE' ? 'figure' : 'img');
  const elName = (tag) => (tag === 'table' ? t('Tableau') : t('Image'));
  const BARE_NAMES = ['Image', 'Tableau', 'Table', t('Image'), t('Tableau')]; // citation par défaut (l'une ou l'autre langue) : rien à ajouter au nom
  // Citation d'un élément : la légende, sinon le texte alternatif, sinon « Image » / « Tableau ».
  const elQuote = (el) => {
    const tag = elTag(el);
    const cap = tag === 'table' ? el.querySelector(':scope > caption') : tag === 'figure' ? el.querySelector('figcaption') : null;
    const img = tag === 'img' ? el : tag === 'figure' ? el.querySelector('img') : null;
    return clip((cap && cap.textContent) || (img && img.getAttribute('alt')) || '', 200) || elName(tag);
  };
  // Texte affiché d'un fil : la citation, précédée du nom pour un élément (« Image · Logo »).
  const quoteOf = (th) => {
    if (th.kind !== 'el') return th.quote;
    const q = BARE_NAMES.includes(th.quote) ? '' : th.quote;
    return q ? `${elName(th.tag)} · ${q}` : elName(th.tag);
  };
  // Sélection qui touche des images ou contient un tableau entier : l'élément (un seul, sans autre texte),
  // false s'il y a plusieurs éléments ou du texte autour, null s'il n'y en a pas (commentaire de texte).
  const rangeHas = (r, el) => { const x = document.createRange(); x.selectNode(el); return r.compareBoundaryPoints(Range.START_TO_START, x) <= 0 && r.compareBoundaryPoints(Range.END_TO_END, x) >= 0; };
  const mediaIn = (r) => {
    if (r.collapsed) return null;
    const root = elOf(r.commonAncestorContainer);
    if (!root || !root.querySelectorAll) return null;
    const found = new Set();
    for (const img of root.querySelectorAll('img')) if (r.intersectsNode(img)) { const m = mediaOf(img); if (m) found.add(m); }
    for (const el of root.querySelectorAll('figure, table')) if (rangeHas(r, el)) { const m = mediaOf(el); if (m) found.add(m); }
    if (!found.size) return null;
    const top = [...found].filter((x) => ![...found].some((y) => y !== x && y.contains(x)));
    return top.length > 1 || textOutside(r, top[0]) ? false : top[0];
  };
  const textOutside = (r, el) => {
    const root = r.commonAncestorContainer;
    if (root.nodeType === Node.TEXT_NODE) return !el.contains(root) && !!r.toString().trim();
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (el.contains(n) || !r.intersectsNode(n)) continue;
      const p = n.parentElement;
      if (!p || p.closest('script, style, noscript, template, .lhe-x')) continue;
      const a = n === r.startContainer ? r.startOffset : 0, b = n === r.endContainer ? r.endOffset : n.length;
      if (n.nodeValue.slice(a, b).trim()) return true;
    }
    return false;
  };

  // Nœuds texte couverts par la plage (découpés aux bornes), hors blancs de mise en page et zones non éditables.
  const LAYOUT_WS = 'ul,ol,table,thead,tbody,tfoot,tr,colgroup,dl,body,div,section,article,main,details,figure,.doc-grid,header,footer,nav,aside';
  const textNodesIn = (range) => {
    if (range.endContainer.nodeType === Node.TEXT_NODE && range.endOffset < range.endContainer.length) range.endContainer.splitText(range.endOffset);
    if (range.startContainer.nodeType === Node.TEXT_NODE && range.startOffset > 0 && range.startOffset < range.startContainer.length) {
      range.setStart(range.startContainer.splitText(range.startOffset), 0);
    }
    const ok = (n) => {
      if (!n.length) return false;
      if (n === range.startContainer && range.startOffset >= n.length) return false;
      if (n === range.endContainer && range.endOffset === 0) return false;
      const p = n.parentElement;
      if (!p || !inDoc(p) || p.closest('script,style,noscript,template')) return false;
      if (p.closest('[contenteditable="false"]') && !p.closest('figcaption')) return false;
      return !(/^\s*$/.test(n.nodeValue) && p.matches(LAYOUT_WS));
    };
    const root = range.commonAncestorContainer;
    if (root.nodeType === Node.TEXT_NODE) return ok(root) ? [root] : [];
    const out = [];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (range.intersectsNode(n) && ok(n)) out.push(n);
    return out;
  };


  // Commenter : le texte est verrouillé, toute modification est bloquée (⌘Z passe par la pile de Gomme).
  document.addEventListener('beforeinput', (e) => {
    if (!st.editing || rv.mode === 'edit' || e.target === host || !inDoc(e.target)) return;
    const t = e.inputType || '';
    if (t.startsWith('history')) { e.preventDefault(); undoRedo(t === 'historyRedo'); return; }
    if (t !== 'insertCompositionText') e.preventDefault();
    nudge('comment');
  }, true);
  // Accents composés (touche morte ^, ¨…) : non annulables par beforeinput, retirés juste après.
  document.addEventListener('compositionend', (e) => {
    if (!st.editing || rv.mode === 'edit' || e.target === host || !e.data) return;
    const data = e.data;
    setTimeout(() => {
      const s = getSelection();
      if (!s.rangeCount) return;
      const r = s.getRangeAt(0), n = r.startContainer, o = r.startOffset;
      if (n.nodeType !== Node.TEXT_NODE || o < data.length || n.nodeValue.slice(o - data.length, o) !== data) return;
      n.deleteData(o - data.length, data.length);
    }, 0);
  }, true);


  // --- anciennes suggestions (fichiers d'avant la version 4) -----------------------------------
  // <ins class="lhe-ins"> / <del class="lhe-del"> : toujours lisibles ; le panneau propose de les accepter ou refuser en bloc.
  function settleLegacy(accept) {
    const n = countSuggestions();
    if (!n) return;
    pushUndo();
    document.querySelectorAll('ins.lhe-ins').forEach((el) => { if (el.isConnected) accept ? unwrap(el) : el.remove(); });
    document.querySelectorAll('del.lhe-del').forEach((el) => { if (el.isConnected) accept ? el.remove() : unwrap(el); });
    markDirty();
  }

  // --- commentaires ----------------------------------------------------------------------
  // target : image, figure ou tableau à commenter (barre de l'image, + de la marge) ; sinon la sélection.
  function addComment(target = null) {
    if (st.diffOn) { nudge('diff'); return; } // un commentaire posé sur la copie rouge/vert disparaîtrait avec elle
    if (!target && rv.mode === 'edit' && st.selected && !st.selected.classList.contains('doc-grid')) target = st.selected; // image sélectionnée
    const r = selRange();
    if (!target && r) {
      const m = mediaIn(r);
      if (m === false) { toast(t('Sélectionnez une image ou un passage, pas les deux')); return; }
      target = m;
    }
    if (target) { addElComment(target); return; }
    if (!r || r.collapsed || !selText().trim()) { toast(t('Sélectionnez d’abord le passage à commenter')); return; }
    hidePop();
    if (rv.draft) cancelDraft();
    // Commenter depuis le mode Éditer : on passe en mode Commenter.
    if (rv.mode === 'edit') setMode('comment', { quiet: true });
    const quote = clip(selText(), 200);
    pushUndo();
    const nodes = textNodesIn(r.cloneRange());
    if (!nodes.length) { rv.undo.pop(); toast(t('Rien à commenter dans cette sélection')); return; }
    ensureReviewCss();
    const id = uid();
    for (const n of nodes) {
      const span = document.createElement('span');
      span.className = 'lhe-c';
      span.dataset.lheC = id;
      span.setAttribute('data-lhe-draft', '');
      n.replaceWith(span);
      span.appendChild(n);
    }
    getSelection().removeAllRanges();
    rv.draft = { id, quote, snap: rv.undo[rv.undo.length - 1] };
    showPanel();
    rv.focus = 'draft';
    rv.focusInput = true;
    refreshBar();
    refreshReview();
  }
  // Commentaire d'élément : l'attribut data-lhe-c sur l'élément même, aucun enveloppement.
  function addElComment(el) {
    if (!el || !el.isConnected || !inDoc(el)) return;
    if (el.hasAttribute('data-lhe-c') && threadOf(el.dataset.lheC)) { // déjà commenté : on ouvre sa discussion
      showPanel(); rv.focus = 'c:' + el.dataset.lheC; rv.scrollFocus = true; refreshBar(); refreshReview();
      return;
    }
    hidePop();
    if (rv.draft) cancelDraft();
    if (rv.mode === 'edit') setMode('comment', { quiet: true });
    pushUndo();
    ensureReviewCss();
    const id = uid(), tag = elTag(el);
    el.setAttribute('data-lhe-c', id);
    el.setAttribute('data-lhe-draft', '');
    getSelection().removeAllRanges();
    rv.draft = { id, quote: elQuote(el), kind: 'el', tag, snap: rv.undo[rv.undo.length - 1] };
    showPanel();
    rv.focus = 'draft';
    rv.focusInput = true;
    refreshBar();
    refreshReview();
  }
  function cancelDraft() {
    if (!rv.draft) return;
    const parents = new Set(anchorsOf(rv.draft.id).filter((a) => !isElAnchor(a)).map((a) => a.parentNode));
    anchorsOf(rv.draft.id).forEach(dropAnchor);
    parents.forEach((n) => n && n.normalize()); // recolle les morceaux de texte
    const i = rv.undo.indexOf(rv.draft.snap);
    if (i >= 0) rv.undo.splice(i, 1);
    rv.draft = null;
    delete rv.typed.draft;
    refreshReview();
  }
  function submitDraft() {
    const txt = (rv.typed.draft || '').trim();
    if (!rv.draft || !txt) return;
    const { id, quote, kind, tag } = rv.draft;
    anchorsOf(id).forEach((s) => s.removeAttribute('data-lhe-draft'));
    rv.threads.push({ id, quote, ...(kind === 'el' ? { kind, tag } : {}), status: 'open', msgs: [{ a: me(), u: rv.id, t: nowISO(), txt }] });
    rv.draft = null;
    delete rv.typed.draft;
    rv.focus = 'c:' + id;
    writeReview();
    markDirty({ edit: false });
    refreshReview();
  }
  function sendReply(id) {
    const t = threadOf(id), txt = (rv.typed[id] || '').trim();
    if (!t || !txt) return;
    pushUndo();
    t.msgs.push({ a: me(), u: rv.id, t: nowISO(), txt });
    rv.reply = null;
    delete rv.typed[id];
    writeReview();
    markDirty({ edit: false });
    refreshReview();
  }
  function toggleResolved(id) {
    const t = threadOf(id);
    if (!t) return;
    pushUndo();
    t.status = t.status === 'resolved' ? 'open' : 'resolved';
    anchorsOf(id).forEach((s) => s.toggleAttribute('data-lhe-done', t.status === 'resolved'));
    writeReview();
    markDirty({ edit: false });
    refreshReview();
  }
  function deleteThread(id) {
    const th = threadOf(id);
    if (!th) return;
    const n = th.msgs.length - 1;
    if (!confirm(!n ? t('Supprimer ce commentaire ?')
      : tn(n, 'Supprimer ce commentaire et sa réponse ?', 'Supprimer ce commentaire et ses {n} réponses ?'))) return;
    pushUndo();
    anchorsOf(id).forEach(dropAnchor);
    rv.threads = rv.threads.filter((x) => x !== th);
    writeReview();
    markDirty({ edit: false });
    refreshReview();
  }

  // --- panneau Revue ---------------------------------------------------------------------
  // Fils de commentaires dans l'ordre du document ; fils sans ancre à la fin.
  function collectItems() {
    const items = [], byKey = new Set();
    for (const el of document.body.querySelectorAll('[data-lhe-c]')) {
      const id = el.dataset.lheC;
      if (!id || el.hasAttribute('data-lhe-draft') || byKey.has(id)) continue;
      const th = threadOf(id);
      if (!th) continue;
      byKey.add(id);
      items.push({ k: 'c:' + id, type: 'c', t: th });
    }
    for (const th of rv.threads) if (!byKey.has(th.id)) items.push({ k: 'c:' + th.id, type: 'c', t: th, orphan: true });
    return items;
  }
  const isOpen = (it) => it.t.status !== 'resolved';

  // Carte d'un changement : aperçu mot à mot, puis Valider (le garder) ou Restaurer (revenir au texte de la version).
  const dCard = (c) => {
    const kind = c.kind === 'add' ? t('Ajouté') : c.kind === 'del' ? t('Supprimé') : t('Modifié');
    const body = c.kind === 'add' ? (c.cur.txt ? `<ins>${esc(clip(c.cur.txt))}</ins>` : esc(t('Image ajoutée')))
      : c.kind === 'del' ? (c.old.txt ? `<del>${esc(clip(c.old.txt))}</del>` : esc(t('Image supprimée')))
        : c.old.txt === c.cur.txt ? esc(t('Image modifiée')) : diffHtml(c.old.txt, c.cur.txt, '', '', 6, opsOf(c));
    return `<div class="card${rv.focus === c.k ? ' focus' : ''}" data-k="${esc(c.k)}">
      <div class="meta"><span class="kind">${kind}</span></div>
      <div class="diff">${body}</div>
      ${selfReview() ? '' : `<div class="acts"><button class="ok" data-a="ack">${I.done}${t('Valider')}</button>${canRestore(c) ? `<button data-a="restore">${t('Restaurer')}</button>` : ''}</div>`}</div>`;
  };
  // En-tête des changements : version de référence (la vôtre ou la dernière), et l'interrupteur d'affichage.
  const refLabel = (x) => (x.o ? t('Depuis la version d’origine · {when}', { when: when(x.t) })
    : x.u === rv.id ? t('Depuis votre version · {when}', { when: when(x.t) }) : t('Depuis la version de {name} · {when}', { name: x.a, when: when(x.t) }));
  function diffHead() {
    const base = refSnap();
    if (!base || selfReview()) return '';
    const mine = mySnap(), last = lastSnap();
    let h = '';
    if (mine && last && mine !== last) {
      const on = base === last ? 'last' : 'mine';
      h += `<div class="rv-sub rv-ref"><span class="grow">${t('Comparer avec')}</span>`
        + `<button class="${on === 'mine' ? 'cur' : ''}" data-a="ref-mine" aria-pressed="${on === 'mine'}">${t('Ma dernière version')}</button>`
        + `<button class="${on === 'last' ? 'cur' : ''}" data-a="ref-last" aria-pressed="${on === 'last'}">${t('La dernière version')}</button></div>`;
    }
    return h;
  }
  const cCard = (it) => {
    const th = it.t, done = th.status === 'resolved';
    let h = `<div class="card${done ? ' done' : ''}${rv.focus === it.k ? ' focus' : ''}" data-k="${esc(it.k)}">`;
    const gone = th.kind !== 'el' ? t('Passage supprimé') : th.tag === 'table' ? t('Tableau supprimé') : t('Image supprimée');
    const q = it.orphan && th.kind === 'el' ? (BARE_NAMES.includes(th.quote) ? '' : th.quote) : quoteOf(th);
    h += `<div class="quote${it.orphan ? ' orphan' : ''}">${it.orphan ? gone + (q ? ' · ' : '') : ''}${esc(clip(q, 200))}</div>`;
    for (const m of th.msgs) h += `<div class="msg"><div class="meta">${avatar(m.a)}<b>${esc(m.a)}</b><span>${esc(when(m.t))}</span></div><div class="txt">${esc(m.txt)}</div></div>`;
    if (rv.reply === th.id) {
      h += `<textarea data-r="${esc(th.id)}" placeholder="${t('Répondre… ({k} pour envoyer)', { k: `${K.mod}↵` })}"></textarea>
        <div class="acts"><button class="primary" data-a="sendReply">${t('Répondre')}</button><button data-a="cancelReply">${t('Annuler')}</button></div>`;
    } else {
      h += `<div class="acts"><button data-a="reply">${t('Répondre')}</button><button class="${done ? '' : 'ok'}" data-a="resolve">${done ? t('Rouvrir') : `${I.done}${t('Résoudre')}`}</button>
        <button class="icon danger" data-a="delThread" title="${t('Supprimer la discussion')}">${I.trash}</button></div>`;
    }
    return h + '</div>';
  };

  // --- panneau latéral de Chrome ------------------------------------------------------------
  // L'éditeur calcule le panneau et l'envoie au panneau latéral (sidepanel.js), qui renvoie clics et frappe.
  function sendSideStyle() {
    const css = [...shadow.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    SIDE.port.postMessage({ type: 'style', css, theme: S.theme, size: S.size, lang: LANG });
  }
  // Ouvrir le panneau : Chrome exige un geste de l'utilisateur, relayé tout de suite par le script d'arrière-plan.
  function showPanel() {
    rv.panel = true;
    if (!IS_EXT || SIDE.port) return;
    SIDE.fallback = false;
    try {
      chrome.runtime.sendMessage({ type: 'lhe-side-open' }, (res) => {
        if (chrome.runtime.lastError || !res || !res.ok) { SIDE.fallback = true; renderPanel(); }
      });
    } catch { SIDE.fallback = true; if (!alive()) orphanNote(); }
  }
  function hidePanel() {
    rv.panel = false;
    rv.naming = false;
    hideDiff(); // sans le panneau, plus de bouton pour quitter la lecture seule : on revient au texte
    if (rv.draft) cancelDraft(); // commentaire non publié : on retire son surlignage
    const p = SIDE.port;
    if (!p) return;
    SIDE.port = null;
    try { p.postMessage({ type: 'close' }); } catch { /* déjà fermé */ }
    setTimeout(() => { try { p.disconnect(); } catch { /* déjà fermé */ } }, 100);
  }
  if (IS_EXT) {
    chrome.runtime.onConnect.addListener((port) => {
      // Seul le panneau latéral de Gomme peut se connecter (même extension, page sidepanel.html).
      const from = port.sender || {};
      if (port.name !== 'lhe-panel' || from.id !== chrome.runtime.id || (from.url && !from.url.startsWith(chrome.runtime.getURL('sidepanel.html')))) return;
      if (SIDE.port) { try { SIDE.port.disconnect(); } catch { /* déjà fermé */ } }
      SIDE.port = port;
      SIDE.fallback = false;
      rv.panel = true;
      panelEl.classList.remove('on');
      port.onMessage.addListener(onSideMsg);
      port.onDisconnect.addListener(() => {
        if (SIDE.port !== port) return;
        SIDE.port = null;
        rv.panel = false;
        rv.naming = false;
        hideDiff(); // panneau fermé par Chrome : idem, retour au texte modifiable
        if (rv.draft) cancelDraft(); // panneau fermé par Chrome sans publier
        refreshBar();
      });
      // Panneau ouvert sur ce document : l'édition s'active d'office (pas d'état « Édition inactive »).
      if (!st.editing && !st.retired) { st.autoOnAt = Date.now(); toggle(); }
      sendSideStyle();
      refreshBar();
      refreshReview();
    });
  }
  // Messages du panneau latéral : forme vérifiée avant usage.
  const okKey = (v) => v == null || (typeof v === 'string' && /^[\w:.-]{0,80}$/.test(v));
  function onSideMsg(m) {
    if (!m || typeof m.type !== 'string' || !okKey(m.a) || !okKey(m.k) || !okKey(m.r)) return;
    if (m.type === 'click') panelClick(m.a, m.k, !!m.inField);
    else if (m.type === 'input') { if (m.r) rv.typed[m.r] = String(m.value || '').slice(0, 10000); }
    else if (m.type === 'key') panelKey(m.r, m.key, m.mod, m.isName);
    else if (m.type === 'blur' && m.r === 'name') closeName(true);
  }

  function openSettings(goto) {
    if (IS_EXT && !alive()) { orphanNote(); return; }
    try { chrome.runtime.sendMessage({ type: 'lhe-options', goto: goto || '' }); } catch { toast(t('Réglages indisponibles : rechargez la page')); }
  }
  // Copie coupée de l'extension (mise à jour pendant que la page était ouverte).
  function orphanNote() { toast(t('Gomme a été mis à jour : rechargez la page ({k}) pour continuer. Vos modifications non enregistrées restent dans la page.', { k: `${K.mod}R` }), 8000); }
  // Une nouvelle copie prend la main : celle-ci se retire (édition arrêtée, interface retirée, plus d'enregistrement en double).
  if (IS_EXT) {
    document.addEventListener('lhe-takeover', () => {
      if (alive()) return;
      st.retired = true;
      try { if (st.editing) setEditing(false); } catch { /* déjà coupée */ }
      st.dirty = false;
      hidePop();
      host.remove();
    });
  }
  function renderPanel(items = collectItems()) {
    if (SIDE.port && (!rv.panel || !st.editing)) { if (rv.panel) SIDE.port.postMessage({ type: 'idle' }); panelEl.classList.remove('on'); return; }
    if (!rv.panel || !st.editing) { panelEl.classList.remove('on'); return; }
    const list0 = panelEl.querySelector('.rv-list');
    const scroll = list0 ? list0.scrollTop : 0;
    const changes = rv.changes, nD = changes.length, nL = countSuggestions();
    const nC = items.filter((i) => i.type === 'c' && i.t.status !== 'resolved').length;
    const nR = items.filter((i) => i.type === 'c' && i.t.status === 'resolved').length;
    const shown = items.filter((i) => rv.filter === 'all' || isOpen(i));
    // En-tête : votre nom (modifiable), puis réglages, langue et aide. Ni logo ni titre : Chrome les affiche déjà au-dessus.
    const langName = ((globalThis.LHE_I18N && globalThis.LHE_I18N.LANGS.find((l) => l.code === LANG)) || { name: 'Français' }).name;
    const langTip = t('Langue : {name}', { name: langName });
    let h = `<div class="rv-h">
      ${rv.naming
    ? `<input class="name" data-r="name" maxlength="40" placeholder="${t('Votre nom')}" value="${esc(rv.typed.name || '')}" title="${t('Entrée pour valider, Échap pour annuler. Sans nom, vous apparaissez comme « {name} ».', { name: esc(rv.pseudo || t('Anonyme')) })}">`
    : `<button class="who" data-a="author" data-tip="${t('Changer de nom')}" aria-label="${t('Changer de nom')} (${esc(me())})">${avatar(me()).replace(/background:[^"]+/, 'background:#426482')}<span>${esc(me())}</span></button>`}
      <span class="grow"></span>
      <button class="icon" data-a="settings" data-tip="${t('Réglages')}" aria-label="${t('Réglages')}">${I.sliders}</button>
      ${IS_EXT ? `<button class="icon" data-a="lang" data-tip="${esc(langTip)}" aria-label="${esc(langTip)}">${I.lang}</button>` : ''}
      ${IS_EXT ? `<button class="icon" data-a="tour" data-tip="${t('Comment ça marche')}" aria-label="${t('Comment ça marche')}">${I.help}</button>` : ''}
      ${SIDE.port ? '' : `<button class="icon" data-a="close" title="${t('Fermer')}">${I.x}</button>`}</div>`; // panneau latéral : Chrome a déjà sa croix
    const dTxt = tn(nD, '{n} changement', '{n} changements');
    const cTxt = tn(nC, '{n} commentaire', '{n} commentaires');
    // Rien à relire : pas de compteurs à zéro ni d'en-tête de version, un seul état vide qui dit quoi faire.
    const empty = !shown.length && !nD && !nL && !nR && !rv.draft;
    if (!empty) {
      // Contexte et affichage ensemble : compteurs et version de référence à gauche, l'interrupteur nommé à droite.
      const base = refSnap();
      const show = nD || st.diffOn
        ? `<button class="dtog" data-a="diff" role="switch" aria-checked="${st.diffOn}"><span class="sw" aria-hidden="true"></span>${t('Afficher les changements')}</button>` : '';
      const since = !base ? '' : selfReview() ? t('Inclus dans cet export · {when}', { when: when(lastSnap().t) }) : refLabel(base);
      const counts = [nD && dTxt, nC && cTxt].filter(Boolean).join(' · '); // pas de compteur à zéro
      h += `<div class="rv-sub rv-top"><span class="grow">${counts}</span>${show}${since ? `<span class="since">${esc(since)}</span>` : ''}</div>`;
      if (nR) h += `<div class="rv-sub"><span class="grow"></span><button data-a="filter">${rv.filter === 'all' ? t('Masquer les résolus ({n})', { n: nR }) : t('Voir les résolus ({n})', { n: nR })}</button></div>`;
      h += diffHead();
    }
    h += '<div class="rv-list">';
    if (nL) {
      // Fichier d'avant la version 4 : ses suggestions restent lisibles, et se traitent en bloc.
      h += `<div class="card legacy"><div class="txt">${esc(tn(nL, 'Ce fichier contient 1 suggestion de l’ancien mode Suggérer.', 'Ce fichier contient {n} suggestions de l’ancien mode Suggérer.'))}</div>
        <div class="acts"><button class="ok" data-a="legacyAccept">${I.done}${t('Tout accepter')}</button><button data-a="legacyReject">${t('Tout refuser')}</button></div></div>`;
    }
    if (rv.draft) {
      h += `<div class="card focus" data-k="draft"><div class="quote">${esc(quoteOf(rv.draft))}</div>
        <div class="meta">${avatar(me())}<b>${esc(me())}</b></div>
        <textarea data-r="draft" placeholder="${t('Votre commentaire… ({k} pour envoyer)', { k: `${K.mod}↵` })}"></textarea>
        <div class="acts"><button class="primary" data-a="sendDraft">${t('Commenter')}</button><button data-a="cancelDraft">${t('Annuler')}</button></div></div>`;
    }
    if (empty) {
      h += `<div class="empty"><div class="ghost" aria-hidden="true"><i></i><i></i><i></i></div>
        <p class="et">${t('Aucune révision en cours')}</p>
        <p class="es">${rv.mode === 'comment' ? t('Sélectionnez un passage pour le commenter ({k}).', { k: `${K.mod}${K.alt}M` })
    : `${t('Modifiez le document ou')} <button class="link" data-a="mode-comment">${t('passez en mode Commenter →')}</button>`}</p>
        ${IS_EXT ? `<p class="es"><button class="link" data-a="tour">${t('Voir comment ça marche')}</button></p>` : ''}
</div>`;
    }
    for (const c of changes) h += dCard(c);
    for (const it of shown) h += cCard(it);
    h += '</div>';
    if (nD && !selfReview()) {
      // Pied de panneau : la seule action qui engage tout. (Plus de bilan en mots : une troisième unité, à côté
      // des changements et des commentaires, qui ne se rapportait à rien de lisible.)
      h += `<div class="rv-f rv-sum"><span class="grow"></span><button class="raise" data-a="ackAll">${t('Tout valider')}</button></div>`;
    }
    if (SIDE.port) {
      SIDE.port.postMessage({ type: 'render', html: h, typed: rv.typed, scrollFocus: rv.scrollFocus, naming: rv.naming, focusInput: rv.focusInput });
      rv.scrollFocus = false;
      rv.focusInput = false;
      panelEl.classList.remove('on');
      return;
    }
    if (!SIDE.fallback) { panelEl.classList.remove('on'); return; } // panneau latéral en cours d'ouverture
    panelEl.innerHTML = h;
    labelIcons(panelEl);
    panelEl.classList.add('on');
    const list = panelEl.querySelector('.rv-list');
    list.scrollTop = scroll;
    panelEl.querySelectorAll('textarea').forEach((ta) => { ta.value = rv.typed[ta.dataset.r] || ''; });
    if (rv.scrollFocus) { rv.scrollFocus = false; panelEl.querySelector('.card.focus')?.scrollIntoView({ block: 'nearest' }); }
    if (rv.naming) { const inp = panelEl.querySelector('input.name'); if (inp && shadow.activeElement !== inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }
    else if (rv.focusInput) { rv.focusInput = false; const ta = panelEl.querySelector('textarea'); if (ta) { ta.focus(); ta.scrollIntoView({ block: 'nearest' }); } }
  }

  let rvTimer = 0;
  function scheduleReview() { clearTimeout(rvTimer); rvTimer = setTimeout(refreshReview, 150); }
  function refreshReview() {
    clearTimeout(rvTimer);
    const items = collectItems();
    // Changements affichés : la liste reste celle de l'affichage (la page n'est pas modifiable entre-temps).
    // Aussi avant l'édition : le script d'arrière-plan apprend qu'il y a des changements et ouvre le panneau au clic.
    if (!st.diffOn) rv.changes = st.editing || rv.snaps.length ? computeDiff() : [];
    const n = items.filter(isOpen).length + rv.changes.length + countSuggestions();
    $('rv-count').textContent = String(n);
    $('rv-count').classList.toggle('on', n > 0);
    renderPanel(items);
    reportReview(n);
  }
  // Le panneau latéral ne s'ouvre qu'en réponse à un clic : on prévient le script d'arrière-plan à l'avance
  // (document ouvert, retour sur l'onglet, souris qui part vers la barre de Chrome) s'il y a une revue en cours,
  // pour qu'il ouvre le panneau dans le même clic sur l'icône.
  let lastReport = '';
  function reportReview(n = collectItems().filter(isOpen).length + rv.changes.length + countSuggestions(), force = false) {
    if (!IS_EXT || !alive() || st.retired) return;
    const key = `${n}:${st.editing}`;
    if (key === lastReport && !force) return;
    lastReport = key;
    try { chrome.runtime.sendMessage({ type: 'lhe-review-state', open: n, editing: st.editing }, () => void chrome.runtime.lastError); } catch { /* extension rechargée */ }
  }
  if (IS_EXT) {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reportReview(undefined, true); });
    document.documentElement.addEventListener('mouseleave', () => reportReview(undefined, true));
    // Revue en attente, édition éteinte : on le redit toutes les 20 s. Le script d'arrière-plan reste éveillé et
    // sait, au moment du clic sur l'icône, qu'il doit ouvrir le panneau (il perd sa mémoire après 30 s d'inactivité).
    setInterval(() => { if (!st.editing && !document.hidden && lastReport && !lastReport.startsWith('0:')) reportReview(undefined, true); }, 20e3);
  }

  // Changement : la copie affichée si l'affichage est en cours, sinon le bloc lui-même (un bloc supprimé n'a rien à montrer).
  const elsFor = (k) => (k.startsWith('c:') ? anchorsOf(k.slice(2))
    : [...document.querySelectorAll(st.diffOn ? `[data-lhe-dk="${CSS.escape(k)}"]` : `[data-lhe-b="${CSS.escape(k.slice(2))}"]`)]);
  const jumpTo = (k) => {
    rv.focus = k;
    renderPanel();
    const els = elsFor(k);
    if (!els.length) return;
    // Défilement immédiat (le défilement « doux » s'arrête en route si la mise en page bouge), puis recalage.
    const go = () => { if (els[0].isConnected) els[0].scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); };
    go();
    requestAnimationFrame(() => requestAnimationFrame(go));
    setTimeout(go, 300);
    els.forEach((el) => el.setAttribute('data-lhe-flash', ''));
    setTimeout(() => els.forEach((el) => el.removeAttribute('data-lhe-flash')), 1400);
  };

  panelEl.addEventListener('input', (e) => { if (e.target.matches('textarea, input.name')) rv.typed[e.target.dataset.r] = e.target.value; });
  const closeName = (save) => {
    if (!rv.naming) return;
    rv.naming = false;
    if (save) setAuthor(rv.typed.name);
    delete rv.typed.name;
    renderPanel();
  };
  panelEl.addEventListener('focusout', (e) => { if (e.target.matches('input.name')) setTimeout(() => { if (shadow.activeElement !== panelEl.querySelector('input.name')) closeName(true); }, 0); });
  // Touches et clics du panneau (dans la page ou dans le panneau latéral). Renvoie true si la touche est traitée.
  function panelKey(r, key, mod, isName) {
    if (isName) {
      if (key === 'Enter') { closeName(true); return true; }
      if (key === 'Escape') { closeName(false); return true; }
      return false;
    }
    if (mod && key === 'Enter') { r === 'draft' ? submitDraft() : sendReply(r); return true; }
    if (key === 'Escape') { if (r === 'draft') cancelDraft(); else { rv.reply = null; renderPanel(); } return true; }
    return false;
  }
  panelEl.addEventListener('keydown', (e) => {
    if (!e.target.matches('textarea, input.name')) return;
    if (panelKey(e.target.dataset.r, e.key, e.metaKey || e.ctrlKey, e.target.matches('input.name'))) e.preventDefault();
  });
  panelEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    const card = e.target.closest('.card');
    panelClick(btn ? btn.dataset.a || '' : null, card ? card.dataset.k : '', !!e.target.closest('textarea, input'));
  });
  function panelClick(a, k, inField) {
    k = k || '';
    // En-tête : réglages et langue.
    if (a === 'settings') { openSettings(); return; }
    if (a === 'lang') { openSettings('lang'); return; }
    if (a === null) { if (k && k !== 'draft' && !inField) jumpTo(k); return; }
    const id = k.slice(2);
    switch (a) {
      case 'close': hidePanel(); renderPanel(); refreshBar(); break;
      case 'author': editName(); break;
      case 'filter': rv.filter = rv.filter === 'all' ? 'open' : 'all'; renderPanel(); break;
      case 'diff': setDiff(!st.diffOn); break;
      case 'mode-comment': sfx.tick(); setMode('comment'); refreshReview(); break;
      case 'tour': try { chrome.runtime.sendMessage({ type: 'lhe-tour', slide: 'review' }); } catch { orphanNote(); } break;
      case 'ref-mine': case 'ref-last': rv.ref = a.slice(4); if (st.diffOn) showDiff(); refreshReview(); break;
      case 'ack': ackChange(k); break;
      case 'restore': restoreChange(k); break;
      case 'ackAll': ackAll(); break;
      case 'legacyAccept': if (confirm(t('Accepter les {n} suggestions ?', { n: countSuggestions() }))) settleLegacy(true); break;
      case 'legacyReject': if (confirm(t('Refuser les {n} suggestions ?', { n: countSuggestions() }))) settleLegacy(false); break;
      case 'sendDraft': submitDraft(); break;
      case 'cancelDraft': cancelDraft(); break;
      case 'reply': rv.reply = id; rv.focus = k; rv.focusInput = true; renderPanel(); break;
      case 'cancelReply': rv.reply = null; renderPanel(); break;
      case 'sendReply': sendReply(id); break;
      case 'resolve': toggleResolved(id); break;
      case 'delThread': deleteThread(id); break;
    }
  }

  // Clic sur un passage commenté (ou sur un changement affiché) : la carte correspondante.
  document.addEventListener('click', (e) => {
    if (!st.editing || e.target === host || !e.target.closest || !getSelection().isCollapsed) return;
    const c = e.target.closest('span.lhe-c:not([data-lhe-draft]), :is(img,figure)[data-lhe-c]:not([data-lhe-draft])')
      || (!e.target.closest('td, th') && e.target.closest('table[data-lhe-c]:not([data-lhe-draft])'));
    if (c && threadOf(c.dataset.lheC)) {
      showPanel(); rv.focus = 'c:' + c.dataset.lheC; rv.scrollFocus = true;
      refreshBar(); refreshReview();
      return;
    }
    // Changements affichés : un clic sur un bloc ouvre sa carte (Valider / Restaurer).
    const d = st.diffOn && e.target.closest('[data-lhe-dk]');
    if (d) { showPanel(); rv.focus = d.getAttribute('data-lhe-dk'); rv.scrollFocus = true; refreshBar(); refreshReview(); }
  }, true);

  // --- modes -----------------------------------------------------------------------------
  // --- mode Commenter : un + discret dans la marge du paragraphe survolé (ou du curseur) ---------
  // Un clic commente le paragraphe entier, sans avoir à sélectionner. Rien dans les autres modes.
  const CBLOCK = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,figcaption,dd,dt,pre';
  const cplus = { block: null, raf: 0 };
  function hideCPlus() {
    cplus.block = null;
    const el = shadow.getElementById('cplus');
    if (el) el.style.display = 'none';
  }
  function placeCPlus() {
    cplus.raf = 0;
    const el = shadow.getElementById('cplus'), b = cplus.block;
    if (!el) return;
    const media = b && /^(IMG|FIGURE|TABLE)$/.test(b.tagName);
    if (!b || !b.isConnected || !st.editing || st.diffOn || rv.mode !== 'comment' || (!media && !b.textContent.trim())) { el.style.display = 'none'; return; }
    const r = b.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) { el.style.display = 'none'; return; }
    if (!el.firstChild) el.innerHTML = I.plus; // icône dessinée : centrée au pixel, contrairement au caractère « + »
    el.title = !media ? t('Commenter ce paragraphe') : b.tagName === 'TABLE' ? t('Commenter ce tableau') : t('Commenter cette image');
    el.setAttribute('aria-label', el.title);
    el.style.display = 'flex';
    el.style.top = Math.max(4, r.top + 1) + 'px';
    el.style.left = (r.left >= 34 ? r.left - 30 : r.right + 8) + 'px'; // à gauche, ou à droite faute de marge
  }
  const aimCPlus = (b) => {
    if (b === cplus.block) return;
    cplus.block = b;
    if (!cplus.raf) cplus.raf = requestAnimationFrame(placeCPlus);
  };
  const blockOf = (n) => { const e = elOf(n); const b = e && e.closest && e.closest(CBLOCK); return b && inDoc(b) && !b.closest('.doc-grid, .doc-figure') ? b : null; };
  document.addEventListener('mousemove', (e) => {
    if (!st.editing || rv.mode !== 'comment' || e.target === host) return; // sur le + lui-même : on le garde
    const b = mediaOf(e.target) || blockOf(e.target);
    if (b) aimCPlus(b);
  }, { passive: true });
  // Clic sur une image (ou une figure) : elle est sélectionnée, la barre propose Commenter (⌘⌥M aussi).
  // Déjà commentée : le clic ouvre sa discussion (voir plus haut).
  document.addEventListener('mousedown', (e) => {
    if (!st.editing || rv.mode !== 'comment' || st.diffOn || e.button !== 0 || e.target === host || !e.target.closest) return;
    const m = mediaOf(e.target);
    if (!m || m.tagName === 'TABLE' || (m.hasAttribute('data-lhe-c') && threadOf(m.dataset.lheC))) return;
    if (e.target.closest('figcaption') && !m.matches('.doc-figure')) return;
    e.preventDefault(); // pas de glisser natif de l'image
    // Le mousedown bloqué ne donne pas le focus à la page (il peut être dans le panneau latéral) : on le donne,
    // sinon ⌘⌥M n'arrive pas et Chrome efface la sélection en reprenant le focus.
    focusDoc();
    const r = document.createRange();
    r.selectNode(m);
    placeCaret(r);
    const mb = m.getBoundingClientRect();
    showPop([POP_COMMENT], { top: mb.top, bottom: mb.bottom, x: e.clientX });
    pop.media = m;
  }, true);
  document.addEventListener('selectionchange', () => {
    if (!st.editing || rv.mode !== 'comment') return;
    const s = getSelection();
    if (s.rangeCount && s.isCollapsed) { const b = blockOf(s.anchorNode); if (b) aimCPlus(b); }
  });
  addEventListener('scroll', () => { if (cplus.block && !cplus.raf) cplus.raf = requestAnimationFrame(placeCPlus); }, { passive: true, capture: true });
  shadow.getElementById('cplus').addEventListener('mousedown', (e) => e.preventDefault());
  shadow.getElementById('cplus').addEventListener('click', () => {
    const b = cplus.block;
    if (!b || !b.isConnected) return;
    if (/^(IMG|FIGURE|TABLE)$/.test(b.tagName)) { addComment(b); return; }
    const r = document.createRange();
    r.selectNodeContents(b);
    placeCaret(r);
    addComment();
  });

  // --- mode Éditer : un + au début d'une ligne vide, pour ajouter un média (façon Medium) -------------
  // Premier clic : la rangée d'actions s'ouvre (le + devient ×) ; second clic : l'action. Pour l'instant : Image.
  const eplus = { block: null, raf: 0 };
  const eplusEl = shadow.getElementById('eplus');
  eplusEl.querySelector('[data-ep="toggle"]').innerHTML = I.plus;
  eplusEl.querySelector('[data-ep="image"]').innerHTML = I.image;
  const setEplusLabels = () => {
    const tg = eplusEl.querySelector('[data-ep="toggle"]'), im = eplusEl.querySelector('[data-ep="image"]');
    const open = eplusEl.classList.contains('open');
    tg.dataset.tip = open ? t('Fermer') : t('Ajouter une image');
    tg.setAttribute('aria-label', tg.dataset.tip);
    tg.setAttribute('aria-expanded', String(open));
    im.dataset.tip = t('Image');
    im.setAttribute('aria-label', t('Image'));
  };
  setEplusLabels();
  // Ligne vide : paragraphe (ou div sans élément) sans texte ni média, hors tableaux, listes, légendes.
  const emptyLine = (n) => {
    const e = elOf(n);
    const b = e && e.closest && e.closest('p, div');
    if (!b || !inDoc(b) || b === document.body || b.closest('td, th, li, figcaption, summary, .doc-figure, .doc-grid')) return null;
    if (b.tagName === 'DIV' && [...b.children].some((c) => c.tagName !== 'BR')) return null;
    return !b.textContent.trim() && !b.querySelector('img, svg, video, iframe, table') ? b : null;
  };
  function hideEplus() { eplus.block = null; eplusEl.classList.remove('open'); eplusEl.style.display = 'none'; setEplusLabels(); }
  function placeEplus() {
    eplus.raf = 0;
    const b = eplus.block;
    if (!b || !b.isConnected || !st.editing || st.diffOn || rv.mode !== 'edit' || !emptyLine(b)) { hideEplus(); return; }
    const r = b.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) { eplusEl.style.display = 'none'; return; }
    eplusEl.style.display = 'flex';
    eplusEl.style.top = (r.top + r.height / 2 - 14) + 'px';
    eplusEl.style.left = (r.left >= 44 ? r.left - 40 : r.left) + 'px'; // dans la marge, ou en début de ligne (vide) faute de place
  }
  const aimEplus = () => {
    const s = getSelection();
    const b = st.editing && rv.mode === 'edit' && s.rangeCount && s.isCollapsed ? emptyLine(s.anchorNode) : null;
    if (b !== eplus.block) { eplusEl.classList.remove('open'); setEplusLabels(); }
    eplus.block = b;
    if (!eplus.raf) eplus.raf = requestAnimationFrame(placeEplus);
  };
  document.addEventListener('selectionchange', aimEplus);
  document.addEventListener('input', aimEplus, true);
  addEventListener('scroll', () => { if (eplus.block && !eplus.raf) eplus.raf = requestAnimationFrame(placeEplus); }, { passive: true, capture: true });
  addEventListener('resize', () => { if (eplus.block && !eplus.raf) eplus.raf = requestAnimationFrame(placeEplus); });
  eplusEl.addEventListener('mousedown', (e) => e.preventDefault()); // garde le curseur sur la ligne vide
  eplusEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-ep]');
    if (!btn) return;
    if (btn.dataset.ep === 'toggle') { eplusEl.classList.toggle('open'); setEplusLabels(); return; }
    if (btn.dataset.ep === 'image') {
      eplusEl.classList.remove('open'); setEplusLabels();
      const files = await pickFiles(true);
      if (files.length) insertImages(files, { asGrid: files.length > 1 });
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && eplusEl.classList.contains('open')) { e.preventDefault(); e.stopPropagation(); eplusEl.classList.remove('open'); setEplusLabels(); }
  }, true);

  function setMode(m, { quiet = false } = {}) {
    if (!st.editing) setEditing(true);
    if (st.diffOn) setDiff(false); // choisir un mode : retour au document modifiable
    if (m !== 'edit') hideEplus();
    if (m !== 'comment') hideCPlus();
    rv.mode = m;
    document.documentElement.setAttribute('data-lhe-mode', m);
    select(null);
    hidePop();
    refreshBar();
    scheduleRefresh();
  }

  // --- verrou d'édition : un petit fichier caché par personne, à côté du document ----------
  // Signal entre relecteurs (la synchro OneDrive a du retard) ; la vraie protection reste la
  // détection d'un fichier modifié sur le disque à l'enregistrement.
  const LOCK_PREFIX = `.${docName}~`;
  const LOCK_STALE = 15 * 60e3;
  function lockFile() {
    const s = me().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
    // Identifiant dans le nom : deux relecteurs de même signature ne partagent jamais le même verrou.
    return `${LOCK_PREFIX}${s || 'anonyme'}${rv.id ? '-' + rv.id.toLowerCase() : ''}.lock`;
  }
  // Dossier du document sans rien demander (accès déjà accordé), sinon null.
  // À l'ouverture : le fichier est-il déjà relié (dossier autorisé) ? Sinon, le statut propose « Activer l'enregistrement automatique ».
  async function checkLinked() {
    if (!IS_FILE || LOCKED) return;
    let dir = null;
    try { dir = await Promise.race([quietDir(), new Promise((r) => setTimeout(() => r(null), 1500))]); } catch { dir = null; }
    if (!dir !== !!st.needsAuth) { st.needsAuth = !dir; refreshBar(); }
  }
  async function quietDir() {
    if (!st.dir) {
      const fh = await idb('readonly', (s) => s.get(fileKey));
      if (fh && fh.kind === 'file' && (await hasPerm(fh, false))) st.dir = fileDir(fh);
      if (FILE_ONLY || st.dir) return st.dir || null;
    }
    const saved = st.dir || (await idb('readonly', (s) => s.get(docDirKey)));
    return saved && (await hasPerm(saved, false)) ? saved : null;
  }
  async function otherLocks(dir) {
    const out = [];
    try {
      for await (const [name, h] of dir.entries()) {
        if (h.kind !== 'file' || !name.startsWith(LOCK_PREFIX) || !name.endsWith('.lock') || name === lockFile()) continue;
        try {
          const j = JSON.parse(await (await h.getFile()).text());
          if (j && j.author && (j.u ? j.u !== rv.id : j.author !== me()) && Date.now() - (j.beat || 0) < LOCK_STALE) out.push({ author: String(j.author).slice(0, 40), since: j.since || j.beat });
        } catch { /* verrou illisible : ignoré */ }
      }
    } catch { /* dossier illisible */ }
    return out;
  }
  async function writeLock(dir) {
    try {
      rv.lockSince = rv.lockSince || Date.now();
      await writeFile(dir, lockFile(), JSON.stringify({ author: me(), u: rv.id, since: rv.lockSince, beat: Date.now() }));
      rv.lockFile = lockFile();
    } catch { /* écriture refusée : pas de verrou */ }
  }
  async function holdLock(dir) {
    if (!IS_FILE || !st.editing) return [];
    dir = dir || (await quietDir());
    if (!dir) return [];
    rv.others = await otherLocks(dir);
    if (!rv.lockFile && !rv.author) computePseudo(); // ville déjà prise par un autre éditeur en cours
    refreshBar();
    await writeLock(dir);
    if (!rv.beat) {
      rv.beat = setInterval(async () => {
        const d = await quietDir();
        if (!d || !st.editing) return;
        rv.others = await otherLocks(d);
        refreshBar();
        writeLock(d);
      }, 4 * 60e3);
    }
    return rv.others;
  }
  async function dropLock() {
    clearInterval(rv.beat);
    rv.beat = 0;
    const name = rv.lockFile;
    rv.lockFile = null;
    rv.lockSince = 0;
    rv.others = [];
    if (!name) return;
    const dir = await quietDir();
    if (dir) dir.removeEntry(name).catch(() => {});
  }
  addEventListener('pagehide', () => { if (rv.lockFile) dropLock(); });

  // À l'activation : nom (une seule fois), document modifié par quelqu'un depuis l'ouverture, autres éditeurs.
  function onEditStart() {
    authorReady.then(async () => {
      if (!st.editing) return;
      computePseudo();
      // Premier passage sur un document sans historique : son état actuel devient la « version d'origine »,
      // pour que le premier relecteur ait déjà un point de comparaison.
      if (!rv.snaps.length) captureSnap({ origin: true });
      refreshReview();
      if (rv.changes.length && !st.diffOn) setDiff(true); // document avec des changements : affichés d'emblée
      if (!IS_FILE || LOCKED) return;
      const dir = await quietDir();
      if (!dir || !st.editing) return;
      const notes = [];
      try {
        const f = await (await dir.getFileHandle(docName)).getFile();
        if (!st.dirty && f.lastModified > (st.lastWrite ?? LOADED_AT) + 1500) notes.push(t('le fichier a été modifié depuis l’ouverture de cette page : rechargez-la ({k}) avant d’éditer', { k: `${K.mod}R` }));
      } catch { /* fichier introuvable */ }
      const others = await holdLock(dir);
      if (others.length) notes.push(t('{names} édite aussi ce document (depuis {time}) : mettez-vous d’accord avant d’enregistrer', { names: others.map((o) => o.author).join(', '), time: hhmm(others[0].since) }));
      if (notes.length) toast(t('Attention : {notes}.', { notes: notes.join(' · ') }), 11000);
    });
  }

  // ================================================================ barre principale
  bar.addEventListener('click', async (e) => {
    const btn = e.target.closest('button, [data-act="status"]');
    if (!btn) return;
    if (btn.dataset.act !== 'export') hideXmenu();
    switch (btn.dataset.act) {
      // Même règle que refreshBar : dossier bloqué → seulement s'il y a des modifications (sinon une copie de plus à chaque clic).
      case 'status': if (LOCKED ? st.dirty : (IS_FILE && (st.needsAuth || (st.dirty && st.autoPaused)))) { st.declined = false; save(); } break; // clic explicite : on repose la question
      case 'export': toggleXmenu(btn); break;
      case 'mode-edit': if (rv.mode !== 'edit') sfx.tick(); setMode('edit'); break;
      case 'mode-comment': if (rv.mode !== 'comment') sfx.tick(); setMode('comment'); break;
      case 'review': rv.panel ? hidePanel() : showPanel(); refreshBar(); refreshReview(); break;
      case 'undo': undoRedo(false); break;
      case 'redo': undoRedo(true); break;
      case 'help': if (IS_EXT) openSettings(); else helpEl.classList.toggle('on'); break;
    }
  });

  // Menu Exporter… : un fichier à relire (revue gardée) ou un fichier à partager (sans revue).
  const xmenuEl = $('xmenu');
  function hideXmenu() { xmenuEl.classList.remove('on'); }
  function toggleXmenu(btn) {
    if (xmenuEl.classList.contains('on')) { hideXmenu(); sfx.cancel(); return; }
    // Aperçu court (heure + suffixe) : sur un titre long, le nom complet serait coupé au même endroit pour les deux.
    // Le fichier enregistré ou téléchargé garde son nom complet, avec la date. L'heure est celle de l'ouverture du menu.
    const previewName = (suffix) => `… - ${exportStamp().slice(11)} - ${suffix}.html`;
    const rn = xmenuEl.querySelector('[data-name="review"]');
    if (rn) { rn.textContent = previewName(t('à relire')); rn.title = reviewName(); }
    const sn = xmenuEl.querySelector('[data-name="share"]');
    if (sn) { sn.textContent = previewName(t('à partager')); sn.title = shareName(); }
    xmenuEl.classList.add('on');
    sfx.eject();
    // Bord droit du menu aligné sur celui du bouton Exporter (comme son infobulle).
    const z = uiZoom(), r = btn.getBoundingClientRect(), w = xmenuEl.offsetWidth * z, h = xmenuEl.offsetHeight * z;
    xmenuEl.style.top = Math.max(8, r.top - h - 8) / z + 'px';
    xmenuEl.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) / z + 'px';
  }
  xmenuEl.addEventListener('click', (e) => {
    const it = e.target.closest('[data-x]');
    if (!it) return;
    hideXmenu();
    sfx.press();
    if (it.dataset.x === 'review') exportReview();
    else if (it.dataset.x === 'page') exportShare();
  });
  document.addEventListener('mousedown', (e) => { if (e.target !== host) hideXmenu(); }, true);
  addEventListener('resize', hideXmenu);
  addEventListener('scroll', hideXmenu, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && xmenuEl.classList.contains('on')) { e.preventDefault(); e.stopPropagation(); hideXmenu(); sfx.cancel(); } }, true);

  if (IS_EXT) {
    chrome.runtime.onMessage.removeListener(earlyListener);
    chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
      if (st.retired) return; // copie remplacée après une mise à jour
      // Le clic sur l'icône ouvre le panneau, qui a peut-être déjà activé l'édition : ce même clic ne l'éteint pas.
      if (msg && msg.type === 'lhe-toggle') { if (!(st.editing && Date.now() - st.autoOnAt < 2000)) toggle(); reply({ editing: st.editing }); }
      if (msg && msg.type === 'lhe-activate') { if (!st.editing) toggle(); reply({ editing: st.editing }); }
    });
  } else {
    window.__lhe = { toggle, setEditing, setMode, insertImages, serialize, toHTML, buildShareHTML, sanitize, tableOps, figAct, select, st, rv, applySettings, t, ask };
  }
  refreshBar();
  refreshReview();
  if (earlyToggles % 2) toggle();
  } // main
})();

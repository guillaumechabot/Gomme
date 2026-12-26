// Présentation de Gomme : sept étapes, chacune avec une petite scène animée.
// Les scènes reprennent l'apparence réelle de Gomme (barre du bas, barre de sélection, Revue, menu Exporter).
// Langue : celle des réglages (français par défaut). Accès aux fichiers : état lu en direct, l'utilisateur seul peut l'activer.
// Mouvement : séquences jouées une fois à l'arrivée sur l'étape (rejouables) ; si le système réduit les animations,
// chaque scène s'affiche directement dans son état final.

// Icônes : Remix Icon v4.9.1 (remixicon.com, Remix Icon License 1.0), les mêmes que dans Gomme.
const ICONS = {
  comment: '<path d="M7.29117 20.8242L2 22L3.17581 16.7088C2.42544 15.3056 2 13.7025 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C10.2975 22 8.6944 21.5746 7.29117 20.8242ZM7.58075 18.711L8.23428 19.0605C9.38248 19.6745 10.6655 20 12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 13.3345 4.32549 14.6175 4.93949 15.7657L5.28896 16.4192L4.63416 19.3658L7.58075 18.711Z"/>',
  ai: '<path d="M17.0007 1.20825 18.3195 3.68108 20.7923 4.99992 18.3195 6.31876 17.0007 8.79159 15.6818 6.31876 13.209 4.99992 15.6818 3.68108 17.0007 1.20825ZM10.6673 9.33325 15.6673 11.9999 10.6673 14.6666 8.00065 19.6666 5.33398 14.6666.333984 11.9999 5.33398 9.33325 8.00065 4.33325 10.6673 9.33325ZM11.4173 11.9999 9.18905 10.8115 8.00065 8.58325 6.81224 10.8115 4.58398 11.9999 6.81224 13.1883 8.00065 15.4166 9.18905 13.1883 11.4173 11.9999ZM19.6673 16.3333 18.0007 13.2083 16.334 16.3333 13.209 17.9999 16.334 19.6666 18.0007 22.7916 19.6673 19.6666 22.7923 17.9999 19.6673 16.3333Z"/>',
  search: '<path d="M18.031 16.6168L22.3137 20.8995L20.8995 22.3137L16.6168 18.031C15.0769 19.263 13.124 20 11 20C6.032 20 2 15.968 2 11C2 6.032 6.032 2 11 2C15.968 2 20 6.032 20 11C20 13.124 19.263 15.0769 18.031 16.6168ZM16.0247 15.8748C17.2475 14.6146 18 12.8956 18 11C18 7.1325 14.8675 4 11 4C7.1325 4 4 7.1325 4 11C4 14.8675 7.1325 18 11 18C12.8956 18 14.6146 17.2475 15.8748 16.0247L16.0247 15.8748Z"/>',
  bold: '<path d="M8 11H12.5C13.8807 11 15 9.88071 15 8.5C15 7.11929 13.8807 6 12.5 6H8V11ZM18 15.5C18 17.9853 15.9853 20 13.5 20H6V4H12.5C14.9853 4 17 6.01472 17 8.5C17 9.70431 16.5269 10.7981 15.7564 11.6058C17.0979 12.3847 18 13.837 18 15.5ZM8 13V18H13.5C14.8807 18 16 16.8807 16 15.5C16 14.1193 14.8807 13 13.5 13H8Z"/>',
  italic: '<path d="M15 20H7V18H9.92661L12.0425 6H9V4H17V6H14.0734L11.9575 18H15V20Z"/>',
  link: '<path d="M18.3638 15.5355L16.9496 14.1213L18.3638 12.7071C20.3164 10.7545 20.3164 7.58866 18.3638 5.63604C16.4112 3.68341 13.2453 3.68341 11.2927 5.63604L9.87849 7.05025L8.46428 5.63604L9.87849 4.22182C12.6122 1.48815 17.0443 1.48815 19.778 4.22182C22.5117 6.95549 22.5117 11.3876 19.778 14.1213L18.3638 15.5355ZM15.5353 18.364L14.1211 19.7782C11.3875 22.5118 6.95531 22.5118 4.22164 19.7782C1.48797 17.0445 1.48797 12.6123 4.22164 9.87868L5.63585 8.46446L7.05007 9.87868L5.63585 11.2929C3.68323 13.2455 3.68323 16.4113 5.63585 18.364C7.58847 20.3166 10.7543 20.3166 12.7069 18.364L14.1211 16.9497L15.5353 18.364ZM14.8282 7.75736L16.2425 9.17157L9.17139 16.2426L7.75717 14.8284L14.8282 7.75736Z"/>',
  more: '<path d="M4.5 10.5C3.675 10.5 3 11.175 3 12C3 12.825 3.675 13.5 4.5 13.5C5.325 13.5 6 12.825 6 12C6 11.175 5.325 10.5 4.5 10.5ZM19.5 10.5C18.675 10.5 18 11.175 18 12C18 12.825 18.675 13.5 19.5 13.5C20.325 13.5 21 12.825 21 12C21 11.175 20.325 10.5 19.5 10.5ZM12 10.5C11.175 10.5 10.5 11.175 10.5 12C10.5 12.825 11.175 13.5 12 13.5C12.825 13.5 13.5 12.825 13.5 12C13.5 11.175 12.825 10.5 12 10.5Z"/>',
  file: '<path d="M9 2.00318V2H19.9978C20.5513 2 21 2.45531 21 2.9918V21.0082C21 21.556 20.5551 22 20.0066 22H3.9934C3.44476 22 3 21.5501 3 20.9932V8L9 2.00318ZM5.82918 8H9V4.83086L5.82918 8ZM11 4V9C11 9.55228 10.5523 10 10 10H5V20H19V4H11Z"/>',
  panel: '<path d="M12 5V19H19V5H12ZM4 3H20C20.5523 3 21 3.44772 21 4V20C21 20.5523 20.5523 21 20 21H4C3.44772 21 3 20.5523 3 20V4C3 3.44772 3.44772 3 4 3Z"/>',
  sliders: '<path d="M5 7C5 6.17157 5.67157 5.5 6.5 5.5C7.32843 5.5 8 6.17157 8 7C8 7.82843 7.32843 8.5 6.5 8.5C5.67157 8.5 5 7.82843 5 7ZM6.5 3.5C4.567 3.5 3 5.067 3 7C3 8.933 4.567 10.5 6.5 10.5C8.433 10.5 10 8.933 10 7C10 5.067 8.433 3.5 6.5 3.5ZM12 8H20V6H12V8ZM16 17C16 16.1716 16.6716 15.5 17.5 15.5C18.3284 15.5 19 16.1716 19 17C19 17.8284 18.3284 18.5 17.5 18.5C16.6716 18.5 16 17.8284 16 17ZM17.5 13.5C15.567 13.5 14 15.067 14 17C14 18.933 15.567 20.5 17.5 20.5C19.433 20.5 21 18.933 21 17C21 15.067 19.433 13.5 17.5 13.5ZM4 16V18H12V16H4Z"/>',
  plus: '<path d="M11 11V5H13V11H19V13H13V19H11V13H5V11H11Z"/>',
  image: '<path d="M2.9918 21C2.44405 21 2 20.5551 2 20.0066V3.9934C2 3.44476 2.45531 3 2.9918 3H21.0082C21.556 3 22 3.44495 22 3.9934V20.0066C22 20.5552 21.5447 21 21.0082 21H2.9918ZM20 15V5H4V19L14 9L20 15ZM20 17.8284L14 11.8284L6.82843 19H20V17.8284ZM8 11C6.89543 11 6 10.1046 6 9C6 7.89543 6.89543 7 8 7C9.10457 7 10 7.89543 10 9C10 10.1046 9.10457 11 8 11Z"/>',
  left: '<path d="M10.8284 12.0007L15.7782 16.9504L14.364 18.3646L8 12.0007L14.364 5.63672L15.7782 7.05093L10.8284 12.0007Z"/>',
  right: '<path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z"/>',
  mark: '<path d="M15.2427 4.5115L8.50547 11.2487L7.79836 13.37L6.7574 14.411L9.58583 17.2394L10.6268 16.1985L12.7481 15.4914L19.4853 8.75414L15.2427 4.5115ZM21.6066 8.04704C21.9972 8.43756 21.9972 9.07073 21.6066 9.46125L13.8285 17.2394L11.7071 17.9465L10.2929 19.3607C9.90241 19.7513 9.26925 19.7513 8.87872 19.3607L4.63608 15.1181C4.24556 14.7276 4.24556 14.0944 4.63608 13.7039L6.0503 12.2897L6.7574 10.1684L14.5356 2.39018C14.9261 1.99966 15.5593 1.99966 15.9498 2.39018L21.6066 8.04704ZM15.2427 7.33993L16.6569 8.75414L11.7071 13.7039L10.2929 12.2897L15.2427 7.33993ZM4.28253 16.8859L7.11096 19.7143L5.69674 21.1285L1.4541 19.7143L4.28253 16.8859Z"/>',
  underline: '<path d="M8 3V12C8 14.2091 9.79086 16 12 16C14.2091 16 16 14.2091 16 12V3H18V12C18 15.3137 15.3137 18 12 18C8.68629 18 6 15.3137 6 12V3H8ZM4 20H20V22H4V20Z"/>',
  replay: '<path d="M5.46257 4.43262C7.21556 2.91688 9.5007 2 12 2C17.5228 2 22 6.47715 22 12C22 14.1361 21.3302 16.1158 20.1892 17.7406L17 12H20C20 7.58172 16.4183 4 12 4C9.84982 4 7.89777 4.84827 6.46023 6.22842L5.46257 4.43262ZM18.5374 19.5674C16.7844 21.0831 14.4993 22 12 22C6.47715 22 2 17.5228 2 12C2 9.86386 2.66979 7.88416 3.8108 6.25944L7 12H4C4 16.4183 7.58172 20 12 20C14.1502 20 16.1022 19.1517 17.5398 17.7716L18.5374 19.5674Z"/>',
};

const $ = (id) => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMac = /Mac/.test(navigator.platform);
let KEY = globalThis.LHE_SETTINGS ? globalThis.LHE_SETTINGS.ACTION_KEY_DEFAULT : (isMac ? '⌥⇧G' : 'Alt+Shift+G');
const SAVE = isMac ? '⌘S' : 'Ctrl+S';
const ic = (n, extra = '') => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"${extra}>${ICONS[n]}</svg>`;

const T = {
  fr: {
    tagline: 'Éditez, comparez, commentez. À plusieurs, sur n’importe quel HTML.', skip: 'Passer',
    manifest: 'Tout reste dans votre fichier : le texte, les commentaires et l’historique, sans compte ni serveur. Éditez librement, comparez les changements à la demande, et partagez un seul fichier HTML, lisible même sans Gomme.', next: 'Suivant', prev: 'Étape précédente', start: 'Commencer', replay: 'rejouer', step: 'Étape {n}',
    ghLink: 'Code ouvert sur GitHub',
    k: ['sélectionner', 'intervenir', 'relire et partager', 'enregistrer', 'aller plus loin', 'régler', 'commencer', 'autoriser'],
    s: [
      'Sélectionnez du texte pour le mettre en forme, le commenter ou demander à l’IA.',
      'Éditez librement, puis affichez les changements en rouge et vert. Ou commentez.',
      'Validez ou restaurez les changements dans la Revue, puis exportez, avec ou sans la revue.',
      'Sur vos fichiers, tout est enregistré automatiquement.',
      'Ajoutez une image en commençant une nouvelle ligne et en cliquant sur +.',
      'Dans les réglages : votre nom, et les actions de votre barre de sélection.',
      `Sur un fichier HTML ou sur n’importe quelle page web, cliquez sur la gomme{key}.`,
      'Dernière étape : autorisez l’accès aux fichiers.',
    ],
    demo1: ['Le prix total arrive ', 'trop tard dans le parcours', '.'],
    demo2: ['Le prix arrive ', 'trop tard', ' : ', 'la moitié', '4 sur 6', ' abandonnent.'],
    modes: ['Éditer', 'Commenter'], showDiff: 'Afficher les changements',
    note2: 'Préciser l’étape ?',
    c1a: 'commenter · ia · rechercher', c1b: 'mise en forme · lien · plus',
    c2: 'rouge et vert, à la demande', c3a: 'revue : 2 à traiter',
    accept: 'Valider', reject: 'Restaurer', reply: 'Répondre', rv: 'Revue', rvSub: '1 changement · 1 commentaire', modified: 'Modifié',
    xWith: 'Avec la revue', xWithout: 'Sans la revue', xRead: 'Un fichier à relire', xReadSub: 'Lisible sans Gomme', xFile: 'Un fichier à diffuser', xFileSub: 'Tout dans un seul .html',
    export: 'Exporter HTML', typed: 'Ajouter le verbatim de P3',
    c4a: 'ambre : modifié', c4b: 'vert : enregistré',
    para5: 'Les participants réservent surtout depuis leur téléphone, souvent dans un temps contraint.',
    c5: 'ligne vide → +',
    w1: 'fichier .html : enregistré dans le fichier', w2: `page web : ${SAVE} télécharge une copie`,
    row7: 'Autoriser l’accès aux URL de fichier', c7: 'à activer une fois',
    acts: ['Commenter', 'Demander à l’IA', 'Rechercher', 'Gras', 'Plus', 'Surligner', 'Souligné'], preview: 'aperçu', nameL: 'Votre nom', pseudo: 'Lisbon', typedName: 'Camille',
    c6a: 'glisser pour choisir', c6b: 'visible par vos relecteurs',
    on: 'Accès autorisé : ouvrez un fichier .html, c’est prêt.', off: 'Accès aux fichiers non autorisé.',
    open: 'Ouvrir les réglages de Gomme',
  },
  en: {
    tagline: 'Edit, compare, comment. Together, on any HTML.', skip: 'Skip',
    manifest: 'Everything stays inside your file: text, comments, and history, with no account or server. Edit freely, compare changes on demand, and share a single HTML file that works even without Gomme.', next: 'Next', prev: 'Previous step', start: 'Get started', replay: 'replay', step: 'Step {n}',
    ghLink: 'Open source on GitHub',
    k: ['select', 'take part', 'review and share', 'save', 'go further', 'customize', 'get started', 'allow'],
    s: [
      'Select text to format it, comment on it or ask AI.',
      'Edit freely, then show the changes in red and green. Or comment.',
      'Accept or restore changes in the Review, then export, with or without the review.',
      'On your files, everything is saved automatically.',
      'Add an image by starting a new line and clicking +.',
      'In the settings: your name, and the actions in your selection bar.',
      `On an HTML file or any web page, click the eraser{key}.`,
      'Last step: allow access to files.',
    ],
    demo1: ['The total price shows up ', 'too late in the journey', '.'],
    demo2: ['The price shows up ', 'too late', ': ', 'half of them', '4 out of 6', ' drop out.'],
    modes: ['Edit', 'Comment'], showDiff: 'Show changes',
    note2: 'Which step exactly?',
    c1a: 'comment · ai · search', c1b: 'formatting · link · more',
    c2: 'red and green, on demand', c3a: 'review: 2 to handle',
    accept: 'Accept', reject: 'Restore', reply: 'Reply', rv: 'Review', rvSub: '1 change · 1 comment', modified: 'Changed',
    xWith: 'With the review', xWithout: 'Without the review', xRead: 'A file to review', xReadSub: 'Readable without Gomme', xFile: 'A file to share', xFileSub: 'Everything in one .html',
    export: 'Export HTML', typed: 'Add the P3 verbatim',
    c4a: 'amber: changed', c4b: 'green: saved',
    para5: 'Participants mostly book from their phone, often when short on time.',
    c5: 'empty line → +',
    w1: '.html file: saved in the file', w2: `web page: ${SAVE} downloads a copy`,
    row7: 'Allow access to file URLs', c7: 'turn on once',
    acts: ['Comment', 'Ask AI', 'Search', 'Bold', 'More', 'Highlight', 'Underline'], preview: 'preview', nameL: 'Your name', pseudo: 'Lisbon', typedName: 'Camille',
    c6a: 'drag to choose', c6b: 'seen by your reviewers',
    on: 'Access allowed: open an .html file, you’re all set.', off: 'File access not allowed.',
    open: 'Open Gomme’s settings',
  },
};
let lang = 'fr';
const tr = (k) => T[lang][k];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ——— Moteur de scène : une boîte de 640 × 300 au centre de la carte, mise à l'échelle si l'écran est étroit ———
const stage = $('stage');
let box, timers = [], cur = 0, access = null, co3 = null;
const later = (ms, fn) => timers.push(setTimeout(fn, ms));
const stop = () => { timers.forEach(clearTimeout); timers = []; };
const q = (s) => box.querySelector(s);
const scaleOf = () => parseFloat(box.style.scale || '1');
function fit() { if (box) box.style.scale = String(Math.min(1, (stage.clientWidth - 32) / 640, (stage.clientHeight - 24) / 300)); }
addEventListener('resize', fit);
// Point (fx, fy) d'un élément, dans le repère de la boîte.
function pt(el, fx = 0.5, fy = 0.5) {
  const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(), s = scaleOf();
  return [(r.left - b.left + r.width * fx) / s, (r.top - b.top + r.height * fy) / s];
}
const cursor = () => q('.cursor');
function mv(el, fx, fy, { dx = 0, dy = 0, drag = false } = {}) {
  const c = cursor(); if (!c) return;
  const [x, y] = Array.isArray(el) ? el : pt(el, fx, fy);
  c.style.transition = drag ? 'transform .6s linear, scale .15s ease-out' : '';
  c.style.setProperty('--x', x + dx + 'px'); c.style.setProperty('--y', y + dy + 'px');
}
// Appui : le bouton et le curseur se rétractent (0,96), puis reviennent.
function press(el) {
  if (RM) return;
  const c = cursor(); c.classList.add('press'); if (el) el.classList.add('press');
  later(150, () => { c.classList.remove('press'); if (el) el.classList.remove('press'); });
}
// Légende façon notice : un libellé en chasse fixe et un trait qui pointe (x, y).
function callout(text, x, y, { up = false, right = false, l = 26 } = {}) {
  const d = document.createElement('div');
  d.className = 'co' + (up ? ' up' : '') + (right ? ' r' : '');
  d.style.setProperty('--l', l + 'px');
  d.innerHTML = `<b>${esc(text)}</b><i></i>`;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  d.style.transform = `translate(${right ? 'calc(-100% + 3.5px)' : '-3.5px'}, ${up ? '3px' : 'calc(-100% - 3px)'})`;
  box.appendChild(d);
  return d;
}
const on = (el, cls = 'on') => el && el.classList.add(cls);
const CURSOR = '<svg class="cursor" viewBox="0 0 18 24"><path d="M1 1v19l5-4.6 3.4 7.4 3-1.4-3.3-7.2H16Z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const BRAND = '<img src="icons/48.png" alt="">';

// Chaque scène : son HTML (dans la boîte) et ses étapes [ms, action].
const SCENES = [
  // 1 · Sélection → barre de sélection
  {
    css: `.s1 .demo{position:absolute;left:0;right:0;top:150px;text-align:center}
      .s1 .sel{background:linear-gradient(#cfe1fb,#cfe1fb) no-repeat left/0% 100%;transition:background-size .6s linear}
      .s1 .sel.on{background-size:100% 100%}
      .s1 .pop{opacity:0;transform:translateY(4px) scale(.96);transform-origin:50% 100%;transition-duration:.15s}
      .s1 .pop.on{opacity:1;transform:none}`,
    html: () => { const d = tr('demo1'); return `<p class="demo">${esc(d[0])}<span class="sel">${esc(d[1])}</span>${esc(d[2])}</p>
      <div class="pop t">${['comment', 'ai', 'search', 'bold', 'italic', 'link', 'more'].map((n) => `<span>${ic(n)}</span>`).join('')}</div>${CURSOR}`; },
    steps: [
      [0, () => {
        const sel = q('.sel'), pop = q('.pop'), [x, y] = pt(sel, 0.5, 0);
        pop.style.left = x - pop.offsetWidth / 2 + 'px'; pop.style.top = y - pop.offsetHeight - 12 + 'px';
        const [sx, sy] = pt(sel, 0, 0.5); mv([sx - 60, sy + 70]);
      }],
      [80, () => mv(q('.sel'), 0, 0.55, { dx: -2 })],
      [700, () => { press(); on(q('.sel')); mv(q('.sel'), 1, 0.55, { dx: 2, drag: true }); }],
      [1450, () => on(q('.pop'))],
      [1800, () => {
        const sp = box.querySelectorAll('.pop span');
        // deux hauteurs : la légende de gauche au-dessus, celle de droite en dessous ; elles pointent vers l'intérieur, sans se croiser ni déborder
        on(callout(tr('c1a'), ...pt(sp[0], 0.5, 0), { l: 50 }));
        on(callout(tr('c1b'), ...pt(sp[6], 0.5, 0), { right: true, l: 22 }));
      }],
    ],
  },
  // 2 · Éditer librement, afficher les changements, commenter
  {
    css: `.s2 .demo{position:absolute;left:0;right:0;top:56px;text-align:center}
      .s2 .old,.s2 .new{display:inline-block}
      .s2 .new{opacity:0;transform:translateY(4px);transition-duration:.15s;display:none}
      .s2 .old{transition-duration:.15s}
      .s2.edit .old{display:none} .s2.edit .new,.s2.sug .new{display:inline-block;opacity:1;transform:none}
      .s2.sug .old{text-decoration:line-through;color:#991b1b;background:#fee2e2;text-decoration-color:#f87171}
      .s2.sug .new{color:#166534;background:#dcfce7;text-decoration:underline;text-decoration-color:#4ade80;text-underline-offset:3px;margin-left:4px}
      .s2 .tt{transition:background-color .15s ease-out,box-shadow .15s ease-out}
      .s2.com .tt{background:#fef3c7;box-shadow:inset 0 -2px 0 #fbbf24}
      .s2 .bub{position:absolute;display:flex;align-items:center;gap:8px;padding:7px 11px 7px 8px;background:#fff;border-radius:10px;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 6px 18px rgba(0,0,0,.08);
        font-size:13px;color:#27272a;opacity:0;transform:translateY(8px) scale(.97);transform-origin:0 0;transition-duration:.15s}
      .s2 .bub i{width:20px;height:20px;border-radius:50%;background:#3f8f4e;color:#fff;font:600 10px/20px sans-serif;text-align:center;font-style:normal}
      .s2.com .bub{opacity:1;transform:none}
      .s2 .wrap{position:absolute;left:50%;top:190px;transform:translateX(-50%) scale(1.5);transform-origin:50% 0;display:flex;align-items:center;gap:8px}
      .s2 .dtg{height:24px;padding:0 9px;border-radius:6px;font-size:11.5px;line-height:24px;color:#52525b;background:#f4f4f5;white-space:nowrap;transition:background-color .15s ease-out,color .15s ease-out}
      .s2.sug .dtg{background:#18181b;color:#fff}`,
    html: () => { const d = tr('demo2'), m = tr('modes'); return `<p class="demo">${esc(d[0])}<span class="tt">${esc(d[1])}</span>${esc(d[2])}<span class="old t">${esc(d[3])}</span><span class="new t">${esc(d[4])}</span>${esc(d[5])}</p>
      <div class="bub t"><i>D</i>${esc(tr('note2'))}</div>
      <div class="wrap"><div class="modes"><span class="th"></span>${m.map((x, i) => `<span data-i="${i}">${esc(x)}</span>`).join('')}</div><span class="dtg">${esc(tr('showDiff'))}</span></div>${CURSOR}`; },
    steps: [
      [0, () => {
        const b = q('.bub'), [x, y] = pt(q('.tt'), 0, 1); b.style.left = x + 'px'; b.style.top = y + 14 + 'px';
        setMode(0, true); mv(q('[data-i="0"]'), 0.5, 1, { dy: 60 });
      }],
      [60, () => mv(q('[data-i="0"]'), 0.6, 0.7)],
      [600, () => { press(); box.firstElementChild.classList.add('edit'); }],
      [1500, () => mv(q('.dtg'), 0.5, 0.7)],
      [2050, () => { press(); const s = box.firstElementChild; s.classList.remove('edit'); s.classList.add('sug'); }],
      [2400, () => on(callout(tr('c2'), ...pt(q('.dtg'), 0.5, 1), { up: true, l: 22 }))],
      [3400, () => mv(q('[data-i="1"]'), 0.6, 0.7)],
      [3950, () => { press(); setMode(1); const s = box.firstElementChild; s.classList.remove('sug'); s.classList.add('edit', 'com'); }],
    ],
  },
  // 3 · Revue, puis Exporter HTML
  {
    css: `.s3 .sk{position:absolute;left:24px;top:28px;width:230px}
      .s3 .sk i{display:block;height:9px;border-radius:5px;background:#ececee;margin:0 0 12px}
      .s3 .bar{right:16px;bottom:16px}
      .s3 .panel{position:absolute;right:16px;top:14px;width:250px;padding:10px;background:#fff;border-radius:12px;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 8px 24px rgba(0,0,0,.1);
        opacity:0;transform:translateX(24px) scale(.99);transform-origin:100% 50%;transition-duration:.35s,.35s,.35s}
      .s3 .panel.on{opacity:1;transform:none}
      .s3 .panel.off{opacity:0;transform:translateX(12px);transition-duration:.15s}
      .s3 .ph{display:flex;align-items:center;gap:7px;font-weight:600;font-size:13px;padding:2px 2px 8px}
      .s3 .ph img{width:16px;height:16px}
      .s3 .sub{font-size:11px;color:#71717a;padding:0 2px 8px}
      .s3 .card{border:1px solid #e4e4e7;border-radius:8px;padding:8px 9px;margin-bottom:6px;font-size:12px;color:#27272a}
      .s3 .card .who{display:flex;align-items:center;gap:6px;font-weight:600;font-size:11.5px;margin-bottom:5px}
      .s3 .card .who i{width:15px;height:15px;border-radius:50%;color:#fff;font:600 8.5px/15px sans-serif;text-align:center;font-style:normal}
      .s3 .acts{display:flex;gap:12px;margin-top:6px;font-size:11.5px;color:#52525b}
      .s3 .acts b{color:#15803d;font-weight:500}
      .s3 .xmenu{position:absolute;right:52px;bottom:58px;width:250px;padding:4px;background:#fff;border-radius:10px;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 8px 24px rgba(0,0,0,.1);
        opacity:0;transform:translateY(8px) scale(.97);transform-origin:100% 100%;transition-duration:.25s}
      .s3 .xmenu.on{opacity:1;transform:none}
      .s3 .xh{margin:6px 9px 2px;font-size:10.5px;color:#71717a}
      .s3 .xi{display:flex;gap:10px;padding:6px 9px;border-radius:6px}
      .s3 .xi svg{width:16px;height:16px;color:#52525b;margin-top:1px;flex:none}
      .s3 .xi b{display:block;font-size:12.5px;font-weight:600}
      .s3 .xi span{font-size:11.5px;color:#52525b}
      .s3 .count{transition:background-color .15s ease-out,color .15s ease-out}`,
    html: () => `<div class="sk"><i style="width:60%;height:16px;background:#e4e4e7"></i><i></i><i style="width:92%"></i><i style="width:85%"></i><i style="width:70%"></i><i></i><i style="width:78%"></i></div>
      <div class="panel t"><div class="ph">${BRAND}${esc(tr('rv'))}</div><div class="sub">${esc(tr('rvSub'))}</div>
        <div class="card"><div class="who">${esc(tr('modified'))}</div><del class="sg">${esc(tr('demo2')[3])}</del> <ins class="sg">${esc(tr('demo2')[4])}</ins><div class="acts"><b>✓ ${esc(tr('accept'))}</b><span>${esc(tr('reject'))}</span></div></div>
        <div class="card"><div class="who"><i style="background:#b0407a">É</i>Évian-les-Bains</div>${esc(tr('note2'))}<div class="acts"><span>${esc(tr('reply'))}</span></div></div></div>
      <div class="xmenu t"><p class="xh">${esc(tr('xWith'))}</p><div class="xi">${ic('comment')}<div><b>${esc(tr('xRead'))}</b><span>${esc(tr('xReadSub'))}</span></div></div><p class="xh">${esc(tr('xWithout'))}</p><div class="xi">${ic('file')}<div><b>${esc(tr('xFile'))}</b><span>${esc(tr('xFileSub'))}</span></div></div></div>
      <div class="bar"><span class="rvb">${ic('panel')}<span class="count">0</span></span><span class="xbtn">${esc(tr('export'))}</span><span class="cap">${ic('sliders')}</span></div>${CURSOR}`,
    steps: [
      [0, () => mv(q('.rvb'), 0.3, 0.5, { dx: -160, dy: -40 })],
      [350, () => { const c = q('.count'); c.textContent = '3'; on(c); }],
      [700, () => mv(q('.rvb'), 0.3, 0.6)],
      [1250, () => { press(q('.rvb')); on(q('.panel')); }],
      [1700, () => { const p = q('.panel'); co3 = callout(tr('c3a'), ...pt(p, 0, 0.3), { right: true, l: 0 }); co3.style.transform = 'translate(calc(-100% - 10px), -50%)'; co3.querySelector('i').remove(); on(co3); }],
      [2700, () => { q('.panel').classList.add('off'); if (co3) co3.classList.remove('on'); mv(q('.xbtn'), 0.5, 0.6); }],
      [3250, () => { press(q('.xbtn')); on(q('.xmenu')); }],
      // le menu porte lui-même « avec / sans commentaires et suggestions » : pas de légende en plus
    ],
  },
  // 4 · Enregistrement automatique (gros plan sur le témoin)
  {
    css: `.s4 .line{position:absolute;left:0;right:0;top:58px;text-align:center;font:22px/1.6 var(--serif);color:#222}
      .s4 .caret{display:inline-block;width:2px;height:1.1em;background:#18181b;vertical-align:-0.15em;margin-left:1px;animation:blink 1s steps(1) infinite}
      @keyframes blink{50%{opacity:0}}
      .s4 .zoom{position:absolute;left:50%;top:150px;transform:translateX(-50%) scale(2.2);transform-origin:50% 0}
      .s4 .bar{position:relative}
      .s4 .bar img{transform-origin:50% 80%}
      .s4 .rub img{animation:rub .6s ease-in-out}
      @keyframes rub{0%,100%{transform:none}20%{transform:translateX(-2px) rotate(-9deg)}40%{transform:translateX(2px) rotate(7deg)}60%{transform:translateX(-1.5px) rotate(-5deg)}80%{transform:translateX(1px) rotate(2deg)}}
      .s4 .cr{position:absolute;width:3px;height:2px;border-radius:50%;opacity:0}
      .s4 .rub .cr{animation:crumb .9s cubic-bezier(.2,.6,.4,1) forwards}
      @keyframes crumb{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--dx),9px) rotate(var(--r))}}
      .s4 .lbl{position:absolute;left:50%;top:252px;transform:translateX(-50%);font:12px var(--mono);color:var(--ink);display:flex;align-items:center;gap:8px;white-space:nowrap}
      .s4 .lbl span{transition-duration:.15s}
      .s4 .lbl .b{position:absolute;left:0;opacity:0;transform:translateY(4px)}
      .s4.saved .lbl .a{opacity:0;transform:translateY(-4px)} .s4.saved .lbl .b{opacity:1;transform:none}`,
    html: () => `<div class="line"><span class="typed"></span><span class="caret"></span></div>
      <div class="zoom"><div class="bar"><span class="st">${BRAND}<span class="dot"></span>${[['-6px', '#e58973', '-25deg'], ['-2px', '#c95e46', '30deg'], ['3px', '#f0a694', '-40deg'], ['6px', '#7b7f87', '20deg'], ['0px', '#d96b52', '55deg']].map(([dx, c, r], i) => `<i class="cr" style="left:${15 + i * 3}px;top:26px;background:${c};--dx:${dx};--r:${r}"></i>`).join('')}</span></div></div>
      <div class="lbl"><span class="a t">${esc(tr('c4a'))}</span><span class="b t">${esc(tr('c4b'))}</span></div>`,
    steps: (() => {
      const s = [[0, () => { q('.typed').textContent = ''; }]];
      const word = () => tr('typed');
      for (let i = 1; i <= 26; i++) s.push([200 + i * 55, () => { const w = word(); q('.typed').textContent = w.slice(0, Math.round((i / 26) * w.length)); if (i === 1) q('.dot').classList.add('warn'); }]);
      s.push([2600, () => { q('.dot').classList.remove('warn'); box.firstElementChild.classList.add('saved'); if (!RM) q('.bar').classList.add('rub'); }]);
      return s;
    })(),
  },
  // 5 · Ajouter une image (pour aller plus loin)
  {
    css: `.s5 .p{position:absolute;left:110px;right:40px;top:36px;font:18px/1.6 var(--serif);color:#222;margin:0}
      .s5 .caret{position:absolute;left:110px;top:128px;width:2px;height:22px;background:#18181b;animation:blink 1s steps(1) infinite;transition:opacity .15s ease-out}
      @keyframes blink{50%{opacity:0}}
      .s5 .plus,.s5 .img{position:absolute;top:122px;width:32px;height:32px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}
      .s5 .plus{left:58px;border:1px solid #d4d4d8;color:#71717a;opacity:0;transition:opacity .15s ease-out,scale .15s ease-out}
      .s5 .plus svg{width:16px;height:16px;transition:transform .15s ease-out}
      .s5 .plus.on{opacity:1} .s5 .plus.open{border-color:#52525b;color:#27272a} .s5 .plus.open svg{transform:rotate(45deg)}
      .s5 .img{left:100px;border:1px solid #93c5fd;color:#2563eb;opacity:0;transform:scale(.96);transition-duration:.15s}
      .s5 .img svg{width:16px;height:16px}
      .s5 .img.on{opacity:1;transform:none}
      .s5 .pic{position:absolute;left:110px;top:122px;width:380px;height:150px;border-radius:6px;background:linear-gradient(135deg,#dbe7f3,#f3e3dc);display:flex;align-items:center;justify-content:center;color:#7b8794;
        opacity:0;transform:translateY(12px);filter:blur(4px);transition-duration:.3s}
      .s5 .pic svg{width:34px;height:34px}
      .s5 .pic.on{opacity:1;transform:none;filter:none}
      .s5.done .plus,.s5.done .img,.s5.done .caret{opacity:0}`,
    html: () => `<p class="p">${esc(tr('para5'))}</p><span class="caret"></span>
      <span class="plus t">${ic('plus')}</span><span class="img t">${ic('image')}</span><div class="pic t">${ic('image')}</div>${CURSOR}`,
    steps: [
      [0, () => mv(q('.plus'), 0.5, 0.5, { dx: 120, dy: 110 })],
      [300, () => on(q('.plus'))],
      [700, () => mv(q('.plus'), 0.55, 0.6)],
      [1250, () => { press(q('.plus')); on(q('.plus'), 'open'); on(q('.img')); }],
      [1500, () => on(callout(tr('c5'), ...pt(q('.plus'), 0.5, 1), { up: true, l: 26 }))],
      [1900, () => mv(q('.img'), 0.55, 0.6)],
      [2450, () => press(q('.img'))],
      [2600, () => { box.firstElementChild.classList.add('done'); on(q('.pic')); box.querySelectorAll('.co').forEach((c) => c.classList.remove('on')); mv(q('.pic'), 0.95, 1.1); }],
    ],
  },
  // 6 · Réglages : glisser une action dans la barre, puis indiquer son nom
  {
    cls: 's6r',
    css: `.s6r .set{position:absolute;left:18px;top:14px;width:300px;background:#f6f5f2;border-radius:10px;padding:4px 12px}
      .s6r .row{display:flex;align-items:center;gap:9px;height:31px;font-size:12.5px;color:#27272a;border-bottom:1px solid #e7e5df;background:#f6f5f2;position:relative;
        transition:transform .25s var(--out),box-shadow .15s ease-out,padding-left .25s var(--out)}
      .s6r .row:last-child{border-bottom:0}
      .s6r .row .h{color:#b4b2ab;font-size:11px;letter-spacing:-1px;width:8px}
      .s6r .row svg{width:14px;height:14px;color:#52525b}
      .s6r .row.kid{padding-left:22px}
      .s6r .row.grp{font-weight:600}
      .s6r .row .tg{margin-left:auto;width:24px;height:14px;border-radius:7px;background:#18181b;position:relative}
      .s6r .row .tg::after{content:"";position:absolute;right:2px;top:2px;width:10px;height:10px;border-radius:50%;background:#fff}
      .s6r .row.lift{z-index:3;box-shadow:0 0 0 1px oklch(0 0 0 / 0.08),0 6px 16px oklch(0 0 0 / 0.12);border-radius:6px}
      .s6r .prev{position:absolute;left:350px;top:24px}
      .s6r .prev .pop{position:relative}
      .s6r .pl{font:11px var(--mono);color:var(--mute);margin:0 0 8px}
      .s6r .new{width:0!important;overflow:hidden;opacity:0;filter:blur(4px);transform:scale(.25);transition:width .3s var(--out),opacity .3s var(--out),filter .3s var(--out),transform .3s var(--out)}
      .s6r .new.on{width:38px!important;opacity:1;filter:none;transform:none}
      .s6r .who{position:absolute;left:350px;top:150px;width:260px}
      .s6r .who label{display:block;font-size:12px;color:#52525b;margin:0 0 6px}
      .s6r .fld{display:flex;align-items:center;gap:8px;height:34px;padding:0 10px;background:#fff;border-radius:7px;box-shadow:inset 0 0 0 1px #d6d4cd;font-size:13px;transition:box-shadow .15s ease-out}
      .s6r .fld.focus{box-shadow:inset 0 0 0 1px #18181b,0 0 0 3px oklch(0 0 0 / 0.08)}
      .s6r .av{width:20px;height:20px;border-radius:50%;background:#3f8f4e;color:#fff;font:600 10px/20px sans-serif;text-align:center;flex:none;transition:background-color .15s ease-out}
      .s6r .ph{color:#a1a1aa} .s6r .nm:empty + .ph{display:inline} .s6r .nm:not(:empty) + .ph{display:none}
      .s6r .caret{display:none;width:1.5px;height:16px;background:#18181b;animation:blink 1s steps(1) infinite}
      .s6r .fld.focus .caret{display:inline-block}
      @keyframes blink{50%{opacity:0}}`,
    html: () => {
      const a = tr('acts'), I6 = ['comment', 'ai', 'search', 'bold', 'more', 'mark', 'underline'];
      const row = (j, cls = '') => `<div class="row ${cls}" data-r="${j}"><span class="h">⋮⋮</span>${ic(I6[j])}<span>${esc(a[j])}</span><span class="tg"></span></div>`;
      return `<div class="set">${row(0)}${row(1)}${row(2)}${row(3)}${row(4, 'grp')}${row(5, 'kid')}${row(6, 'kid')}</div>
        <div class="prev"><p class="pl">${esc(tr('preview'))}</p><div class="pop">${['comment', 'ai', 'search', 'bold'].map((n) => `<span>${ic(n)}</span>`).join('')}<span class="new">${ic('mark')}</span><span>${ic('more')}</span></div></div>
        <div class="who"><label>${esc(tr('nameL'))}</label><div class="fld"><span class="av">${esc(tr('pseudo')[0])}</span><span class="nm"></span><span class="ph">${esc(tr('pseudo'))}</span><span class="caret"></span></div></div>${CURSOR}`;
    },
    steps: (() => {
      const st = [
        [0, () => mv(q('[data-r="5"] .h'), 0.5, 0.5, { dx: 160, dy: 90 })],
        [80, () => mv(q('[data-r="5"] .h'), 0.5, 0.6)],
        [600, () => { press(); on(q('[data-r="5"]'), 'lift'); }],
        [750, () => {
          // la rangée monte sous « Gras » ; « Plus » descend pour lui laisser la place
          const it = q('[data-r="5"]'), grp = q('[data-r="4"]'), d = it.offsetTop - grp.offsetTop;
          it.style.transform = `translateY(${-d}px)`; it.classList.remove('kid'); grp.style.transform = `translateY(${it.offsetHeight}px)`;
          const [x, y] = pt(it.querySelector('.h'), 0.5, 0.6); mv([x, y - d], 0, 0, { drag: true });
        }],
        [1400, () => {
          const it = q('[data-r="5"]'), grp = q('[data-r="4"]');
          it.style.transition = grp.style.transition = 'none';
          grp.before(it); it.style.transform = grp.style.transform = ''; it.classList.remove('lift');
          void it.offsetWidth; it.style.transition = grp.style.transition = '';
          on(q('.new'));
        }],
        [1700, () => on(callout(tr('c6a'), ...pt(q('.new'), 0.5, 1), { up: true, l: 20 }))], // sous l'icône ajoutée à l'aperçu
        [2600, () => mv(q('.fld'), 0.55, 0.6)],
        [3150, () => { press(); on(q('.fld'), 'focus'); }],
      ];
      for (let i = 1; i <= 7; i++) st.push([3300 + i * 90, () => { const w = tr('typedName'); q('.nm').textContent = w.slice(0, Math.round((i / 7) * w.length)); if (i === 1) { const av = q('.av'); av.textContent = w[0]; av.style.background = '#2f6fd1'; } }]);
      st.push([4100, () => on(callout(tr('c6b'), ...pt(q('.fld'), 0.5, 1), { up: true, l: 16 }))]);
      return st;
    })(),
  },
  // 7 · Commencer : fichier local ou page web, même geste
  {
    cls: 's6',
    css: `.s6 .win{position:absolute;top:20px;width:292px;height:200px;border-radius:10px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.1),0 4px 14px rgba(0,0,0,.06);overflow:hidden}
      .s6 .w1{left:16px} .s6 .w2{right:16px}
      .s6 .chrome{height:30px;background:#f4f4f5;display:flex;align-items:center;gap:6px;padding:0 6px 0 10px;border-bottom:1px solid #e4e4e7}
      .s6 .chrome i{width:7px;height:7px;border-radius:50%;background:#d4d4d8}
      .s6 .url{flex:1;margin-left:6px;height:18px;border-radius:9px;background:#fff;font:9.5px/18px var(--mono);color:#71717a;padding:0 8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      .s6 .ext{width:22px;height:22px;border-radius:6px;display:flex;align-items:center;justify-content:center;transition:scale .15s ease-out,background-color .15s ease-out}
      .s6 .ext img{width:15px;height:15px}
      .s6 .ext.press{background:#e4e4e7}
      .s6 .body{padding:14px 16px}
      .s6 .body i{display:block;height:7px;border-radius:4px;background:#ececee;margin-bottom:9px}
      .s6 .mb{position:absolute;right:8px;bottom:8px;transform-origin:100% 100%;scale:.62;opacity:0;transform:translateY(8px);transition-duration:.25s}
      .s6 .mb.on{opacity:1;transform:none}
      .s6 .mb .bar{position:relative}
      .s6 .lab{position:absolute;top:232px;width:292px;text-align:center;font:11px var(--mono);color:var(--ink);opacity:0;transition-duration:.15s}
      .s6 .lab.on{opacity:1}
      .s6 .key{position:absolute;left:50%;top:266px;transform:translateX(-50%);font:12px var(--mono);padding:4px 9px;border-radius:6px;background:#f4f4f5;box-shadow:inset 0 0 0 1px #e4e4e7;opacity:0;transition-duration:.15s}
      .s6 .key.on{opacity:1}`,
    html: () => {
      const win = (cls, url) => `<div class="win ${cls}"><div class="chrome"><i></i><i></i><i></i><span class="url">${esc(url)}</span><span class="ext">${BRAND}</span></div>
        <div class="body"><i style="width:55%;height:11px;background:#e4e4e7"></i><i></i><i style="width:90%"></i><i style="width:80%"></i><i style="width:65%"></i></div>
        <div class="mb t"><div class="bar"><span class="st">${BRAND}<span class="dot"></span></span><div class="modes"><span class="th" style="width:58px"></span><span class="cur">${esc(tr('modes')[0])}</span><span>${esc(tr('modes')[1])}</span></div></div></div></div>`;
      return win('w1', 'file:///…/rapport.html') + win('w2', 'https://exemple.fr/article')
        + `<div class="lab t" style="left:16px">${esc(tr('w1'))}</div><div class="lab t" style="right:16px">${esc(tr('w2'))}</div>${KEY ? `<span class="key t">${KEY}</span>` : ''}${CURSOR}`;
    },
    steps: [
      [0, () => mv(q('.w1 .ext'), 0.5, 0.5, { dx: -120, dy: 140 })],
      [80, () => mv(q('.w1 .ext'), 0.55, 0.6)],
      [650, () => { press(q('.w1 .ext')); }],
      [800, () => on(q('.w1 .mb'))],
      [1100, () => on(box.querySelectorAll('.lab')[0])],
      [1700, () => mv(q('.w2 .ext'), 0.55, 0.6)],
      [2250, () => { press(q('.w2 .ext')); }],
      [2400, () => on(q('.w2 .mb'))],
      [2700, () => on(box.querySelectorAll('.lab')[1])],
      [3000, () => on(q('.key'))],
    ],
  },
  // 8 · Autoriser l'accès aux fichiers (état en direct)
  {
    cls: 's7',
    css: `.s7 .card7{position:absolute;left:50%;top:44px;width:470px;transform:translateX(-50%);background:#fff;border-radius:10px;box-shadow:0 0 0 1px rgba(0,0,0,.1),0 4px 14px rgba(0,0,0,.06);padding:4px 18px}
      .s7 .row{display:flex;align-items:center;gap:12px;height:52px;font-size:14px;color:#3c4043}
      .s7 .row + .row{border-top:1px solid #e8eaed}
      .s7 .row span{flex:1}
      .s7 .row.dim{color:#9aa0a6}
      .s7 .tg{width:34px;height:14px;border-radius:7px;background:#bdc1c6;position:relative;transition:background-color .15s ease-out}
      .s7 .tg::after{content:"";position:absolute;left:-2px;top:-3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.4);transition:transform .3s var(--out),background-color .15s ease-out}
      .s7 .tg.on{background:#8ab4f8} .s7 .tg.on::after{transform:translateX(18px);background:#1a73e8}
      .s7 .tg.lit{background:#8ab4f8} .s7 .tg.lit::after{transform:translateX(18px);background:#1a73e8}
      .s7 .live{position:absolute;left:50%;top:214px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:12px}
      .s7 .state{display:flex;align-items:center;gap:8px;font-size:13.5px;color:#3a3936}
      .s7 .state::before{content:"";width:8px;height:8px;border-radius:50%;background:#f59e0b}
      .s7 .state.ok::before{background:#22c55e}
      .s7 .open{height:34px;padding:0 14px;border:1px solid transparent;border-radius:8px;background:var(--ink);color:#fff;font-weight:500;font-size:13.5px;transition:scale .15s ease-out}
      .s7 .open:active{scale:.96}
      .s7 .open[hidden]{display:none}`,
    html: () => `<div class="card7"><div class="row dim"><span>${lang === 'en' ? 'Site access' : 'Accès aux sites'}</span></div>
      <div class="row"><span>${esc(tr('row7'))}</span><span class="tg" style="flex:none"></span></div></div>
      <div class="live"><p class="state" id="state" role="status"></p><button class="open" id="open" type="button">${esc(tr('open'))}</button></div>${CURSOR}`,
    steps: [
      [0, () => { paintAccess(); mv(q('.tg'), 0.5, 0.5, { dx: -150, dy: 90 }); }],
      [80, () => mv(q('.tg'), 0.6, 0.6)],
      [650, () => { press(); on(q('.tg'), 'lit'); }],
      [950, () => on(callout(tr('c7'), ...pt(q('.tg'), 0.5, 1), { up: true, right: true, l: 18 }))],
    ],
  },
];

function setMode(i, instant) {
  const m = q('.modes'), th = m.querySelector('.th'), keys = m.querySelectorAll('[data-i]');
  keys.forEach((k, j) => k.classList.toggle('cur', j === i));
  const k = keys[i];
  if (instant) th.style.transition = 'none';
  th.style.width = k.offsetWidth + 'px'; th.style.transform = `translateX(${k.offsetLeft}px)`;
  if (instant) { void th.offsetWidth; th.style.transition = ''; }
}

function paintAccess() {
  const s = box && box.querySelector('#state'), b = box && box.querySelector('#open');
  if (s) { s.classList.toggle('ok', !!access); s.textContent = access ? tr('on') : tr('off'); }
  if (b) b.hidden = !!access;
  $('dots').lastElementChild?.classList.toggle('warn', access === false);
}
async function checkAccess() {
  try { access = await chrome.extension.isAllowedFileSchemeAccess(); } catch { access = null; }
  paintAccess();
}

// Joue la scène i dans la carte (ou l'affiche dans son état final si le mouvement est réduit).
function play(i) {
  stop();
  const sc = SCENES[i];
  stage.innerHTML = `<style>${sc.css}</style><button class="replay" type="button">${ic('replay')}${esc(tr('replay'))}</button>
    <div class="box"><div class="sc ${sc.cls || 's' + (i + 1)}"></div></div>`;
  box = stage.querySelector('.box');
  Object.assign(box.style, { position: 'absolute', left: '50%', top: '50%', width: '640px', height: '300px', margin: '-150px 0 0 -320px' });
  fit();
  box.firstElementChild.innerHTML = sc.html(); // .sc couvre la boîte : scène et légendes partagent le même repère
  stage.querySelector('.replay').addEventListener('click', () => play(cur));
  if (i === SCENES.length - 1) box.querySelector('#open').addEventListener('click', () => chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` }));
  if (RM) {
    box.classList.add('instant');
    sc.steps.forEach(([, fn]) => fn());
    void box.offsetWidth;
    box.classList.remove('instant');
    return;
  }
  const lead = 450; // après l'entrée de la carte
  sc.steps.forEach(([ms, fn]) => later(lead + ms, fn));
}

// ——— Navigation ———
const N = SCENES.length;
function render(i, dir = 1) {
  const prev = cur; cur = Math.max(0, Math.min(N - 1, i));
  $('num').textContent = String(cur + 1);
  $('kicker').textContent = tr('k')[cur];
  $('say').textContent = tr('s')[cur].replace('{key}', KEY ? ` (${KEY})` : '');
  [...$('dots').children].forEach((d, j) => { if (j === cur) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
  $('prev').disabled = cur === 0;
  const last = cur === N - 1;
  $('next').classList.toggle('go', last);
  $('next').innerHTML = last ? esc(tr('start')) : `${esc(tr('next'))}${ic('right')}`;
  $('skip').style.visibility = last ? 'hidden' : ''; // place gardée : Suivant / Commencer ne bouge pas
  // entrée : morceaux décalés (numéro et mot-clé, phrase, scène)
  for (const el of [$('copy'), stage]) { el.classList.remove('in', 'out'); void el.offsetWidth; el.classList.add('in'); }
  play(cur);
  if (prev !== cur || dir === 0) location.hash = cur === N - 1 ? 'access' : '';
}
function go(i) {
  if (i === cur || i < 0 || i >= N) return;
  if (RM) { render(i); return; }
  for (const el of [$('copy'), stage]) { el.classList.remove('in'); el.classList.add('out'); }
  stop();
  setTimeout(() => render(i, i > cur ? 1 : -1), 150);
}

function build() {
  document.documentElement.lang = lang;
  document.title = lang === 'en' ? 'Welcome to Gomme' : 'Bienvenue dans Gomme';
  $('skip').textContent = tr('skip');
  $('manifest').textContent = tr('manifest');
  $('ghLink').textContent = tr('ghLink');
  $('tagline').textContent = tr('tagline');
  $('prev').innerHTML = ic('left'); $('prev').setAttribute('aria-label', tr('prev'));
  $('dots').innerHTML = SCENES.map((_, j) => `<button type="button" aria-label="${esc(tr('step').replace('{n}', j + 1))}"></button>`).join('');
  [...$('dots').children].forEach((d, j) => d.addEventListener('click', () => go(j)));
}
$('prev').addEventListener('click', () => go(cur - 1));
// Commencer : retour au document d'où l'on vient (?tab=), édition active et panneau Revue ouvert.
// Le panneau latéral ne s'ouvre que dans le geste d'un clic : on l'ouvre ici, tout de suite, avant de fermer.
const FROM = new URLSearchParams(location.search);
function finish() {
  // Paramètre absent : get() renvoie null, et Number(null) vaut 0 (un vrai numéro d'onglet) : on vérifie sa présence.
  const num = (k) => (/^\d+$/.test(FROM.get(k) || '') ? Number(FROM.get(k)) : -1);
  const tab = num('tab'), win = num('win');
  if (Number.isInteger(tab) && tab >= 0) {
    // Accès aux fichiers toujours refusé : l'éditeur ne pourra pas démarrer, le panneau resterait vide.
    if (access !== false && Number.isInteger(win) && win >= 0 && chrome.sidePanel) chrome.sidePanel.open({ windowId: win }).catch(() => {});
    try { chrome.runtime.sendMessage({ type: 'lhe-start', tab }); } catch { /* extension rechargée */ }
  }
  setTimeout(() => window.close(), 150); // le message part avant la fermeture de l'onglet
}
$('next').addEventListener('click', () => { if (cur === N - 1) finish(); else go(cur + 1); });
$('skip').addEventListener('click', () => go(N - 1));
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') go(cur + 1);
  else if (e.key === 'ArrowLeft') go(cur - 1);
});
// En revenant sur l'onglet après avoir changé le réglage de Chrome.
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkAccess(); });
addEventListener('focus', checkAccess);

const start = () => {
  // Raccourci réel attribué par Chrome (vide s'il est déjà pris ailleurs) ; la scène et la phrase le reprennent.
  if (globalThis.LHE_SETTINGS && LHE_SETTINGS.actionKey) LHE_SETTINGS.actionKey().then((k) => { if (k !== null && k !== KEY) { KEY = k; render(cur, 0); } });
  build();
  // #access : dernière étape (autoriser l'accès) ; #review : la Revue (depuis le panneau Revue vide).
  cur = location.hash === '#access' ? N - 1 : location.hash === '#review' ? 2 : 0;
  render(cur, 0);
  checkAccess();
};
if (globalThis.LHE_SETTINGS) {
  globalThis.LHE_SETTINGS.store.get('lhe-settings').then((o) => {
    lang = globalThis.LHE_SETTINGS.normalize(o && o['lhe-settings']).lang; // choisie, sinon celle du navigateur
    start();
  }, start);
} else start();

// Page de réglages : nom, langue, apparence, actions de la barre de sélection.
// Chaque changement est enregistré aussitôt ; les pages ouvertes l'appliquent (la langue au prochain chargement).
const { ENGINES, AI, ACTIONS, DEFAULTS, ZOOM, normalize, pseudoFor, promptsOf, SHORTCUTS, shortcutKeys, KEY } = globalThis.LHE_SETTINGS;
const AUTHOR = 'lhe-author', AUTHOR_ID = 'lhe-author-id';

const T = {
  fr: {
    filesH: 'Fichiers locaux', accOkHint: 'Gomme peut éditer les fichiers .html de votre ordinateur.', accOn: 'Accès autorisé', accOff: 'Accès non autorisé', accOpen: 'Ouvrir la page de Gomme dans Chrome', shotIncog: 'Autoriser en mode navigation privée', shotFiles: 'Autoriser l’accès aux URL de fichier', shotHere: 'Activez ici',
    accHint: 'Pour éditer les fichiers .html de votre ordinateur, activez « Autoriser l’accès aux URL de fichier » sur la page de Gomme dans Chrome. Chrome ne laisse aucune extension le faire elle-même.',
    title: 'Gomme', tagline: 'Éditez, comparez, commentez. À plusieurs, sur n’importe quel HTML.', nameH: 'Nom', langH: 'Langue', lookH: 'Apparence', actionsH: 'Barre de sélection',
    nameHint: 'Affiché sur vos versions et commentaires. Laissé vide, vous signez avec la ville affichée, tirée au hasard pour vous.',
    theme: 'Thème', auto: 'Auto', light: 'Clair', dark: 'Sombre', size: 'Taille', example: 'Exemple',
    sound: 'Sons', soundOn: 'Activés', soundOff: 'Coupés', soundHint: 'De petits clics quand vous changez de mode, ouvrez le menu Exporter, exportez ou enregistrez avec ⌘S.',
    actionsHint: 'Glissez par la poignée pour réordonner, ou pour ranger une action dans Plus (⋯) et l’en sortir. Au clavier, sur la poignée : ⌥↑ ⌥↓, et ⌥→ ⌥← pour entrer dans Plus ou en sortir. Les actions désactivées n’apparaissent plus.',
    moreEmpty: 'Glissez des actions ici',
    tour: 'Revoir la présentation', reset: 'Rétablir les réglages par défaut', saved: 'Enregistré', resetDone: 'Réglages par défaut rétablis',
    autosave: 'Enregistrement automatique', savedAt: 'Enregistré à {time}',
    noKey: 'aucun pour l’instant', shortcutsH: 'Raccourcis', chromeKeyHint: 'Le raccourci qui active Gomme ({key}) se change dans Chrome :', chromeKeys: 'raccourcis des extensions',
    langNote: 'Langue appliquée au prochain chargement des pages ouvertes.',
    engine: 'Moteur', url: 'Adresse', urlHint: 'Utilisez *** à la place du texte recherché.',
    assistant: 'Assistant', prompts: 'Consignes', promptsHint: 'Une consigne par ligne. La consigne puis le texte sélectionné sont envoyés à l’assistant, dans un nouvel onglet.',
    aiUrlHint: 'Utilisez *** à la place de la demande (consigne + texte).', aiPasteHint: 'Gemini n’accepte pas de texte dans l’adresse : Gomme copie la demande, ouvre Gemini, et vous collez (⌘V).',
    aiWarn: 'Le texte sélectionné est envoyé à l’assistant choisi : sur un document client, utilisez un outil autorisé par votre entreprise.',
    settings: 'Réglages', move: 'Déplacer',
    tabGeneral: 'Général', tabAuthor: 'Auteur', previewL: 'Aperçu', actionsL: 'Actions', chromeL: 'Activer Gomme',
  },
  en: {
    filesH: 'Local files', accOkHint: 'Gomme can edit .html files on your computer.', accOn: 'Access allowed', accOff: 'Access not allowed', accOpen: 'Open Gomme’s page in Chrome', shotIncog: 'Allow in Incognito', shotFiles: 'Allow access to file URLs', shotHere: 'Turn on here',
    accHint: 'To edit .html files on your computer, turn on “Allow access to file URLs” on Gomme’s page in Chrome. Chrome doesn’t let an extension do this itself.',
    title: 'Gomme', tagline: 'Edit, compare, comment. Together, on any HTML.', nameH: 'Name', langH: 'Language', lookH: 'Appearance', actionsH: 'Selection bar',
    nameHint: 'Shown on your versions and comments. Left empty, you sign with the city shown, drawn at random for you.',
    theme: 'Theme', auto: 'Auto', light: 'Light', dark: 'Dark', size: 'Size', example: 'Example',
    sound: 'Sounds', soundOn: 'On', soundOff: 'Off', soundHint: 'Small clicks when you switch modes, open the Export menu, export, or save with ⌘S.',
    actionsHint: 'Drag by the handle to reorder, or to move an action into More (⋯) and back out. With the keyboard, on the handle: ⌥↑ ⌥↓, and ⌥→ ⌥← to move into or out of More. Disabled actions no longer appear.',
    moreEmpty: 'Drag actions here',
    tour: 'Replay the tour', reset: 'Restore default settings', saved: 'Saved', resetDone: 'Default settings restored',
    autosave: 'Saved automatically', savedAt: 'Saved at {time}',
    noKey: 'none yet', shortcutsH: 'Shortcuts', chromeKeyHint: 'The shortcut that turns Gomme on ({key}) is changed in Chrome:', chromeKeys: 'extension shortcuts',
    langNote: 'Language applies the next time open pages are loaded.',
    engine: 'Engine', url: 'URL', urlHint: 'Use *** in place of the search text.',
    assistant: 'Assistant', prompts: 'Prompts', promptsHint: 'One prompt per line. The prompt, then the selected text, are sent to the assistant in a new tab.',
    aiUrlHint: 'Use *** in place of the request (prompt + text).', aiPasteHint: 'Gemini doesn’t accept text in its URL: Gomme copies the request, opens Gemini, and you paste (⌘V).',
    aiWarn: 'The selected text is sent to the chosen assistant: on client documents, use a tool your company allows.',
    settings: 'Settings', move: 'Move',
    tabGeneral: 'General', tabAuthor: 'Author', previewL: 'Preview', actionsL: 'Actions', chromeL: 'Turn Gomme on',
  },
};

// Icônes : Remix Icon v4.9.1 (remixicon.com, Remix Icon License 1.0), les mêmes que dans la barre de sélection.
const ri = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
const GLYPH = {
  search: ri('<path d="M18.031 16.6168L22.3137 20.8995L20.8995 22.3137L16.6168 18.031C15.0769 19.263 13.124 20 11 20C6.032 20 2 15.968 2 11C2 6.032 6.032 2 11 2C15.968 2 20 6.032 20 11C20 13.124 19.263 15.0769 18.031 16.6168ZM16.0247 15.8748C17.2475 14.6146 18 12.8956 18 11C18 7.1325 14.8675 4 11 4C7.1325 4 4 7.1325 4 11C4 14.8675 7.1325 18 11 18C12.8956 18 14.6146 17.2475 15.8748 16.0247L16.0247 15.8748Z"/>'),
  comment: ri('<path d="M7.29117 20.8242L2 22L3.17581 16.7088C2.42544 15.3056 2 13.7025 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C10.2975 22 8.6944 21.5746 7.29117 20.8242ZM7.58075 18.711L8.23428 19.0605C9.38248 19.6745 10.6655 20 12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 13.3345 4.32549 14.6175 4.93949 15.7657L5.28896 16.4192L4.63416 19.3658L7.58075 18.711Z"/>'),
  cut: ri('<path d="M10 5.9967C10 6.7292 9.80311 7.41571 9.45936 8.0062L12 10.5825L18.7279 3.85457C19.509 3.07352 20.7753 3.07352 21.5563 3.85457L9.44618 15.9647C9.79807 16.5603 10 17.2549 10 17.9967C10 20.2058 8.20914 21.9967 6 21.9967C3.79086 21.9967 2 20.2058 2 17.9967C2 15.7876 3.79086 13.9967 6 13.9967C6.74181 13.9967 7.43645 14.1986 8.03197 14.5505L10.5858 11.9967L8.03197 9.44289C7.43645 9.79478 6.74181 9.9967 6 9.9967C3.79086 9.9967 2 8.20584 2 5.9967C2 3.78756 3.79086 1.9967 6 1.9967C8.20914 1.9967 10 3.78756 10 5.9967ZM8 5.9967C8 4.89213 7.10457 3.9967 6 3.9967C4.89543 3.9967 4 4.89213 4 5.9967C4 7.10127 4.89543 7.9967 6 7.9967C7.10457 7.9967 8 7.10127 8 5.9967ZM21.5563 20.1388C20.7753 20.9199 19.509 20.9199 18.7279 20.1388L13.4113 14.8222L14.8255 13.408L21.5563 20.1388ZM16 10.9967H18V12.9967H16V10.9967ZM20 10.9967H22V12.9967H20V10.9967ZM6 10.9967H8V12.9967H6V10.9967ZM2 10.9967H4V12.9967H2V10.9967ZM6 19.9967C7.10457 19.9967 8 19.1013 8 17.9967C8 16.8921 7.10457 15.9967 6 15.9967C4.89543 15.9967 4 16.8921 4 17.9967C4 19.1013 4.89543 19.9967 6 19.9967Z"/>'),
  copy: ri('<path d="M6.9998 6V3C6.9998 2.44772 7.44752 2 7.9998 2H19.9998C20.5521 2 20.9998 2.44772 20.9998 3V17C20.9998 17.5523 20.5521 18 19.9998 18H16.9998V20.9991C16.9998 21.5519 16.5499 22 15.993 22H4.00666C3.45059 22 3 21.5554 3 20.9991L3.0026 7.00087C3.0027 6.44811 3.45264 6 4.00942 6H6.9998ZM5.00242 8L5.00019 20H14.9998V8H5.00242ZM8.9998 6H16.9998V16H18.9998V4H8.9998V6Z"/>'),
  paste: ri('<path d="M7 4V2H17V4H20.0066C20.5552 4 21 4.44495 21 4.9934V21.0066C21 21.5552 20.5551 22 20.0066 22H3.9934C3.44476 22 3 21.5551 3 21.0066V4.9934C3 4.44476 3.44495 4 3.9934 4H7ZM7 6H5V20H19V6H17V8H7V6ZM9 4V6H15V4H9Z"/>'),
  bold: ri('<path d="M8 11H12.5C13.8807 11 15 9.88071 15 8.5C15 7.11929 13.8807 6 12.5 6H8V11ZM18 15.5C18 17.9853 15.9853 20 13.5 20H6V4H12.5C14.9853 4 17 6.01472 17 8.5C17 9.70431 16.5269 10.7981 15.7564 11.6058C17.0979 12.3847 18 13.837 18 15.5ZM8 13V18H13.5C14.8807 18 16 16.8807 16 15.5C16 14.1193 14.8807 13 13.5 13H8Z"/>'),
  italic: ri('<path d="M15 20H7V18H9.92661L12.0425 6H9V4H17V6H14.0734L11.9575 18H15V20Z"/>'),
  underline: ri('<path d="M8 3V12C8 14.2091 9.79086 16 12 16C14.2091 16 16 14.2091 16 12V3H18V12C18 15.3137 15.3137 18 12 18C8.68629 18 6 15.3137 6 12V3H8ZM4 20H20V22H4V20Z"/>'),
  mark: ri('<path d="M15.2427 4.5115L8.50547 11.2487L7.79836 13.37L6.7574 14.411L9.58583 17.2394L10.6268 16.1985L12.7481 15.4914L19.4853 8.75414L15.2427 4.5115ZM21.6066 8.04704C21.9972 8.43756 21.9972 9.07073 21.6066 9.46125L13.8285 17.2394L11.7071 17.9465L10.2929 19.3607C9.90241 19.7513 9.26925 19.7513 8.87872 19.3607L4.63608 15.1181C4.24556 14.7276 4.24556 14.0944 4.63608 13.7039L6.0503 12.2897L6.7574 10.1684L14.5356 2.39018C14.9261 1.99966 15.5593 1.99966 15.9498 2.39018L21.6066 8.04704ZM15.2427 7.33993L16.6569 8.75414L11.7071 13.7039L10.2929 12.2897L15.2427 7.33993ZM4.28253 16.8859L7.11096 19.7143L5.69674 21.1285L1.4541 19.7143L4.28253 16.8859Z"/>'),
  link: ri('<path d="M18.3638 15.5355L16.9496 14.1213L18.3638 12.7071C20.3164 10.7545 20.3164 7.58866 18.3638 5.63604C16.4112 3.68341 13.2453 3.68341 11.2927 5.63604L9.87849 7.05025L8.46428 5.63604L9.87849 4.22182C12.6122 1.48815 17.0443 1.48815 19.778 4.22182C22.5117 6.95549 22.5117 11.3876 19.778 14.1213L18.3638 15.5355ZM15.5353 18.364L14.1211 19.7782C11.3875 22.5118 6.95531 22.5118 4.22164 19.7782C1.48797 17.0445 1.48797 12.6123 4.22164 9.87868L5.63585 8.46446L7.05007 9.87868L5.63585 11.2929C3.68323 13.2455 3.68323 16.4113 5.63585 18.364C7.58847 20.3166 10.7543 20.3166 12.7069 18.364L14.1211 16.9497L15.5353 18.364ZM14.8282 7.75736L16.2425 9.17157L9.17139 16.2426L7.75717 14.8284L14.8282 7.75736Z"/>'),
  case: ri('<path d="M11.246 15H4.75416L2.75416 20H0.600098L7.0001 4H9.0001L15.4001 20H13.246L11.246 15ZM10.446 13L8.0001 6.88516L5.55416 13H10.446ZM21.0001 12.5351V12H23.0001V20H21.0001V19.4649C20.4118 19.8052 19.7287 20 19.0001 20C16.791 20 15.0001 18.2091 15.0001 16C15.0001 13.7909 16.791 12 19.0001 12C19.7287 12 20.4118 12.1948 21.0001 12.5351ZM19.0001 18C20.1047 18 21.0001 17.1046 21.0001 16C21.0001 14.8954 20.1047 14 19.0001 14C17.8955 14 17.0001 14.8954 17.0001 16C17.0001 17.1046 17.8955 18 19.0001 18Z"/>'),
  quotes: ri('<path d="M4.58341 17.3211C3.55316 16.2274 3 15 3 13.0103C3 9.51086 5.45651 6.37366 9.03059 4.82318L9.92328 6.20079C6.58804 8.00539 5.93618 10.346 5.67564 11.822C6.21263 11.5443 6.91558 11.4466 7.60471 11.5105C9.40908 11.6778 10.8312 13.159 10.8312 15C10.8312 16.933 9.26416 18.5 7.33116 18.5C6.2581 18.5 5.23196 18.0095 4.58341 17.3211ZM14.5834 17.3211C13.5532 16.2274 13 15 13 13.0103C13 9.51086 15.4565 6.37366 19.0306 4.82318L19.9233 6.20079C16.588 8.00539 15.9362 10.346 15.6756 11.822C16.2126 11.5443 16.9156 11.4466 17.6047 11.5105C19.4091 11.6778 20.8312 13.159 20.8312 15C20.8312 16.933 19.2642 18.5 17.3312 18.5C16.2581 18.5 15.232 18.0095 14.5834 17.3211Z"/>'),
  heading: ri('<path d="M17 11V4H19V21H17V13H7V21H5V4H7V11H17Z"/>'),
  ai: ri('<path d="M17.0007 1.20825 18.3195 3.68108 20.7923 4.99992 18.3195 6.31876 17.0007 8.79159 15.6818 6.31876 13.209 4.99992 15.6818 3.68108 17.0007 1.20825ZM10.6673 9.33325 15.6673 11.9999 10.6673 14.6666 8.00065 19.6666 5.33398 14.6666.333984 11.9999 5.33398 9.33325 8.00065 4.33325 10.6673 9.33325ZM11.4173 11.9999 9.18905 10.8115 8.00065 8.58325 6.81224 10.8115 4.58398 11.9999 6.81224 13.1883 8.00065 15.4166 9.18905 13.1883 11.4173 11.9999ZM19.6673 16.3333 18.0007 13.2083 16.334 16.3333 13.209 17.9999 16.334 19.6666 18.0007 22.7916 19.6673 19.6666 22.7923 17.9999 19.6673 16.3333Z"/>'),
  more: ri('<path d="M4.5 10.5C3.675 10.5 3 11.175 3 12C3 12.825 3.675 13.5 4.5 13.5C5.325 13.5 6 12.825 6 12C6 11.175 5.325 10.5 4.5 10.5ZM19.5 10.5C18.675 10.5 18 11.175 18 12C18 12.825 18.675 13.5 19.5 13.5C20.325 13.5 21 12.825 21 12C21 11.175 20.325 10.5 19.5 10.5ZM12 10.5C11.175 10.5 10.5 11.175 10.5 12C10.5 12.825 11.175 13.5 12 13.5C12.825 13.5 13.5 12.825 13.5 12C13.5 11.175 12.825 10.5 12 10.5Z"/>'),
  plain: ri('<path d="M12.6512 14.0654L11.6047 20H9.57389L10.9247 12.339L3.51465 4.92892L4.92886 3.51471L20.4852 19.0711L19.071 20.4853L12.6512 14.0654ZM11.7727 7.53009L12.0425 5.99999H10.2426L8.24257 3.99999H19.9999V5.99999H14.0733L13.4991 9.25652L11.7727 7.53009Z"/>'),
  pastePlain: ri('<path d="M21 8V20.9932C21 21.5501 20.5552 22 20.0066 22H3.9934C3.44495 22 3 21.556 3 21.0082V2.9918C3 2.45531 3.4487 2 4.00221 2H14.9968L21 8ZM19 9H14V4H5V20H19V9ZM8 7H11V9H8V7ZM8 11H16V13H8V11ZM8 15H16V17H8V15Z"/>'),
  despace: ri('<path d="M7 17H17V14.5L20.5 18L17 21.5V19H7V21.5L3.5 18L7 14.5V17ZM13 6V15H11V6H5V4H19V6H13Z"/>'),
  del: ri('<path d="M17 6H22V8H20V21C20 21.5523 19.5523 22 19 22H5C4.44772 22 4 21.5523 4 21V8H2V6H7V3C7 2.44772 7.44772 2 8 2H16C16.5523 2 17 2.44772 17 3V6ZM18 8H6V20H18V8ZM9 11H11V17H9V11ZM13 11H15V17H13V11ZM9 4V6H15V4H9Z"/>'),
};
const COG = ri('<path d="M3.33946 17.0002C2.90721 16.2515 2.58277 15.4702 2.36133 14.6741C3.3338 14.1779 3.99972 13.1668 3.99972 12.0002C3.99972 10.8345 3.3348 9.824 2.36353 9.32741C2.81025 7.71651 3.65857 6.21627 4.86474 4.99001C5.7807 5.58416 6.98935 5.65534 7.99972 5.072C9.01009 4.48866 9.55277 3.40635 9.4962 2.31604C11.1613 1.8846 12.8847 1.90004 14.5031 2.31862C14.4475 3.40806 14.9901 4.48912 15.9997 5.072C17.0101 5.65532 18.2187 5.58416 19.1346 4.99007C19.7133 5.57986 20.2277 6.25151 20.66 7.00021C21.0922 7.7489 21.4167 8.53025 21.6381 9.32628C20.6656 9.82247 19.9997 10.8336 19.9997 12.0002C19.9997 13.166 20.6646 14.1764 21.6359 14.673C21.1892 16.2839 20.3409 17.7841 19.1347 19.0104C18.2187 18.4163 17.0101 18.3451 15.9997 18.9284C14.9893 19.5117 14.4467 20.5941 14.5032 21.6844C12.8382 22.1158 11.1148 22.1004 9.49633 21.6818C9.55191 20.5923 9.00929 19.5113 7.99972 18.9284C6.98938 18.3451 5.78079 18.4162 4.86484 19.0103C4.28617 18.4205 3.77172 17.7489 3.33946 17.0002ZM8.99972 17.1964C10.0911 17.8265 10.8749 18.8227 11.2503 19.9659C11.7486 20.0133 12.2502 20.014 12.7486 19.9675C13.1238 18.8237 13.9078 17.8268 14.9997 17.1964C16.0916 16.5659 17.347 16.3855 18.5252 16.6324C18.8146 16.224 19.0648 15.7892 19.2729 15.334C18.4706 14.4373 17.9997 13.2604 17.9997 12.0002C17.9997 10.74 18.4706 9.5632 19.2729 8.6665C19.1688 8.4405 19.0538 8.21822 18.9279 8.00021C18.802 7.78219 18.667 7.57148 18.5233 7.36842C17.3457 7.61476 16.0911 7.43414 14.9997 6.80405C13.9083 6.17395 13.1246 5.17768 12.7491 4.03455C12.2509 3.98714 11.7492 3.98646 11.2509 4.03292C10.8756 5.17671 10.0916 6.17364 8.99972 6.80405C7.9078 7.43447 6.65245 7.61494 5.47428 7.36803C5.18485 7.77641 4.93463 8.21117 4.72656 8.66637C5.52881 9.56311 5.99972 10.74 5.99972 12.0002C5.99972 13.2604 5.52883 14.4372 4.72656 15.3339C4.83067 15.5599 4.94564 15.7822 5.07152 16.0002C5.19739 16.2182 5.3324 16.4289 5.47612 16.632C6.65377 16.3857 7.90838 16.5663 8.99972 17.1964ZM11.9997 15.0002C10.3429 15.0002 8.99972 13.6571 8.99972 12.0002C8.99972 10.3434 10.3429 9.00021 11.9997 9.00021C13.6566 9.00021 14.9997 10.3434 14.9997 12.0002C14.9997 13.6571 13.6566 15.0002 11.9997 15.0002ZM11.9997 13.0002C12.552 13.0002 12.9997 12.5525 12.9997 12.0002C12.9997 11.4479 12.552 11.0002 11.9997 11.0002C11.4474 11.0002 10.9997 11.4479 10.9997 12.0002C10.9997 12.5525 11.4474 13.0002 11.9997 13.0002Z"/>');
const SIZES = ['s', 'm', 'l'];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let S = normalize(null), author = '', authorId = '', openCfg = null;
const t = (k) => T[S.lang][k];
const label = (a) => a[S.lang];
const engineLabel = (k) => (typeof ENGINES[k].label === 'string' ? ENGINES[k].label : ENGINES[k].label[S.lang]);

let statusTimer = 0;
// Statut toujours visible en haut à droite : le message du moment, puis l'heure du dernier enregistrement.
let savedAt = null;
const restStatus = () => { $('status').textContent = savedAt ? t('savedAt').replace('{time}', savedAt.toLocaleTimeString(S.lang === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' })) : t('autosave'); };
const status = (msg) => { savedAt = new Date(); $('status').textContent = msg; clearTimeout(statusTimer); statusTimer = setTimeout(restStatus, 2500); };
const { store } = globalThis.LHE_SETTINGS;
const save = (msg = t('saved')) => { store.set({ [KEY]: S }); status(msg); };

function renderShortcuts() {
  // Une ligne par section : son titre dans la colonne des libellés, ses raccourcis à droite.
  $('shortcuts').innerHTML = SHORTCUTS.map((sec) => `<div class="f"><span class="l">${esc(sec[S.lang])}</span><div class="c">`
    + sec.items.map((it) => `<div class="k"><span>${esc(it[S.lang])}</span><kbd>${esc(shortcutKeys(it.keys, S.lang))}</kbd></div>`).join('')
    + '</div></div>').join('');
  $('chromeKeyHint').textContent = t('chromeKeyHint').replace('{key}', actionKeyNow || (actionKeyNow === '' ? t('noKey') : globalThis.LHE_SETTINGS.ACTION_KEY_DEFAULT));
}

function renderStatic() {
  document.documentElement.lang = S.lang;
  document.title = S.lang === 'en' ? 'Gomme settings' : 'Réglages de Gomme';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  paintAccess();
  $('name').placeholder = pseudoFor(authorId);
  for (const g of ['lang', 'theme', 'sound']) $(g).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === S[g])));
  $('size').value = String(SIZES.indexOf(S.size));
  $('size').setAttribute('aria-label', t('size'));
}

function renderPreview() {
  // Barre telle qu'elle apparaîtra : actions actives, et ⋯ si Plus contient au moins une action active.
  const moreOn = S.more.some((a) => a.on);
  const on = S.actions.filter((a) => a.on && (a.id !== 'more' || moreOn));
  $('pop').innerHTML = on.map((a) => {
    const def = ACTIONS.find((x) => x.id === a.id);
    const text = GLYPH[a.id]; // comme dans la barre : icône seule
    return `<span>${text}</span>`;
  }).join('');
  $('pop').style.transform = `scale(${ZOOM[S.size]})`;
  $('preview').style.paddingTop = `${22 + 32 * (ZOOM[S.size] - 1)}px`;
  const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  $('preview').classList.toggle('dark', dark);
}

// Une ligne d'action. Plus affiche dessous ses actions, que l'on glisse dedans ou dehors.
function actionRow(a, list) {
  const def = ACTIONS.find((x) => x.id === a.id);
  const name = esc(label(def));
  let h = `<li data-id="${a.id}" data-list="${list}" class="${a.on ? '' : 'off'}${def.group ? ' group' : ''}"><div class="act">
    <button type="button" class="handle" title="${esc(t('move'))}" aria-label="${esc(t('move'))} ${name}">⋮⋮</button>
    <span class="glyph">${GLYPH[a.id] || ''}</span><span class="name">${name}</span>`;
  if (def.cog) h += `<button type="button" class="cog" data-cog="${a.id}" title="${esc(t('settings'))}" aria-expanded="${openCfg === a.id}">${COG}</button>`;
  h += `<label class="switch"><input type="checkbox" data-on="${a.id}" ${a.on ? 'checked' : ''} aria-label="${name}"><i></i></label></div>`;
  if (def.cog && openCfg === a.id) h += a.id === 'ai' ? aiCfg() : searchCfg();
  if (def.group) {
    h += `<ul class="children" data-list="more">${S.more.map((c) => actionRow(c, 'more')).join('')
      || `<li class="empty" data-list="more">${esc(t('moreEmpty'))}</li>`}</ul>`;
  }
  return h + '</li>';
}
function renderActions() {
  $('actions').innerHTML = S.actions.map((a) => actionRow(a, 'bar')).join('');
}

function searchCfg() {
  const e = S.search.engine;
  const opts = Object.keys(ENGINES).map((k) => `<option value="${k}" ${k === e ? 'selected' : ''}>${esc(engineLabel(k))}</option>`).join('');
  const url = e === 'custom' ? S.search.url : ENGINES[e].url;
  return `<div class="cfg">
    <div class="row"><label for="engine">${esc(t('engine'))}</label><select id="engine">${opts}</select></div>
    <div class="row"><label for="url">${esc(t('url'))}</label><input type="url" id="url" value="${esc(url)}" placeholder="https://example.com/search?q=***" ${e === 'custom' ? '' : 'disabled'}></div>
    <p class="hint">${esc(t('urlHint'))}</p></div>`;
}

const aiLabel = (k) => (typeof AI[k].label === 'string' ? AI[k].label : AI[k].label[S.lang]);
function aiCfg() {
  const e = S.ai.engine;
  const opts = Object.keys(AI).map((k) => `<option value="${k}" ${k === e ? 'selected' : ''}>${esc(aiLabel(k))}</option>`).join('');
  const url = e === 'custom' ? S.ai.url : AI[e].url;
  const hint = AI[e].paste ? t('aiPasteHint') : t('aiUrlHint');
  return `<div class="cfg">
    <div class="row"><label for="aiEngine">${esc(t('assistant'))}</label><select id="aiEngine">${opts}</select></div>
    <div class="row"><label for="aiUrl">${esc(t('url'))}</label><input type="url" id="aiUrl" value="${esc(url)}" placeholder="https://example.com/chat?q=***" ${e === 'custom' ? '' : 'disabled'}></div>
    <p class="hint">${esc(hint)}</p>
    <div class="row" style="align-items:flex-start"><label for="aiPrompts" style="padding-top:6px">${esc(t('prompts'))}</label><textarea id="aiPrompts" rows="5">${esc(promptsOf(S).join('\n'))}</textarea></div>
    <p class="hint">${esc(t('promptsHint'))}</p>
    <p class="hint">⚠︎ ${esc(t('aiWarn'))}</p></div>`;
}

const renderAll = () => { renderStatic(); renderShortcuts(); renderPreview(); renderActions(); if (!$('status').textContent || !statusTimer) restStatus(); };
// Raccourci réel (Chrome peut ne pas l'avoir attribué s'il est déjà pris) : relu à l'ouverture et au retour sur l'onglet.
var actionKeyNow = null; // var : lu par renderStatic, qui peut tourner avant cette ligne
const readActionKey = () => globalThis.LHE_SETTINGS.actionKey().then((k) => { actionKeyNow = k; renderStatic(); });
readActionKey();
document.addEventListener('visibilitychange', () => { if (!document.hidden) readActionKey(); });
$('chromeKeys').addEventListener('click', () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
// Arrivée ciblée (⌘/ dans l'éditeur → section Raccourcis) : la cible passe par storage.session.
// Onglets : Général, Barre de sélection, Auteur, Raccourcis. Le dernier ouvert est retenu pour la session.
const TABS = ['general', 'bar', 'author', 'raccourcis'];
function showTab(tab) {
  if (!TABS.includes(tab)) tab = 'general';
  document.querySelectorAll('.tabs [data-tab]').forEach((b) => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  document.querySelectorAll('.pane').forEach((p) => { p.hidden = p.dataset.pane !== tab; });
  try { sessionStorage.setItem('lhe-tab', tab); } catch { /* stockage indisponible */ }
}
document.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
document.querySelector('.tabs').addEventListener('keydown', (e) => {
  if (!/^Arrow(Left|Right)$/.test(e.key)) return;
  const cur = TABS.indexOf(document.querySelector('.tabs [aria-selected="true"]').dataset.tab);
  const next = TABS[(cur + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
  showTab(next);
  document.querySelector(`.tabs [data-tab="${next}"]`).focus();
});
let startTab = 'general';
try { startTab = sessionStorage.getItem('lhe-tab') || 'general'; } catch { /* idem */ }
showTab(startTab);
// Arrivée ciblée (⌘/ dans l'éditeur → Raccourcis) : on ouvre l'onglet qui contient la cible.
const goTo = (id) => {
  const el = id && document.getElementById(id);
  if (!el) return;
  const pane = el.closest('.pane');
  if (pane) showTab(pane.dataset.pane);
  scrollTo(0, 0);
  el.classList.add('goto');
  setTimeout(() => el.classList.remove('goto'), 1600);
};
const takeGoto = () => { try { chrome.storage.session.get('lhe-goto', (o) => { if (o && o['lhe-goto']) { goTo(o['lhe-goto']); chrome.storage.session.remove('lhe-goto'); } }); } catch { /* pas de storage.session */ } };
try { chrome.storage.onChanged.addListener((ch, area) => { if (area === 'session' && ch['lhe-goto'] && ch['lhe-goto'].newValue) takeGoto(); }); } catch { /* idem */ }
if (location.hash) setTimeout(() => goTo(location.hash.slice(1)), 50);

// --- événements ---------------------------------------------------------------------------
$('name').addEventListener('input', () => {
  author = $('name').value.trim().slice(0, 40);
  store.set({ [AUTHOR]: author });
  status(t('saved'));
});
for (const g of ['lang', 'theme', 'sound']) {
  $(g).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || S[g] === b.dataset.v) return;
    S[g] = b.dataset.v;
    renderAll();
    save(g === 'lang' ? t('langNote') : t('saved'));
  });
}
$('size').addEventListener('input', () => { S.size = SIZES[+$('size').value] || 'm'; renderPreview(); save(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', renderPreview);

$('actions').addEventListener('change', (e) => {
  const id = e.target.dataset.on;
  if (id) {
    where(id).item.on = e.target.checked;
    e.target.closest('li').classList.toggle('off', !e.target.checked);
    renderPreview();
    save();
    return;
  }
  if (e.target.id === 'aiEngine') {
    S.ai.engine = e.target.value;
    renderActions();
    save();
    if (S.ai.engine === 'custom') $('aiUrl').focus();
    return;
  }
  if (e.target.id === 'engine') {
    S.search.engine = e.target.value;
    renderActions();
    save();
    if (S.search.engine === 'custom') $('url').focus();
  }
});
$('actions').addEventListener('input', (e) => {
  if (e.target.id === 'url' && S.search.engine === 'custom') { S.search.url = e.target.value.trim(); save(); }
  if (e.target.id === 'aiUrl' && S.ai.engine === 'custom') { S.ai.url = e.target.value.trim(); save(); }
  if (e.target.id === 'aiPrompts') { const list = e.target.value.split('\n').map((x) => x.trim()).filter(Boolean); S.ai.prompts = list.length ? list.slice(0, 12) : null; renderPreview(); save(); }
});
$('actions').addEventListener('click', (e) => {
  const cog = e.target.closest('[data-cog]');
  if (cog) { openCfg = openCfg === cog.dataset.cog ? null : cog.dataset.cog; renderActions(); }
});

// Réordonner : glisser par la poignée, d'une liste à l'autre (barre ↔ Plus).
// Clavier sur la poignée : ⌥↑ ⌥↓ dans la liste, ⌥→ range dans Plus, ⌥← ressort dans la barre.
const lists = { bar: () => S.actions, more: () => S.more };
const where = (id) => {
  for (const name of ['bar', 'more']) {
    const i = lists[name]().findIndex((a) => a.id === id);
    if (i >= 0) return { name, i, item: lists[name]()[i] };
  }
  return null;
};
const moveTo = (id, name, to) => {
  if (id === 'more' && name === 'more') return false; // Plus ne se range pas dans lui-même
  const from = where(id);
  if (!from) return false;
  const dest = lists[name]();
  if (from.name === name && from.i < to) to--;
  if (from.name === name && from.i === to) return false;
  const [a] = lists[from.name]().splice(from.i, 1);
  dest.splice(Math.max(0, Math.min(to, dest.length)), 0, a);
  renderActions();
  renderPreview();
  save();
  return true;
};
const focusHandle = (id) => $('actions').querySelector(`li[data-id="${id}"] .handle`)?.focus();
$('actions').addEventListener('keydown', (e) => {
  if (!e.target.classList.contains('handle') || !e.altKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
  e.preventDefault();
  const id = e.target.closest('li').dataset.id;
  const w = where(id);
  let ok = false;
  if (e.key === 'ArrowUp') ok = moveTo(id, w.name, w.i - 1);
  else if (e.key === 'ArrowDown') ok = moveTo(id, w.name, w.i + 2);
  else if (e.key === 'ArrowRight' && w.name === 'bar') ok = moveTo(id, 'more', S.more.length);
  else if (e.key === 'ArrowLeft' && w.name === 'more') ok = moveTo(id, 'bar', S.actions.findIndex((a) => a.id === 'more'));
  if (ok) focusHandle(id);
});
let dragId = null;
$('actions').addEventListener('mousedown', (e) => {
  $('actions').querySelectorAll('li[draggable="true"]').forEach((x) => { x.draggable = false; });
  const li = e.target.closest('.handle') && e.target.closest('li');
  if (li) li.draggable = true;
});
$('actions').addEventListener('dragstart', (e) => {
  const li = e.target.closest('li[data-id]');
  if (!li) return;
  dragId = li.dataset.id;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', dragId);
  requestAnimationFrame(() => li.classList.add('dragging'));
});
const clearOver = () => $('actions').querySelectorAll('.over-top,.over-bottom,.over-into').forEach((x) => x.classList.remove('over-top', 'over-bottom', 'over-into'));
// Cible du dépôt : { name, index, el, cls } d'après la ligne survolée.
const dropTarget = (e) => {
  const li = e.target.closest('li');
  if (!li || !dragId) return null;
  if (li.classList.contains('empty')) return dragId === 'more' ? null : { name: 'more', index: 0, el: li, cls: 'over-into' };
  // Sur la zone des enfants de Plus, hors d'une ligne : à la fin de Plus.
  if (li.classList.contains('group') && e.target.closest('.children') && !e.target.closest('.children li')) {
    return dragId === 'more' ? null : { name: 'more', index: S.more.length, el: li.querySelector('.children'), cls: 'over-into' };
  }
  const name = li.dataset.list;
  if (dragId === 'more' && name === 'more') return null;
  const r = (li.querySelector(':scope > .act') || li).getBoundingClientRect();
  const below = e.clientY >= r.top + r.height / 2;
  const i = lists[name]().findIndex((a) => a.id === li.dataset.id);
  return { name, index: i + (below ? 1 : 0), el: li, cls: below ? 'over-bottom' : 'over-top' };
};
$('actions').addEventListener('dragover', (e) => {
  const tg = dropTarget(e);
  clearOver();
  if (!tg) return;
  e.preventDefault();
  tg.el.classList.add(tg.cls);
});
$('actions').addEventListener('drop', (e) => {
  const tg = dropTarget(e);
  clearOver();
  if (!tg) return;
  e.preventDefault();
  moveTo(dragId, tg.name, tg.index);
});
$('actions').addEventListener('dragend', () => { dragId = null; clearOver(); $('actions').querySelectorAll('.dragging').forEach((x) => x.classList.remove('dragging')); });

// Présentation (carrousel du premier lancement), rouverte à la demande.
// Accès aux fichiers locaux : état lu en direct (aussi en revenant sur l'onglet), bouton vers la page de Gomme dans Chrome.
var fileAccess = null; // var : lu par renderStatic, qui peut tourner avant cette ligne
function paintAccess() {
  const el = $('acc'); if (!el) return;
  el.classList.toggle('ok', !!fileAccess);
  $('accGrp').classList.toggle('need', fileAccess === false);
  el.textContent = t(fileAccess ? 'accOn' : 'accOff');
  $('accOpen').hidden = !!fileAccess;
  $('accHint').textContent = t(fileAccess ? 'accOkHint' : 'accHint');
}
async function checkAccess() {
  try { fileAccess = await chrome.extension.isAllowedFileSchemeAccess(); } catch { fileAccess = null; }
  paintAccess();
}
$('accOpen').addEventListener('click', () => chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` }));
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkAccess(); });
addEventListener('focus', checkAccess);
checkAccess();
$('tour').addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') }));
$('reset').addEventListener('click', () => {
  S = normalize({ lang: S.lang });
  openCfg = null;
  renderAll();
  save(t('resetDone'));
});

// --- chargement ---------------------------------------------------------------------------
const newId = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(4))].map((b) => a[b % a.length]).join(''); };
store.get([KEY, AUTHOR, AUTHOR_ID]).then((o) => {
  S = normalize(o[KEY]);
  author = o[AUTHOR] || '';
  authorId = o[AUTHOR_ID] || '';
  if (!authorId) { authorId = newId(); store.set({ [AUTHOR_ID]: authorId }); }
  $('name').value = author;
  renderAll();
  takeGoto();
});
// Nom changé depuis le panneau Revue pendant que la page est ouverte.
store.onChanged((ch) => {
  if (ch[AUTHOR] && document.activeElement !== $('name')) { author = ch[AUTHOR].newValue || ''; $('name').value = author; }
});

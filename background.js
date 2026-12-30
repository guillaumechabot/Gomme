importScripts('i18n.js'); // langues et catalogues de traduction
// Clic sur l'icône (ou ⌥⇧G) : bascule l'édition dans l'onglet courant.
// Fichiers locaux : le script est déjà chargé. Pages web : il est injecté à ce moment-là seulement
// (permission activeTab : aucun accès aux sites tant qu'on ne clique pas).
// Accès aux fichiers locaux : coupé par défaut pour une extension installée depuis le store.
// Seul l'utilisateur peut l'activer. Clic sur un fichier local sans accès : le panneau latéral montre où l'activer
// (marque « lhe-need-access » dans storage.session, lue par sidepanel.js).
const toggle = (tabId) => chrome.tabs.sendMessage(tabId, { type: 'lhe-toggle' });
const fileAccess = () => chrome.extension.isAllowedFileSchemeAccess();
// À l'installation : la page de démo en ligne (docs/demo du dépôt), une version à relire où l'on clique sur Gomme tout de suite.
// La présentation (welcome.html) ne s'ouvre plus à l'installation.
const DEMO_URL = 'https://guillaumechabot.github.io/Gomme/demo/';
// Démo traduite (docs/demo/<code>/) dans la langue du navigateur quand elle existe, sinon l'anglaise (docs/demo/).
const DEMO_LANGS = new Set(['bg', 'cs', 'da', 'de', 'el', 'es', 'et', 'fi', 'fr', 'ga', 'hr', 'hu', 'it', 'lt', 'lv', 'mt', 'nl', 'pl', 'pt', 'ro', 'sk', 'sl', 'sv']);
const demoUrl = () => { const c = globalThis.LHE_I18N ? LHE_I18N.browserLang() : 'en'; return DEMO_URL + (DEMO_LANGS.has(c) ? c + '/' : ''); };
// Présentation (welcome.html) : depuis les réglages et le panneau Revue (« Comment ça marche »).
// Ouverte avec ?tab=, elle ramène à cet onglet à la fin, édition active et panneau Revue ouvert.
// État de la revue par onglet, signalé par l'éditeur : { open: éléments ouverts, editing }.
// Gardé en mémoire (lecture immédiate au clic, condition pour ouvrir le panneau latéral dans le même geste).
// Le script d'arrière-plan s'arrête après 30 s d'inactivité et perd sa mémoire : l'état est aussi gardé dans
// storage.session (rechargé au réveil), et l'éditeur le redit régulièrement tant qu'une revue attend (voir content.js).
const reviewState = new Map();
const SESSION = chrome.storage && chrome.storage.session;
if (SESSION) SESSION.get('lhe-review-state').then((o) => { for (const [k, v] of Object.entries((o && o['lhe-review-state']) || {})) if (!reviewState.has(+k)) reviewState.set(+k, v); }).catch(() => {});
const maybeOpen = new Set(); // onglets où le panneau a été ouvert sans connaître l'état
const pendingStart = new Map(); // onglets à activer dès que l'éditeur s'annonce (fin de présentation) → heure
const saveState = () => { if (SESSION) SESSION.set({ 'lhe-review-state': Object.fromEntries(reviewState) }).catch(() => {}); };
chrome.tabs.onRemoved.addListener((tabId) => { reviewState.delete(tabId); saveState(); });
// Onglet rechargé ou quitté : la marque « accès aux fichiers manquant » ne vaut plus pour lui.
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status !== 'loading' || !SESSION) return;
  SESSION.get('lhe-need-access').then((o) => { if (o['lhe-need-access']?.tab === tabId) SESSION.remove('lhe-need-access'); }).catch(() => {});
});

// Panneau Revue : ouvert à l'activation, sauf si la personne l'a fermé elle-même la dernière fois.
// sidepanel.js tient un port ouvert vers ce script : connexion = panneau ouvert, déconnexion = panneau fermé.
// Fermetures qui ne comptent pas : celles faites ici (« au cas où »), et la fenêtre fermée.
// Lu en mémoire au clic (geste de l'utilisateur, pas d'attente) ; avant lecture, ouvert par défaut.
let panelPref;
const expectClose = new Set(); // fenêtres dont on ferme le panneau nous-mêmes
const autoOpened = new Set(); // fenêtres où l'on ouvre le panneau malgré une préférence « fermé » : ne change pas la préférence
chrome.storage.local.get('lhe-panel').then((o) => { if (panelPref === undefined) panelPref = o && o['lhe-panel']; }).catch(() => {});
const setPanelPref = (v) => { panelPref = v; chrome.storage.local.set({ 'lhe-panel': v }).catch(() => {}); };
const closeSide = (windowId) => {
  if (!chrome.sidePanel || !chrome.sidePanel.close) return;
  expectClose.add(windowId);
  chrome.sidePanel.close({ windowId }).catch(() => expectClose.delete(windowId));
};
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'lhe-side-life' || port.sender?.id !== chrome.runtime.id) return;
  let win = null;
  port.onMessage.addListener((m) => {
    if (m && m.auto) { if (win != null) expectClose.add(win); return; } // fermé par l'éditeur (édition coupée), pas par la personne
    if (!m || !Number.isInteger(m.win)) return;
    win = m.win;
    if (autoOpened.delete(win)) return; // ouvert par Gomme (revue en attente), pas par la personne
    if (!m.again) setPanelPref('open'); // reconnexion après un réveil du script : rien de neuf
  });
  port.onDisconnect.addListener(async () => {
    if (win == null) return;
    if (expectClose.delete(win)) return;
    if (!(await chrome.windows.get(win).catch(() => null))) return; // fenêtre fermée
    setPanelPref('closed');
  });
});
// Pages où l'éditeur peut tourner (pas les pages de Chrome, ni le Web Store).
const editable = (url) => /^(https?|file):/.test(url || '') && !/^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)/.test(url);

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  // Clic droit sur l'icône : panneau Revue (ouverture garantie, le clic de menu est un geste de l'utilisateur) et réglages.
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'lhe-review', title: chrome.i18n.getMessage('menuReview'), contexts: ['action'] });
    chrome.contextMenus.create({ id: 'lhe-settings', title: chrome.i18n.getMessage('menuSettings'), contexts: ['action'] });
  });
  if (reason === 'install') chrome.tabs.create({ url: demoUrl() });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'lhe-review' && tab && chrome.sidePanel) chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  if (info.menuItemId === 'lhe-settings') chrome.runtime.openOptionsPage();
});

// Messages de l'éditeur (un script de page ne peut ni ouvrir les réglages ni le panneau latéral lui-même).
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  // Seuls les scripts de Gomme lui-même sont écoutés (la doc : ne pas faire confiance aux messages reçus).
  if (!msg || typeof msg.type !== 'string' || sender.id !== chrome.runtime.id) return;
  // Catalogue de traduction pour l'éditeur (un script de page ne lit pas les fichiers de l'extension lui-même).
  if (msg.type === 'lhe-i18n') {
    if (!globalThis.LHE_I18N || !LHE_I18N.isLang(msg.lang)) { reply({}); return; }
    LHE_I18N.load(msg.lang).then(reply, () => reply({}));
    return true; // réponse asynchrone
  }
  // Réglages, éventuellement sur une section (⌘/ → Raccourcis) : la cible passe par storage.session.
  if (msg.type === 'lhe-options') {
    const goto = /^[a-z-]{1,30}$/.test(msg.goto || '') ? msg.goto : '';
    if (goto && chrome.storage.session) chrome.storage.session.set({ 'lhe-goto': goto }, () => chrome.runtime.openOptionsPage());
    else chrome.runtime.openOptionsPage();
  }
  // Présentation, ouverte directement sur une étape (depuis le panneau Revue vide : #review).
  if (msg.type === 'lhe-tour') {
    const slide = /^[a-z]{1,20}$/.test(msg.slide || '') ? '#' + msg.slide : '';
    const from = sender.tab ? `?tab=${sender.tab.id}&win=${sender.tab.windowId}` : '';
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html' + from + slide) });
    return;
  }
  // Fin de la présentation (bouton Commencer) : retour à l'onglet d'origine, édition active.
  // Le panneau latéral, lui, est ouvert par la page de présentation, dans le geste du clic.
  if (msg.type === 'lhe-start') { console.debug('[Gomme] fin de la présentation, onglet', msg.tab); startIn(Number(msg.tab)); return; }
  if (msg.type === 'lhe-review-state' && sender.tab) {
    reviewState.set(sender.tab.id, { open: Math.max(0, Number(msg.open) || 0), editing: !!msg.editing });
    saveState();
    // Fin de présentation en attente sur cet onglet (moins d'une minute) : l'éditeur est prêt, on l'active.
    const asked = pendingStart.get(sender.tab.id);
    if (asked) {
      pendingStart.delete(sender.tab.id);
      if (!msg.editing && Date.now() - asked < 60e3) chrome.tabs.sendMessage(sender.tab.id, { type: 'lhe-activate' }).catch(() => {});
    }
    // Panneau ouvert « au cas où » : rien à relire, on le referme (Chrome 141+ ; sinon il affiche l'état vide).
    if (maybeOpen.delete(sender.tab.id) && !msg.open) closeSide(sender.tab.windowId);
    reply({ ok: true });
    return;
  }
  // Panneau Revue : Chrome n'ouvre le panneau latéral qu'en réponse à un geste de l'utilisateur,
  // d'où l'appel immédiat, sans attente. En cas de refus, l'éditeur affiche le panneau dans la page.
  if (msg.type === 'lhe-side-open' && sender.tab && chrome.sidePanel) {
    chrome.sidePanel.open({ windowId: sender.tab.windowId })
      .then(() => reply({ ok: true }), (err) => reply({ ok: false, err: String(err && err.message || err) }));
    return true;
  }
  if (msg.type === 'lhe-side-open') reply({ ok: false });
});

async function startIn(tabId) {
  if (!Number.isInteger(tabId) || tabId < 0) return;
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab) return;
  chrome.tabs.update(tabId, { active: true }).catch(() => {});
  if (tab.url?.startsWith('file:') && !(await fileAccess())) return; // accès toujours refusé : rien à activer
  // Éditeur déjà chargé : on l'active (sans l'éteindre s'il l'était déjà).
  try { await chrome.tabs.sendMessage(tabId, { type: 'lhe-activate' }); return; } catch { /* pas d'éditeur dans l'onglet */ }
  // Accès accordé pendant la présentation : le script n'a pas pu se charger. On recharge l'onglet ; l'éditeur
  // s'annonce dès qu'il est prêt (« lhe-review-state »), et c'est à ce moment-là qu'on l'active (pas après un délai).
  pendingStart.set(tabId, Date.now());
  chrome.tabs.reload(tabId).catch(() => pendingStart.delete(tabId));
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || tab.id == null) return;
  // Document avec une revue en cours, édition sur le point de s'activer : panneau Revue ouvert d'office.
  // Appel immédiat, avant toute attente : Chrome ne l'accepte que dans le geste de l'utilisateur.
  const rs = reviewState.get(tab.id);
  // Diagnostic (console du service worker, niveau « Détaillé ») : état connu au moment du clic.
  console.debug('[Gomme] clic', tab.id, rs);
  // État inconnu (service worker tout juste réveillé, mémoire pas encore relue) sur un fichier local : on ouvre
  // quand même, dans le geste ; si l'éditeur annonce ensuite qu'il n'y a rien à relire, on referme (voir plus bas).
  const unknown = !rs && tab.url?.startsWith('file:');
  // Adresse masquée : Chrome cache celle d'un fichier local tant que l'accès aux fichiers est coupé (ou c'est une page
  // de Chrome). On ouvre le panneau dans le geste ; il montrera où activer l'accès, ou sera refermé.
  const blind = !tab.url;
  // Activation (l'édition n'est pas déjà en cours) : panneau ouvert si la personne le garde ouvert (défaut),
  // ou si le document a des éléments à relire.
  const turningOn = !(rs && rs.editing);
  const keepOpen = panelPref !== 'closed' && turningOn && editable(tab.url);
  if (unknown && !keepOpen) maybeOpen.add(tab.id);
  const openIt = keepOpen || (rs && rs.open > 0 && !rs.editing) || unknown || blind;
  if (openIt && !keepOpen && panelPref === 'closed') autoOpened.add(tab.windowId);
  if (openIt && chrome.sidePanel) chrome.sidePanel.open({ windowId: tab.windowId }).catch((e) => console.warn('[Gomme] panneau latéral refusé', e));
  if ((blind || tab.url.startsWith('file:')) && !(await fileAccess())) {
    // Pas d'accès : l'éditeur ne peut pas tourner. Le panneau, ouvert dans le geste, montre où l'activer.
    maybeOpen.delete(tab.id);
    if (SESSION) SESSION.set({ 'lhe-need-access': { tab: tab.id, at: Date.now() } }).catch(() => {});
    if (!openIt && chrome.sidePanel) chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
    return;
  }
  if (SESSION) SESSION.remove('lhe-need-access').catch(() => {});
  if (blind && !keepOpen && !unknown) closeSide(tab.windowId); // page de Chrome : rien à relire, panneau refermé
  try {
    await toggle(tab.id);
  } catch {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['i18n.js', 'settings.js', 'content.js'] });
      await toggle(tab.id);
    } catch {
      chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#dc2626' });
      chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
      chrome.action.setTitle({
        tabId: tab.id,
        title: chrome.i18n.getMessage('unavailable')
      });
      return;
    }
  }
  chrome.action.setBadgeText({ tabId: tab.id, text: '' });
});

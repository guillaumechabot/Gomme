# Gomme : politique de confidentialité / privacy policy

*Dernière mise à jour / Last updated: 22 décembre 2026 / December 22, 2026*

> À compléter avant publication / To fill in before publishing: **[nom de l'éditeur / publisher name]**.

---

## Français

**En bref : Gomme ne collecte rien. Il n'a pas de serveur, ne fait aucune mesure d'audience et n'envoie aucune donnée à son éditeur.**

### Ce que Gomme enregistre, et où

| Donnée | Où | Pourquoi |
|---|---|---|
| Vos modifications, versions et commentaires | **Dans le fichier HTML lui-même**, sur votre disque, quand vous enregistrez | C'est le document que vous éditez. Les commentaires y sont signés par votre nom ou votre pseudonyme (une ville), avec l'heure et un identifiant aléatoire de 4 caractères. |
| Images ajoutées | Dans un dossier `img/` à côté du document, ou dans le fichier HTML lui-même quand seul le fichier est relié | Pour que le document les affiche. |
| Petit fichier de verrou (`.<document>~<signature>-<identifiant>.lock`) | À côté du document, pendant que vous l'éditez | Prévenir les autres relecteurs que vous éditez. Supprimé quand vous terminez. |
| Réglages, nom (facultatif), identifiant aléatoire | Stockage de Chrome (`chrome.storage.sync`, ou local) | Retrouver vos préférences. Si la synchronisation Chrome est activée, Google les synchronise entre vos navigateurs, comme les autres données de votre compte Chrome. |
| Autorisation d'accès au dossier du document, ou au fichier lui-même | Stockage du navigateur (IndexedDB) | Ne pas redemander l'accès à chaque enregistrement. |
| Nombre d'éléments à relire, par onglet (un nombre, sans le texte) | Stockage de session de Chrome (`chrome.storage.session`), effacé à la fermeture du navigateur | Ouvrir le panneau Revue au clic sur l'icône quand un document attend une relecture. |

Rien de tout cela n'est envoyé à l'éditeur de Gomme.

**Partage :** quand vous partagez la copie de travail du document, ou la version à relire (Exporter HTML), vous partagez aussi sa revue : noms ou pseudonymes, dates, commentaires, versions précédentes du texte (10 au plus). La version propre (⇧⌘S) retire toute la revue.

**Sons :** les petits sons de la barre sont produits sur place par le navigateur ; aucun fichier n'est chargé.

### Ce qui quitte votre ordinateur, seulement à votre demande

- **Rechercher** : le texte sélectionné est ouvert dans un nouvel onglet chez le moteur de recherche choisi (Google par défaut).
- **Demander à l'IA** : la consigne et le texte sélectionné sont ouverts dans un nouvel onglet chez l'assistant choisi (Claude par défaut, ChatGPT, Gemini, Le Chat, Perplexity, ou une adresse que vous saisissez). Pour Gemini, ils sont copiés dans le presse-papiers et c'est vous qui les collez.

Ces services traitent alors ce texte selon leurs propres conditions. **Sur un document client ou confidentiel, utilisez un outil autorisé par votre entreprise.** Gomme n'envoie jamais rien sans action de votre part.

### Permissions

| Permission | Pourquoi |
|---|---|
| `activeTab`, `scripting` | Activer l'éditeur sur l'onglet où vous cliquez sur l'icône, et seulement à ce moment. |
| Accès aux URL de fichier (option à activer par vous dans Chrome) | Éditer vos fichiers `.html` locaux. |
| `storage` | Conserver vos réglages. |
| `sidePanel` | Afficher la revue dans le panneau latéral de Chrome. |
| `contextMenus` | Entrées « Panneau Revue » et « Réglages » dans le clic droit sur l'icône. |

Gomme ne demande ni l'historique, ni les onglets, ni l'accès à vos sites, ni le presse-papiers à l'installation.

### Contact

Pour toute question : **guillaume@cha.bot**.

---

## English

**In short: Gomme collects nothing. It has no server, no analytics, and sends no data to its publisher.**

### What Gomme stores, and where

| Data | Where | Why |
|---|---|---|
| Your edits, versions and comments | **In the HTML file itself**, on your disk, when you save | It is the document you are editing. Comments are signed with your name or your pseudonym (a town), the time, and a random 4-character identifier. |
| Added images | In an `img/` folder next to the document, or inside the HTML file itself when only the file is linked | So the document can display them. |
| Small lock file (`.<document>~<signature>-<identifier>.lock`) | Next to the document, while you edit | Lets other reviewers know you are editing. Deleted when you stop. |
| Settings, name (optional), random identifier | Chrome storage (`chrome.storage.sync`, or local) | Keep your preferences. If Chrome sync is on, Google syncs them across your browsers like the rest of your Chrome account data. |
| Permission to access the document's folder, or the file itself | Browser storage (IndexedDB) | Avoid asking for access on every save. |
| Number of items to review, per tab (a number, no text) | Chrome session storage (`chrome.storage.session`), cleared when the browser closes | Open the Review panel when you click the icon on a document awaiting review. |

None of this is sent to Gomme's publisher.

**Sharing:** when you share the working copy of a document, or the review copy (Export HTML), you also share its review: names or pseudonyms, dates, comments, previous versions of the text (10 at most). The clean copy (⇧⌘S) removes the whole review.

**Sounds:** the bar's small sounds are generated locally by the browser; no file is loaded.

### What leaves your computer, only when you ask

- **Search**: the selected text is opened in a new tab with the chosen search engine (Google by default).
- **Ask AI**: the prompt and the selected text are opened in a new tab with the chosen assistant (Claude by default, ChatGPT, Gemini, Le Chat, Perplexity, or a URL you enter). For Gemini they are copied to the clipboard and you paste them yourself.

Those services then process the text under their own terms. **On client or confidential documents, use a tool your company allows.** Gomme never sends anything without an action from you.

### Permissions

| Permission | Why |
|---|---|
| `activeTab`, `scripting` | Turn the editor on in the tab where you click the icon, and only then. |
| File URL access (an option you turn on in Chrome) | Edit your local `.html` files. |
| `storage` | Keep your settings. |
| `sidePanel` | Show the review in Chrome's side panel. |
| `contextMenus` | "Review panel" and "Settings" entries when you right-click the icon. |

Gomme does not ask for your history, your tabs, access to your sites, or the clipboard at install.

### Contact

Questions: **guillaume@cha.bot**.

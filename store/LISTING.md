# Gomme : fiche Chrome Web Store

Textes à copier dans le tableau de bord développeur du Chrome Web Store.

## Fiche

| Champ | Valeur |
|---|---|
| Nom | EN : Gomme: comment and edit HTML docs · FR : Gomme : commenter et éditer des docs HTML (vient de `extName` dans `_locales`) |
| Catégorie | Outils (Tools) |
| Langue par défaut | Français (une version anglaise de la fiche est prévue plus bas) |
| Archive | `store/dist/gomme-<version>.zip`, construite par `store/build.sh` |
| Captures (1280 × 800) | `store/screenshots/01-barre-de-selection.png`, `02-panneau-revue.png`, `03-reglages.png` |
| Icône du store (128 × 128) | `icons/128.png` |
| Petite vignette promo (440 × 280) | `store/promo-440x280.png` |
| Politique de confidentialité | https://guillaumechabot.github.io/gomme-privacy/ |
| Éditeur (nom affiché) | **[à compléter : le nom affiché sur la fiche]** |
| Adresse de contact | guillaume@cha.bot |
| Statut commercial (UE) | **[à compléter : « non commerçant » pour une diffusion gratuite et personnelle, « commerçant » sinon]** |
| Visibilité | Non répertoriée (seules les personnes qui ont le lien l'installent), ou Publique |

### Description courte (132 caractères maximum)

- FR : Éditez, comparez, commentez à plusieurs, sur n'importe quel HTML : rapports, artifacts, fichiers locaux, pages web.
- EN : Edit, compare and comment together, on any HTML: reports, artifacts, local files, web pages.

### Description détaillée (FR)

Texte brut, à coller tel quel. Aucun nom de produit tiers : Google rejette les listes de marques comme du « spam de mots clés ».

```
Gomme est une extension Chrome légère, qui fonctionne en local, pour modifier et relire des documents HTML. Au lieu de demander aux relecteurs de toucher au code source, ou de recopier un rapport généré dans un traitement de texte, Gomme permet à chacun de modifier, commenter et comparer les changements directement dans le navigateur. Le fichier reste simple, autonome, et lisible par les personnes comme par les agents d'IA.

POURQUOI
Les agents d'IA génèrent désormais en quelques secondes des rapports, des notes et des prototypes en HTML. Le dernier kilomètre reste difficile : soit on relance l'agent dix fois pour corriger une coquille, soit on passe par un éditeur en ligne qui casse la mise en page, exige un compte et laisse l'agent hors du circuit. Gomme fait du fichier HTML lui-même la seule source de vérité.

QUAND L'UTILISER
- On vous envoie un rapport ou un livrable .html à corriger, à compléter de captures ou à ajuster dans ses tableaux.
- Vous voulez l'avis de collègues qui n'utilisent pas d'éditeur de code, ou qui n'ont pas Gomme.
- Vous relisez un prototype hébergé ou une page en ligne (https://...) et voulez noter des corrections et des commentaires pour un développeur ou un agent.
- Vous travaillez sur des documents confidentiels qui ne doivent pas partir sur un serveur tiers.

COMMENT ÇA MARCHE
- Générer : un agent crée ou met à jour un fichier .html local. Si le fichier est ouvert dans Gomme, celui-ci repère les modifications faites sur le disque avant d'écraser quoi que ce soit.
- Modifier et annoter : ouvrez le fichier dans Chrome et cliquez sur Gomme (⌘⇧E / Ctrl+Maj+E). Modifiez le texte librement, sans mode « suivi des modifications » qui encombre la page. Ajoutez des images ou des grilles légendées (redimensionnées en WebP de 1600 px), ajustez les tableaux, ou passez en mode Commenter pour poser une question sur un passage précis. Le texte sélectionné peut être envoyé à l'assistant d'IA de votre choix, avec vos propres consignes.
- Comparer à la demande : le document reste propre pendant que vous travaillez. Activez Comparer pour voir les changements mot à mot depuis une version précédente. Jusqu'à 10 versions sont gardées sous forme de texte léger ; les images ne sont suivies que par une courte empreinte, sans être dupliquées.
- Rendre ou partager : commentaires et versions sont rangés dans un bloc structuré du fichier HTML. Un agent peut donc lire le fichier, traiter les commentaires ouverts ou appliquer les changements validés. Ou bien exportez un fichier à relire (un seul .html autonome, avec un bandeau et une case pour afficher les changements, lisible sans Gomme), ou un fichier à diffuser (⌘⇧S), sans aucune donnée de revue.

CE QUE VOUS Y GAGNEZ
- Aucune infrastructure : ni compte, ni serveur, ni mesure d'audience, ni collecte de données. Rien ne quitte votre ordinateur, sauf si vous cliquez sur Rechercher ou Demander à l'IA.
- Des fichiers lisibles par les agents : modifications, commentaires et historique sont dans le HTML lui-même, sans copier-coller.
- Un partage simple : les destinataires lisent le fichier à relire et affichent ou masquent les changements en CSS, sans extension. Avec Gomme, ils peuvent répondre, valider ou restaurer.
- Une édition calme : une modification libre plutôt qu'un mode suggestion fragile. Mise en forme et liens restent intacts. L'annulation couvre le texte, les images, les tableaux et la revue.
- Un enregistrement local sûr : enregistrement automatique sur place, alerte si un collègue a le fichier ouvert ou s'il a changé sur le disque, et copie téléchargée dans les dossiers que Chrome protège.

USAGES TYPES
- Retravailler un rapport de recherche généré par IA : reformuler, ajouter des captures en grilles de 1 à 4 colonnes, légender.
- Relire en équipe, à distance : faire circuler un fichier à relire daté, voir les changements dans le panneau latéral de Chrome, valider ou restaurer, puis exporter un fichier à diffuser.
- Critiquer un prototype : activer Gomme sur une page de recette en ligne (seulement au clic), annoter le texte affiché, exporter un fichier à relire et le transmettre à un développeur ou à un agent.

CE QUE GOMME N'EST PAS
Gomme n'est ni un outil de création de sites, ni un éditeur collaboratif en temps réel, ni un système complet de gestion de versions. La comparaison porte sur le texte, pas sur la mise en forme ni sur les pixels des images. Une page hébergée n'est pas réenregistrée sur son serveur : vous exportez une copie à transmettre.
```

### Description détaillée (EN)

```
Gomme is a lightweight, local-first Chrome extension for editing and reviewing HTML documents. Instead of asking reviewers to edit source code, or copying generated reports into a word processor, Gomme lets anyone edit, comment and compare changes directly in the browser. The file stays plain, standalone and readable by people and by AI agents.

WHY IT EXISTS
AI coding agents now generate rich HTML reports, memos and prototypes in seconds. The last mile is still hard: you either prompt the agent many times to fix a typo, or move the file into a heavy online editor that breaks the layout, needs an account and leaves the agent out of the loop. Gomme treats the HTML file itself as the single source of truth.

WHEN TO USE IT
- Someone sends you a standalone .html report or deliverable that needs copy edits, screenshots or table changes.
- You want feedback from colleagues who don't use code editors, or don't have Gomme installed.
- You review a hosted prototype or live page (https://...) and want to capture edits and comments for a developer or an agent.
- You work on confidential documents that must not be uploaded to a third-party server.

HOW IT WORKS
- Generate: an agent creates or updates a local .html file. If the file is open in Gomme, it detects changes made on disk before overwriting anything.
- Edit and annotate: open the file in Chrome and click Gomme (⌘⇧E / Ctrl+Shift+E). Edit text freely, with no track-changes mode cluttering the page. Add images or captioned grids (resized to 1600 px WebP), adjust tables, or switch to Comment mode to attach questions to specific passages. Selected text can be sent to the AI assistant of your choice, with your own saved prompts.
- Compare on demand: the document stays clean while you work. Turn on Compare to see word-level changes against a previous version. Up to 10 versions are kept as light text snapshots; images are tracked by short fingerprints, not duplicated.
- Hand back or share: comments and versions live in a structured block inside the HTML, so an agent can read the file and resolve open comments or apply accepted changes. Or export a file to review (one self-contained .html with a banner and a changes checkbox that works without Gomme), or a clean file to share (⌘⇧S), without any review data.

WHAT YOU GET
- Zero infrastructure: no login, no backend, no analytics, no data collection. Nothing leaves your computer unless you click Search or Ask AI.
- Agent-friendly files: edits, comments and history live in the HTML itself, readable by coding agents without copy-pasting.
- Easy sharing: recipients read the review file and show or hide changes with plain CSS, no extension needed. With Gomme, they can reply, accept or restore changes.
- Calm editing: free editing instead of fragile suggestion modes. Formatting and links stay intact. Undo covers text, images, tables and review actions.
- Safe local saving: autosaves in place, warns when a colleague has the file open or when it changed on disk, and downloads a standalone copy in folders Chrome protects.

TYPICAL USES
- Refine AI-generated research reports: fix wording, add screenshots in 1 to 4 column grids, add captions.
- Async team reviews: pass a dated review file back and forth, check changes in Chrome's side panel, accept or restore, then export a clean file.
- Prototype critique: turn Gomme on for a live staging page (only when you click it), annotate the rendered text, export a review file and hand it to an engineer or an agent.

WHAT IT IS NOT
Gomme is not a site builder, a real-time multiplayer editor, or a full version control system. Comparisons cover text, not styling or image pixels. Hosted pages are not saved back to their server: you export a copy to pass along.
```

## Onglet « Confidentialité »

Dans l'ordre du formulaire. Chaque texte est à coller tel quel (moins de 1 000 caractères).

### Objectif unique

**Description de l'objectif unique**

> Gomme permet de modifier, commenter et relire à plusieurs un document HTML directement dans Chrome : un fichier .html local ou la page web ouverte. L'utilisateur clique sur l'icône pour activer l'édition, modifie le texte, ajoute des commentaires, compare les changements avec une version précédente, puis enregistre le fichier ou exporte une copie. Tout reste dans le fichier HTML : aucun compte, aucun serveur.

### Justification des autorisations

**activeTab**

> Gomme n'agit que sur l'onglet où l'utilisateur clique sur son icône (ou utilise son raccourci), et seulement à ce moment. activeTab donne cet accès temporaire, sans demander d'accès permanent aux sites.

**scripting**

> Sur une page web, l'éditeur est injecté dans l'onglet au clic sur l'icône, avec chrome.scripting.executeScript. Sans ce clic, Gomme ne charge aucun script sur les sites. Sur les fichiers .html locaux, le script se charge par la déclaration content_scripts du manifeste, une fois que l'utilisateur a lui-même autorisé l'accès aux URL de fichier.

**storage**

> Conserver sur l'appareil les réglages de l'utilisateur (langue, thème, actions de la barre), son nom facultatif et un identifiant aléatoire de 4 caractères qui signe ses commentaires. chrome.storage.session garde aussi, le temps de la session, le nombre d'éléments à relire par onglet, pour ouvrir le panneau Revue au bon moment. Rien n'est envoyé ailleurs.

**sidePanel**

> Afficher le panneau Revue (commentaires et changements à valider ou restaurer) dans le panneau latéral de Chrome, à côté du document, au lieu de le superposer à la page.

**contextMenus**

> Ajouter deux entrées au clic droit sur l'icône de Gomme : « Ouvrir le panneau Revue » et « Réglages de Gomme ».

### Consommation des données

**Quelles données prévoyez-vous de collecter ?** Ne cocher **aucune** case.

Gomme ne transmet rien à son éditeur ni à un tiers : pas de serveur, pas de mesure d'audience. Le texte, les commentaires et l'historique restent dans le fichier HTML de l'utilisateur, sur son appareil. « Rechercher » et « Demander à l'IA » ouvrent un nouvel onglet chez le service choisi par l'utilisateur, seulement quand il clique : c'est l'utilisateur qui envoie, pas l'extension qui collecte.

**Attestations** : cocher les trois cases.
- Je ne vends ni ne transfère les données des utilisateurs à des tiers en dehors des cas d'utilisation approuvés.
- Je n'utilise ni ne transfère les données des utilisateurs à des fins sans rapport avec la fonctionnalité de base de mon article.
- Je n'utilise ni ne transfère les données des utilisateurs pour déterminer leur solvabilité ou à des fins de prêt.

### Règles de confidentialité

**URL des règles de confidentialité**

> https://guillaumechabot.github.io/gomme-privacy/

### Si le formulaire les demande aussi

- **Code distant** : « Non, je n'utilise pas de code distant. » Tout le code est dans l'archive ; pas d'eval.
- **Autorisation d'hôte `file:///*.html`** (déclaration content_scripts) : « Éditer les fichiers .html locaux de l'utilisateur. Chrome laisse cet accès désactivé ; l'utilisateur l'active lui-même dans la page de l'extension. »

## Onglet « Instructions de test »

- **Nom d'utilisateur** : laisser vide (aucun compte).
- **Mot de passe** : laisser vide.
- **Instructions supplémentaires** (500 caractères maximum ; texte en anglais pour l'équipe d'examen, 418 caractères) :

> No account needed. Open any web page, click the Gomme icon (or Ctrl+Shift+E): a bar appears at the bottom right. Click in the text and type to edit. Select words for the selection bar. Switch to Comment to add comments (side panel). Click Compare in the side panel to see changes. Export HTML downloads a single file. For local .html files, turn on "Allow access to file URLs" in chrome://extensions > Gomme > Details.

## Avant d'envoyer

**À faire par vous**
1. Choisir le nom d'éditeur affiché sur la fiche.
2. Compléter le nom d'éditeur : en haut de ce fichier et dans [PRIVACY.md](../PRIVACY.md).
3. Politique de confidentialité en ligne : https://guillaumechabot.github.io/gomme-privacy/ (dépôt public `guillaumechabot/gomme-privacy`). Après une modification de [PRIVACY.md](../PRIVACY.md), régénérer `store/privacy/index.html` et le pousser dans ce dépôt.
4. Créer le compte développeur Chrome Web Store : compte Google avec double authentification, frais d'inscription uniques de 5 $.
5. Déclarer le statut commercial (UE) : non commerçant ou commerçant.

**Prêt dans ce dossier**
- Archive : `store/dist/gomme-<version>.zip` (lancer `store/build.sh` après tout changement de version).
- Icône 128 × 128 : `icons/128.png`.
- Captures 1280 × 800 : `store/screenshots/` (barre de sélection, panneau Revue, réglages).
- Petite vignette promo 440 × 280 : `store/promo-440x280.png`.
- Textes de la fiche (FR et EN) et de l'onglet « Pratiques de confidentialité » : plus haut dans ce fichier.

**Envoi**
1. Tester l'archive : `chrome://extensions` → Charger l'extension non empaquetée, sur le dossier décompressé.
2. Dans le tableau de bord : envoyer l'archive, remplir la fiche, l'onglet confidentialité et les images.
3. Choisir la visibilité : « Non répertoriée » pour l'équipe (installation par lien seulement), ou « Publique ». « Privée » ne fonctionne que pour un domaine Google Workspace.
4. Soumettre. La revue prend en général quelques jours ; l'accès aux fichiers locaux peut demander une revue plus poussée.
5. Après publication : chaque utilisateur active une fois « Autoriser l'accès aux URL de fichier » (la présentation de Gomme l'y guide).

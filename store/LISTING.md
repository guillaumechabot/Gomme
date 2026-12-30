# Gomme : fiche Chrome Web Store

Textes à copier dans le tableau de bord développeur du Chrome Web Store.

## Fiche

| Champ | Valeur |
|---|---|
| Nom | Gomme: comment and edit HTML docs (vient de `extName` dans `_locales`, identique dans toutes les langues) |
| Catégorie | Outils (Tools) |
| Langue par défaut | Français (`default_locale`). L'interface et la description courte existent dans les 24 langues officielles de l'UE (voir plus bas) |
| Archive | `store/dist/gomme-<version>.zip`, construite par `store/build.sh` |
| Captures (1280 × 800) | Par langue : `store/screenshots/<code>/01-edit-compare.png`, `02-review-panel.png`, `03-one-file.png` (22 langues, à déposer dans la fiche de chaque langue ; fichiers locaux, non publiés dans le dépôt). Les trois fichiers à la racine de `store/screenshots/` sont les visuels d'origine en anglais. Régénérer : `node store/visuals/make.js` (titres dans `store/visuals/titles.json`) |
| Vidéo | `store/gomme-demo.mp4` (1280 × 720, 21 s). Le store n'accepte qu'un lien YouTube : la mettre en ligne sur YouTube, puis coller le lien |
| Icône du store (128 × 128) | `icons/128.png` |
| Petite vignette promo (440 × 280) | `store/promo-440x280.png` |
| Politique de confidentialité | https://guillaumechabot.github.io/gomme-privacy/ |
| Éditeur (nom affiché) | **[à compléter : le nom affiché sur la fiche]** |
| Adresse de contact | guillaume@cha.bot |
| Statut commercial (UE) | **[à compléter : « non commerçant » pour une diffusion gratuite et personnelle, « commerçant » sinon]** |
| Visibilité | Non répertoriée (seules les personnes qui ont le lien l'installent), ou Publique |

### Description courte (132 caractères maximum)

Le Chrome Web Store la prend dans `extDescription` des `_locales`, selon la langue du visiteur : rien à coller. Liste pour contrôle, générée depuis les fichiers.

| Langue | Dossier | Car. | Texte |
|---|---|---|---|
| Français | `fr` | 115 | Éditez, comparez, commentez à plusieurs, sur n'importe quel HTML : rapports, artifacts, fichiers locaux, pages web. |
| English | `en` | 92 | Edit, compare and comment together, on any HTML: reports, artifacts, local files, web pages. |
| Български | `bg` | 122 | Редактирайте, сравнявайте и коментирайте заедно във всеки HTML документ: отчети, артефакти, локални файлове, уеб страници. |
| Čeština | `cs` | 125 | Upravujte, porovnávejte a komentujte společně v libovolném dokumentu HTML: zprávy, artefakty, místní soubory, webové stránky. |
| Dansk | `da` | 110 | Rediger, sammenlign og kommentér sammen i ethvert HTML-dokument: rapporter, artifacts, lokale filer, websider. |
| Deutsch | `de` | 115 | Bearbeiten, vergleichen und gemeinsam kommentieren – in jedem HTML: Berichte, Artifacts, lokale Dateien, Webseiten. |
| Ελληνικά | `el` | 124 | Επεξεργαστείτε, συγκρίνετε και σχολιάστε μαζί, σε οποιοδήποτε έγγραφο HTML: αναφορές, artifacts, τοπικά αρχεία, ιστοσελίδες. |
| Español | `es` | 103 | Edita, compara y comenta en equipo cualquier HTML: informes, artifacts, archivos locales y páginas web. |
| Eesti | `et` | 115 | Muutke, võrrelge ja kommenteerige koos mis tahes HTML-dokumenti: aruandeid, artefakte, kohalikke faile, veebilehti. |
| Suomi | `fi` | 127 | Muokkaa, vertaa ja kommentoi yhdessä missä tahansa HTML-dokumentissa: raportit, artifactit, paikalliset tiedostot, verkkosivut. |
| Hrvatski | `hr` | 122 | Uređujte, uspoređujte i zajedno komentirajte bilo koji HTML dokument: izvješća, artefakte, lokalne datoteke, web-stranice. |
| Magyar | `hu` | 128 | Szerkesszen, hasonlítson össze, fűzzön megjegyzést közösen bármely HTML-dokumentumban: jelentés, artifact, helyi fájl, weboldal. |
| Italiano | `it` | 110 | Modifica, confronta e commenta insieme in qualsiasi documento HTML: report, artifact, file locali, pagine web. |
| Latviešu | `lv` | 121 | Rediģējiet, salīdziniet un komentējiet kopā jebkurā HTML dokumentā: atskaitēs, artefaktos, lokālos failos, tīmekļa lapās. |
| Lietuvių | `lt` | 115 | Redaguokite, lyginkite ir komentuokite kartu bet kokį HTML: ataskaitas, artefaktus, vietinius failus, tinklalapius. |
| Nederlands | `nl` | 120 | Bewerk, vergelijk en plaats samen opmerkingen in elk HTML-document: rapporten, artifacts, lokale bestanden, webpagina’s. |
| Polski | `pl` | 119 | Edytuj, porównuj i komentuj wspólnie w dowolnym dokumencie HTML: raporty, artefakty, pliki lokalne, strony internetowe. |
| Português | `pt_PT` | 119 | Edite, compare e comente em conjunto, em qualquer documento HTML: relatórios, artifacts, ficheiros locais, páginas Web. |
| Română | `ro` | 110 | Editează, compară și comentează împreună orice document HTML: rapoarte, artefacte, fișiere locale, pagini web. |
| Slovenčina | `sk` | 125 | Upravujte, porovnávajte a komentujte spoločne v akomkoľvek dokumente HTML: správy, artefakty, miestne súbory, webové stránky. |
| Slovenščina | `sl` | 130 | Urejajte, primerjajte in komentirajte skupaj v katerem koli dokumentu HTML: poročila, artefakti, lokalne datoteke, spletne strani. |
| Svenska | `sv` | 116 | Redigera, jämför och kommentera tillsammans i valfritt HTML-dokument: rapporter, artifacts, lokala filer, webbsidor. |

L'irlandais et le maltais ont une interface traduite (`locales/ga.json`, `locales/mt.json`), mais Chrome ne connaît pas ces langues : pas de dossier `_locales`, la fiche s'affiche en français ou dans la langue de repli du visiteur.

### Descriptions détaillées

Le package ne les fournit pas : dans le tableau de bord, choisir chaque langue dans « Langue d'édition actuelle » et coller le texte du fichier correspondant dans « Description ». Sans texte collé, le store affiche celui de la langue par défaut (français).

À coller : `store/descriptions/<code>.txt`, une version condensée (1 000 à 1 400 caractères) en 22 langues. Traduite depuis `fr.txt`, relue par langue, avec les noms de boutons de l'interface de chaque langue.

| Fichier | Langue dans le tableau de bord | Fichier | Langue dans le tableau de bord |
|---|---|---|---|
| `fr.txt` | français | `hu.txt` | hongrois |
| `en.txt` | anglais | `it.txt` | italien |
| `bg.txt` | bulgare | `lt.txt` | lituanien |
| `cs.txt` | tchèque | `lv.txt` | letton |
| `da.txt` | danois | `nl.txt` | néerlandais |
| `de.txt` | allemand | `pl.txt` | polonais |
| `el.txt` | grec | `pt.txt` | portugais (Portugal) |
| `es.txt` | espagnol | `ro.txt` | roumain |
| `et.txt` | estonien | `sk.txt` | slovaque |
| `fi.txt` | finnois | `sl.txt` | slovène |
| `hr.txt` | croate | `sv.txt` | suédois |

Les versions longues ci-dessous (FR et EN) restent comme référence ; la version condensée les remplace dans le tableau de bord.

### Version longue (FR, référence)

Texte brut, à coller tel quel. Aucun nom de produit tiers : Google rejette les listes de marques comme du « spam de mots clés ».

```
Gomme permet de modifier, commenter et relire des documents HTML directement dans Chrome. Il marche sur les rapports générés par IA, les fichiers locaux et les pages web. Pas de compte. Pas de serveur. Vos fichiers restent sur votre ordinateur.

POURQUOI
Les agents d'IA écrivent des rapports, des notes et des prototypes HTML en quelques secondes. Les corriger reste lent. On relance l'agent dix fois pour une coquille. Ou on colle le fichier dans un éditeur en ligne. La mise en page casse, il faut un compte, et l'agent perd le fil. Avec Gomme, le fichier HTML reste la seule source de vérité.

QUAND L'UTILISER
- On vous envoie un rapport .html à corriger, à compléter de captures ou dont les tableaux sont à reprendre.
- Vous voulez l'avis de collègues qui ne codent pas, ou qui n'ont pas Gomme.
- Vous relisez un prototype ou une page en ligne et voulez transmettre vos notes à un développeur ou à un agent.
- Vos documents sont confidentiels et ne doivent pas partir sur le serveur d'un tiers.

COMMENT ÇA MARCHE
- Ouvrir : ouvrez le fichier .html dans Chrome et cliquez sur Gomme (⌥⇧G / Alt+Maj+G).
- Modifier : cliquez dans le texte et tapez. Ajoutez des images ou des grilles légendées. Corrigez les tableaux. Les images sont réduites en WebP de 1600 px.
- Annoter : passez en mode Commenter. Sélectionnez un passage, une image ou un tableau, et écrivez votre question.
- Demander à l'IA : envoyez le texte sélectionné à l'assistant d'IA de votre choix, avec vos propres consignes enregistrées.
- Comparer : activez Afficher les changements. Vous voyez chaque mot changé depuis une version précédente. Gomme garde jusqu'à 10 versions dans son historique. Les images sont suivies par une courte empreinte, sans être copiées.
- Rendre : commentaires et versions sont rangés dans un bloc du fichier HTML. Un agent peut le lire, répondre aux commentaires ouverts et appliquer les changements validés. Si un agent réécrit le fichier pendant qu'il est ouvert, Gomme le voit avant d'enregistrer quoi que ce soit.
- Partager : exportez un fichier à relire. C'est un seul fichier .html, avec un bandeau et une case pour afficher les changements. Tout le monde peut le lire sans Gomme. Ou exportez un fichier à diffuser (⌘⇧S), sans aucune donnée de revue.

CE QUE VOUS Y GAGNEZ
- Privé par conception : ni compte, ni serveur, ni suivi, ni collecte de données. Rien ne quitte votre ordinateur, sauf si vous cliquez sur Rechercher ou Demander à l'IA.
- Des fichiers que les agents lisent : modifications, commentaires et historique sont dans le HTML. Pas de copier-coller.
- Des retours simples : chacun lit le fichier à relire dans son navigateur, sans extension. Avec Gomme, on peut répondre, valider ou restaurer.
- Dans votre langue : l'interface existe dans les 24 langues officielles de l'Union européenne.
- Une édition calme : vous modifiez librement. Aucun mode « suivi des modifications » n'encombre la page. Mise en forme et liens restent intacts. L'annulation couvre le texte, les images, les tableaux et la revue.
- Un enregistrement sûr : Gomme enregistre sur place. Il vous prévient si un collègue a le fichier ouvert, ou si le fichier a changé sur le disque. Dans les dossiers que Chrome protège, il télécharge une copie.

USAGES TYPES
- Retravailler un rapport de recherche généré par IA : reformuler, ajouter des captures en grilles de 1 à 4 colonnes, légender.
- Relire en équipe, chacun à son rythme : faites circuler un fichier à relire daté. Voyez les changements dans le panneau latéral de Chrome. Validez ou restaurez. Puis exportez un fichier à diffuser.
- Relire un prototype : activez Gomme sur une page de recette en ligne (seulement au clic). Annotez le texte. Exportez un fichier à relire et envoyez-le à un développeur ou à un agent.

CE QUE GOMME N'EST PAS
Gomme ne crée pas de sites. Ce n'est ni un outil d'édition à plusieurs en temps réel, ni un système complet de gestion de versions. Il compare le texte, pas la mise en forme ni les pixels des images. Il ne réenregistre pas une page hébergée sur son serveur : vous exportez une copie.
```

### Version longue (EN, référence)

```
Gomme lets you edit, comment on and review HTML documents right in Chrome. It works on AI-generated reports, local files and web pages. No account. No server. Your files stay on your computer.

WHY
AI agents write HTML reports, notes and prototypes in seconds. Fixing them is still slow. You ask the agent ten times to fix one typo. Or you paste the file into an online editor. The layout breaks, you need an account, and the agent loses track. With Gomme, the HTML file stays the one source of truth.

WHEN TO USE IT
- Someone sends you an .html report that needs edits, screenshots or table fixes.
- You want feedback from colleagues who don't code, or don't have Gomme.
- You review a prototype or a live page and want to send your notes to a developer or an agent.
- Your documents are private and must not go to someone else's server.

HOW IT WORKS
- Open: open the .html file in Chrome and click Gomme (⌥⇧G / Alt+Shift+G).
- Edit: click in the text and type. Add images or captioned grids. Fix tables. Images are resized to 1600 px WebP.
- Annotate: switch to Comment mode. Select a passage, an image or a table, and write your question.
- Ask AI: send the selected text to the AI assistant of your choice, with your own saved prompts.
- Compare: turn on Show changes. You see each word that changed since an earlier version. Gomme keeps up to 10 versions in its history. Images are tracked by a short fingerprint, not copied.
- Hand back: comments and versions sit in a block inside the HTML file. An agent can read it, answer open comments and apply accepted changes. If an agent rewrites the file while it is open, Gomme notices before it saves anything.
- Share: export a file to review. It is one .html file, with a banner and a box to show changes. Anyone can read it without Gomme. Or export a file to share (⌘⇧S), with no review data.

WHAT YOU GET
- Private by design: no account, no server, no tracking, no data collection. Nothing leaves your computer unless you click Search or Ask AI.
- Files agents can read: edits, comments and history live in the HTML. No copy and paste.
- Easy feedback: people read the file to review in their browser, with no extension. With Gomme, they can reply, accept or restore.
- In your language: the interface is available in all 24 official languages of the European Union.
- Calm editing: you edit freely. No track-changes mode clutters the page. Formatting and links stay intact. Undo covers text, images, tables and the review.
- Safe saving: Gomme saves in place. It warns you if a colleague has the file open, or if the file changed on disk. In folders Chrome protects, it downloads a copy.

TYPICAL USES
- Rework an AI-generated research report: fix the wording, add screenshots in grids of 1 to 4 columns, add captions.
- Review as a team, each at your own pace: pass a dated file to review around. See the changes in Chrome's side panel. Accept or restore. Then export a file to share.
- Review a prototype: turn Gomme on for a live test page (only when you click). Annotate the text. Export a file to review and send it to a developer or an agent.

WHAT IT IS NOT
Gomme does not build websites. It is not a live co-editing tool or a full version control system. It compares text, not styling or image pixels. It does not save a hosted page back to its server: you export a copy.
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

> Conserver sur l'appareil les réglages de l'utilisateur (langue de l'interface, thème, actions de la barre), son nom facultatif et un identifiant aléatoire de 4 caractères qui signe ses commentaires. chrome.storage.session garde aussi, le temps de la session, le nombre d'éléments à relire par onglet, pour ouvrir le panneau Revue au bon moment. Rien n'est envoyé ailleurs.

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

> No account needed. Open any web page, click the Gomme icon (or Alt+Shift+G): a bar appears at the bottom right. Click in the text and type to edit. Select words for the selection bar. Switch to Comment to add comments (side panel). Click Show changes in the side panel. Export HTML downloads a single file. For local .html files, turn on "Allow access to file URLs" in chrome://extensions > Gomme > Details.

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
- Captures 1280 × 800 : `store/screenshots/<code>/`, une série de trois par langue (édition et changements, panneau Revue, export en un fichier).
- Vidéo de démonstration : `store/gomme-demo.mp4`, à publier sur YouTube pour en coller le lien.
- Petite vignette promo 440 × 280 : `store/promo-440x280.png`.
- Textes de la fiche (descriptions détaillées dans `store/descriptions/`, 22 langues ; descriptions courtes dans `_locales`) et de l'onglet « Pratiques de confidentialité » : plus haut dans ce fichier.

**Envoi**
1. Tester l'archive : `chrome://extensions` → Charger l'extension non empaquetée, sur le dossier décompressé.
2. Dans le tableau de bord : envoyer l'archive, remplir la fiche, l'onglet confidentialité et les images.
3. Choisir la visibilité : « Non répertoriée » pour l'équipe (installation par lien seulement), ou « Publique ». « Privée » ne fonctionne que pour un domaine Google Workspace.
4. Soumettre. La revue prend en général quelques jours ; l'accès aux fichiers locaux peut demander une revue plus poussée.
5. Après publication : chaque utilisateur active une fois « Autoriser l'accès aux URL de fichier » (au premier clic sur un fichier local, le panneau de Gomme montre où).

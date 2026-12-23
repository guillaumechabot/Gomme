# Gomme

*Éditez, comparez, commentez. À plusieurs, sur n’importe quel HTML.*

Extension Chrome pour retoucher directement un fichier `.html` local : texte, images, grilles d'images avec légende, tableaux. Le fichier est enregistré en place, et un export produit un fichier unique à partager dans Teams.

## Installation (une fois)

1. Ouvrir `chrome://extensions` et activer le **Mode développeur** (en haut à droite).
2. Cliquer sur **Charger l'extension non empaquetée** et choisir ce dossier (`~/Tools/local-html-editor`).
3. Ouvrir les **Détails** de l'extension et activer **Autoriser l'accès aux URL de fichier**. Sans cette option, rien ne fonctionne sur les fichiers `file://`. En chargement non empaqueté elle est souvent déjà active ; installée depuis le store, elle est coupée. Dans ce cas, une page d'accueil s'ouvre à l'installation, et à chaque clic sur l'icône depuis un fichier local, avec un bouton qui mène au réglage. Chrome ne laisse aucune extension l'activer à la place de l'utilisateur.
4. Facultatif : épingler l'icône (le crayon bleu) dans la barre de Chrome.

Le raccourci ⌘⇧E est modifiable dans `chrome://extensions/shortcuts`.

## Sur une page web

L'extension fonctionne aussi sur les sites (`https://…`), mais **seulement après un clic sur l'icône** (ou ⌘⇧E). Avant ce clic, elle n'a aucun accès au site. Les pages internes de Chrome (`chrome://`, Web Store, PDF) restent inaccessibles : l'icône affiche alors un « ! ».

- L'édition, les images, les tableaux et la barre de sélection fonctionnent comme sur un fichier local.
- **Rien n'est enregistré sur le site.** Les modifications disparaissent au rechargement de la page.
- **Télécharger** (⌘S) produit une copie autonome dans le dossier Téléchargements, nommée « <titre de la page> (copie).html ». Les images que tu as ajoutées y sont intégrées. Les scripts du site sont retirés, pour qu'ils ne réécrivent pas la page à l'ouverture. Les styles et les images d'origine continuent de se charger depuis le site : la copie a donc besoin d'une connexion pour s'afficher correctement.
- **Exporter HTML** propose aussi les deux fichiers : **Version à relire** (« <titre> - 2026-12-21 14h32 - à relire.html », revue comprise et lisible sans Gomme) et **Version propre** (« <titre> - 2026-12-21 14h32 - à partager.html »). Comme la copie, ils chargent les styles et images d'origine depuis le site.
- **Prototype ou rapport hébergé : pas d'aller-retour par le navigateur.** Modifiez ou commentez, exportez la **Version à relire**, puis confiez-la à un collègue (ou à Claude Code) qui applique les changements dans le dépôt source. Gomme n'exporte pas de site entier.

**Alerte « site complexe »** : à l'activation, l'extension signale les pages où l'édition directe risque d'échouer ou d'être perdue :
- application web connue (Gmail, Google Docs, SharePoint, Outlook, Teams, Notion, Figma, Slack, réseaux sociaux…) ;
- page qui a déjà son propre éditeur ;
- page pilotée par un framework JavaScript (React, Angular, Vue…), qui peut effacer les modifications ;
- page très lourde (plus de 6 000 éléments) ;
- nombreux composants isolés (Shadow DOM), cadres (iframes) ou zones dessinées (canvas), dont le contenu n'est pas modifiable ;
- page qui se modifie toute seule pendant les 3 secondes qui suivent l'activation.

L'alerte n'empêche rien : c'est un avertissement.

## Utilisation

1. Ouvrir le fichier `.html` dans Chrome, puis cliquer sur l'icône de l'extension (ou ⌘⇧E). La barre apparaît en bas à droite.
2. Modifier le texte directement. Les synthèses repliables (`<details>`) se déplient pendant l'édition et reprennent leur état d'origine à l'enregistrement.
3. Pour les images, au choix : **coller** une capture (⌘V), **glisser** un fichier, ou **sur une ligne vide, cliquer sur le +** qui apparaît dans la marge, puis sur l'icône Image (plusieurs images choisies forment une grille, qui prend la place de la ligne vide). ⇧⌘U ouvre aussi le choix d'images. Échap referme la rangée du +.
   - Les images sont redimensionnées à 1600 px maximum et converties en WebP.
   - L'image est posée **au curseur** : après le paragraphe où il se trouve, avant ce paragraphe si le curseur est tout au début, à la place d'une ligne vide. Dans une liste, celle-ci est coupée à l'élément du curseur (une liste numérotée reprend sa numérotation après l'image).
   - Cliquer sur une image la sélectionne et ouvre ses outils : monter ou descendre dans le document (⌥↑ ⌥↓), déplacer dans la grille (⌥← ⌥→), ajouter des images (ce qui crée une grille), choisir 1 à 4 colonnes, dupliquer, supprimer.
   - Pour la placer ailleurs, **la glisser** : un trait bleu indique où elle sera posée, Échap annule. Une image dans une grille déplace la grille entière. Un déplacement s'annule avec ⌘Z.
   - Pour la légende, cliquer sous l'image et taper. Une légende laissée vide n'est pas enregistrée.
   - Une image glissée ou collée sur une image sélectionnée s'ajoute à côté, dans la même grille.
4. **Barre de sélection** (dans l'esprit de PopClip) : sélectionne du texte à la souris (glisser, double ou triple clic, Maj+clic) et une petite barre sombre apparaît au-dessus.
   - Par défaut, volontairement court : **Commenter** · **Demander à l'IA** · **Rechercher** · **B** *I* · Lien, puis ⋯ (Plus). Dans la barre, les actions sont toujours en icônes seules (leur nom s'affiche au survol) ; dans Plus, toujours icône + texte. Couper, copier et coller passent par ⌘X ⌘C ⌘V.
   - **Demander à l'IA** ouvre la liste de vos consignes (« Clarifier ce texte », « Réécrire plus court »…). L'assistant choisi (Claude par défaut, ChatGPT, Gemini, Le Chat, Perplexity ou une adresse personnalisée) s'ouvre dans un nouvel onglet avec la consigne puis le texte sélectionné. Gemini n'accepte pas de texte dans l'adresse : Gomme copie la demande, ouvre Gemini, et vous collez. ⚠︎ Le texte part chez l'éditeur de l'assistant : sur un document client, utilisez un outil autorisé par votre entreprise.
   - Le reste est rangé dans **⋯ (Plus)**, en liste : Surligner (`<mark>` ; recliquer pour retirer), **Titre** (Paragraphe, Titre 2, Titre 3 : des balises nues, qui prennent le style que le document prévoit déjà, sans classe ajoutée), Souligné, Casse, Guillemets, Texte brut, Coller sans format, Retirer les espaces, Supprimer. Couper, Copier et Coller y sont aussi, désactivés. Ce qui va dans la barre ou dans Plus se règle dans les réglages.
   - Un **appui long** (0,5 s) sans sélection, en mode Éditer, propose **Ajouter une image** à cet endroit. Pour coller : ⌘V (⇧⌘V sans mise en forme).
   - Au clavier : ⌘⇧K ouvre la barre, ← → choisit une action, ↓ ↑ ouvre ou ferme un sous-menu, ↵ valide, Échap ferme. En mode souris, n'importe quelle touche la ferme.
   - Toutes ces actions s'annulent avec ⌘Z. Les transformations de casse conservent le gras et les liens.
   - Coller depuis la barre (action désactivée par défaut) passe par l'autorisation presse-papiers de Chrome, demandée la première fois ; sinon, ⌘V. Gomme ne demande plus l'accès au presse-papiers à l'installation.
5. Dans un tableau, une petite barre propose d'ajouter (+) ou supprimer (−) des lignes et des colonnes. Tab passe à la cellule suivante, et ajoute une ligne quand on est dans la dernière cellule.
6. **Enregistrement automatique** : quelques secondes après chaque modification, et quand vous quittez l'onglet, Gomme écrit le document et ses images dans son dossier ; le statut affiche « Enregistré à hh:mm » et la petite gomme du logo frotte. La première fois, le statut propose « Activer l'enregistrement automatique » : un clic, une fenêtre explique la démarche, puis Chrome demande de choisir **le dossier du document** (Gomme vérifie que c'est le bon). Si le fichier a changé sur le disque, ou si quelqu'un d'autre l'édite, l'enregistrement se met en pause et pose la question ; le statut « Enregistrement en pause · reprendre » relance. ⌘S enregistre tout de suite.
6 bis. **Document posé directement dans Téléchargements, Bureau ou Documents** : Chrome refuse de donner ces dossiers en entier (ainsi que le dossier personnel). Gomme relie alors **le fichier lui-même** : une seule question, puis le sélecteur de fichiers de Chrome, ouvert au bon endroit. L'enregistrement automatique fonctionne de la même façon ; les images ajoutées sont intégrées au HTML (il n'y a pas de dossier `img/` où les écrire), et l'avertissement « quelqu'un d'autre édite ce document » n'est pas disponible. Pour retrouver le fonctionnement complet, rangez le document dans un sous-dossier (par exemple `Téléchargements/Gomme/`).
6 ter. **Document dans OneDrive (Mac), une pièce jointe Outlook ou Teams, ou AppData (Windows)** : Chrome refuse d'enregistrer dans ces dossiers, même le fichier seul (sur Mac, ils sont tous dans `~/Library`). Gomme n'ouvre donc aucun sélecteur : ⌘S télécharge une copie, et le statut affiche « Non enregistré · télécharger une copie ». Pour enregistrer en place, travaillez sur une copie rangée ailleurs (par exemple `Documents/Gomme/`), puis replacez-la dans OneDrive.
7. **Exporter HTML** (bouton de la barre) propose deux versions. **Version à relire** crée `<nom> - 2026-12-21 14h32 - à relire.html` (date et heure de l'export ; en anglais `… 14.32 - to review.html` ; une date ou un suffixe déjà présents sont remplacés), un seul fichier avec les images intégrées, qui garde toute la revue. Avec Gomme, les relecteurs répondent aux commentaires, et l'auteur valide ou restaure les changements. Sans Gomme, le fichier reste lisible : un bandeau en tête (nombre de changements et de commentaires, case « Afficher les changements »), un numéro après chaque passage commenté et la liste des commentaires à la fin. Avec Gomme installé, le fichier s'affiche d'abord de la même façon ; dès que vous activez Gomme, ce bandeau et cette liste laissent la place à la Revue, qui montre les changements de l'auteur (comparés à la version d'avant l'export) puis les vôtres. Gomme ne les enregistre jamais. Dans un tableau, une ligne supprimée ou ajoutée en entier compte pour un seul changement, et une cellule modifiée montre son texte en rouge et bleu, dans la cellule. Si c'est vous qui avez exporté ce fichier, la Revue en montre un aperçu en lecture seule (« Inclus dans cet export ») : les changements envoyés, sans Valider ni Restaurer. Pour corriger, modifiez le document de travail puis réexportez ; dès que vous modifiez le fichier à relire lui-même, il redevient un document normal. **Version propre** (⇧⌘S), sans changements ni commentaires, crée `<nom> - 2026-12-21 14h32 - à partager.html` (en anglais `… 14.32 - to share.html`), pour Teams ou un e-mail. Si le fichier contient encore des suggestions de l'ancien mode Suggérer, une fenêtre le signale avant cet export. Sur une page web, les deux fichiers sont proposés, nommés d'après le titre de la page.

Tous les raccourcis sont dans les **réglages**, section Raccourcis, rangés par thème (Général, Revue, Texte, Images, Tableaux, Barre de sélection) : ⌘/ y mène directement.

## Relire à plusieurs

La barre du bas, à droite, se lit en trois blocs : identité (logo et témoin d'enregistrement) · modes, en groupe de boutons · Revue, Exporter HTML et réglages. Le témoin est vert quand tout est enregistré, ambre si le document est modifié ou pas encore relié au fichier. Le détail (heure, emplacement) est dans l'infobulle. Au premier passage sur un fichier, « Activer l'enregistrement automatique » s'affiche à côté du logo ; un clic suffit. Survoler le logo fait tomber quelques miettes. Le compteur de la Revue est toujours affiché (0 par défaut, orange dès qu'il y a un changement ou un commentaire ouvert). Les infobulles ont toutes la même taille, jamais en capitales. Annuler et rétablir restent au clavier (⌘Z, ⇧⌘Z). À chaque enregistrement, la gomme du logo frotte et lâche quelques miettes. De petits sons accompagnent les gestes (changer de mode, ouvrir le menu Exporter, exporter, enregistrer avec ⌘S), jamais l'enregistrement automatique ; ils sont synthétisés sur place, sans fichier, et se coupent dans Réglages › Général › Sons. Les modes sont des touches franches, façon appareil : la touche active est inversée (noir, texte blanc) avec un petit témoin, et le bloc noir glisse d'un mode à l'autre. Au survol, chaque mode décrit ce qu'il fait. Pour arrêter l'édition : l'icône de Gomme ou ⇧⌘E. Les animations sont coupées si le système demande de les réduire.

La barre propose deux modes :

| Mode | Ce que fait la frappe | Pour qui |
|---|---|---|
| **Éditer** | Modification directe : couper, réécrire, ajouter des images, sans rien tracer pendant la frappe | Tout le monde |
| **Commenter** | Le texte n'est plus modifiable. Sélectionnez un passage, puis « Commenter » dans la barre de sélection (ou ⌘⌥M). Ou, sans rien sélectionner, cliquez sur le petit **+** qui apparaît dans la marge du paragraphe survolé : le commentaire porte sur tout le paragraphe | Les relecteurs |

- **Votre nom** n'est jamais demandé. Par défaut, vous signez avec une **ville d’Europe** tirée au hasard pour vous, une fois pour toutes (« Lisbon », « Gdańsk », « Sintra »… 97 villes au total) : rien ne la relie à vous. Si un autre relecteur porte déjà cette ville dans le document, Gomme prend la suivante. Pour mettre votre nom, cliquez sur la ville en haut du panneau Revue (ou dans les réglages), tapez, puis ↵ (Échap annule ; un champ vide revient à la ville). Le nom est mémorisé par l'extension. Un nom ajouté ensuite ne s'applique qu'aux nouveaux commentaires et aux nouvelles versions : les précédents gardent leur signature.
- **Identifiant interne** : chaque commentaire et chaque version portent aussi un identifiant aléatoire de 4 caractères, qui ne dit rien de vous. Il sert à reconnaître votre propre version même si votre signature change, et à distinguer deux relecteurs qui auraient la même.
- **Panneau Revue** (icône de panneau latéral, à droite des modes, avec le nombre d'éléments ouverts) : il s'ouvre dans le **panneau latéral de Chrome**, à droite, qui pousse la page au lieu de la recouvrir, comme l'extension Claude. Chrome n'affiche qu'un panneau latéral à la fois : ouvrir la revue remplace celui qui est ouvert (Claude, par exemple), et inversement. Le panneau suit l'onglet actif : sur un onglet sans document en cours d'édition, il l'indique. Il **s'ouvre d'office** quand vous activez l'édition (clic sur l'icône ou ⌘⇧E) d'un document qui a déjà des changements ou des commentaires ouverts : Chrome n'ouvre le panneau latéral qu'en réponse à un clic, jamais tout seul au chargement de la page. On le ferme avec la croix de Chrome, en haut du panneau. Si Chrome refuse de l'ouvrir, la revue s'affiche dans la page comme avant. Il liste les changements, puis les commentaires dans l'ordre du document. Pour chaque élément :
  - un clic sur la carte amène au passage concerné ;
  - changements : **Valider** (le garder ; il quitte la liste tant qu'il ne bouge plus) ou **Restaurer** (revenir au texte de la version de référence), ou **Tout valider** ;
  - commentaires : **Répondre** (⌘↵ pour envoyer), **Résoudre** / **Rouvrir**, supprimer ;
  - les commentaires résolus sont masqués par défaut.
- Un clic sur un passage commenté dans le document ouvre son commentaire.
- **Tout est dans le fichier HTML** : versions et commentaires dans un bloc de données, chaque bloc de texte repéré par un attribut `data-lhe-b`. Claude peut les lire (« réponds aux commentaires ouverts »).
- **La Version propre** (⇧⌘S) retire toute la revue : versions, repères, commentaires.
- **Annuler (⌘Z)** fonctionne aussi pour les commentaires, les validations et les restaurations.

**Historique des versions.** On édite librement, on lit le résultat propre, et on affiche les changements à la demande.
- **Versions** : Gomme garde l'état du texte au moment de chaque export « Version à relire », sous votre nom. Au tout premier passage sur un document, son état devient la « version d'origine ». Rien n'est pris à l'enregistrement automatique.
- **Poids** : seul le texte est gardé, par bloc. Une image n'est gardée que sous forme d'empreinte courte, jamais en entier. Le fichier garde les 10 dernières versions.
- **Référence** : par défaut, votre dernière version. Vous voyez donc ce que les autres ont changé depuis votre export. « Comparer avec » permet de passer à la dernière version du fichier. Quand quelqu'un d'autre a exporté après vous, le compteur de la Revue l'indique dès l'ouverture, et le panneau s'ouvre au clic sur l'icône de Gomme.
- **Afficher les changements** (panneau Revue) : en rouge barré ce qui a été retiré, en vert ce qui a été ajouté, au mot près ; un bloc supprimé réapparaît barré à sa place. Pendant l'affichage, la page est en **lecture seule** ; Échap ou un mode revient au texte.
- **Sans Gomme** : le fichier à relire porte une case « Afficher les changements (n) » dans son bandeau. Décochée, le document se lit proprement ; cochée, les changements apparaissent en rouge et vert. Aucun script : du CSS seulement.
- **Anciens fichiers** : les suggestions de l'ancien mode Suggérer (`<ins>` / `<del>`) restent lisibles. Le panneau Revue propose de toutes les accepter ou toutes les refuser.

**Verrou d'édition.** Quand vous éditez, l'extension écrit un petit fichier caché à côté du document (`.<nom>.html~<votre-signature>-<identifiant>.lock`), rafraîchi toutes les 4 minutes. Il est supprimé quand vous terminez, et ignoré au bout de 15 minutes s'il n'est plus rafraîchi.
- **À l'activation**, vous êtes prévenu si quelqu'un d'autre édite, ou si le fichier a été modifié depuis l'ouverture de la page (rechargez alors avant d'éditer).
- **La barre** affiche « · Marie aussi » tant que l'autre personne est présente.
- **À l'enregistrement**, une confirmation est demandée si quelqu'un d'autre édite.

Le verrou dépend de la synchronisation OneDrive, qui a du retard : c'est un signal entre vous, pas une protection. La protection réelle reste la détection d'un fichier modifié sur le disque au moment d'enregistrer.

**Flow conseillé :**
1. Une seule personne tient la plume, en mode Éditer.
2. Elle exporte la « Version à relire » et l'envoie.
3. Les relecteurs modifient directement ou commentent, puis exportent à leur tour.
4. Au retour, elle affiche les changements dans la Revue, valide ou restaure, puis exporte la « Version propre ».

## Réglages

La page, sur une colonne centrée, commence par un en-tête (le logo en grand, le statut d'enregistrement et « Rétablir les réglages par défaut »), puis **quatre onglets** : **Général** (langue, thème, taille, aperçu de la barre de sélection), **Barre de sélection** (actions, groupe Plus, réglages de Rechercher et de l'IA), **Auteur** (nom) et **Raccourcis**.

Clic droit sur l'icône de l'extension → **Réglages de Gomme** (ou **Options**), menu **⋯** en haut à droite du panneau Revue → « Réglages de l'extension… », ou le bouton **Réglages** (roue dentée) à droite de la barre du bas. ⌘/ ouvre directement la section Raccourcis. Le même menu ⋯ permet aussi de changer de **langue** directement. Chaque changement est enregistré aussitôt et appliqué aux pages ouvertes, sauf la langue, appliquée au prochain chargement de la page. Les réglages, le nom et l'identifiant suivent votre compte Chrome (synchronisation Chrome) : vous les retrouvez sur vos autres ordinateurs.

Le même clic droit sur l'icône propose aussi **Ouvrir le panneau Revue**, qui marche à coup sûr même si Chrome refuse de l'ouvrir depuis la page.

- **Nom** : celui qui signe vos versions et commentaires. Vide, vous signez avec votre ville (affichée en grisé dans le champ). C'est le même réglage que le nom modifiable en haut du panneau Revue.
- **Langue** : français ou anglais, pour toute l'interface (barre, panneau Revue, messages, aide, pages de l'extension).
- **Apparence** : thème Auto (suit le système), Clair ou Sombre, et taille de l'interface (trois crans). La barre de sélection reste sombre dans tous les thèmes. Un aperçu montre la barre de sélection telle qu'elle apparaîtra.
- **Barre de sélection** : glisser les actions par leur poignée pour les réordonner, et les ranger dans **Plus (⋯)** ou les en sortir : Plus affiche son contenu juste en dessous, en retrait. Au clavier, sur la poignée : ⌥↑ ⌥↓ pour réordonner, ⌥→ pour ranger dans Plus, ⌥← pour en sortir. L'interrupteur désactive une action (ou Plus en entier). La roue dentée n'existe que là où il y a quelque chose à régler : pour Rechercher, le moteur (Google, DuckDuckGo, Bing, Qwant, Ecosia) ou une adresse personnalisée avec `***` à la place du texte recherché ; pour Demander à l'IA, l'assistant, l'adresse personnalisée et vos consignes (une par ligne). Les réglages d'actions d'avant la version 2.0 sont remis une fois aux nouveaux défauts, plus courts ; ceux de la version 2.0 gardent leurs actions actives dans la barre, et le reste passe dans Plus. En mode Commenter, la barre ne garde que les actions qui ne modifient pas le texte, dans le même ordre.
- **En haut à droite** : le statut d'enregistrement (« Enregistrement automatique », puis « Enregistré à hh:mm ») et **Rétablir les réglages par défaut**, qui remet l'apparence et les actions d'origine (la langue et le nom sont conservés).
- **Raccourcis** : la liste complète, par sections. Le raccourci qui active Gomme (⌘⇧E) se change dans les raccourcis des extensions de Chrome (lien dans la section).

## Garde-fous

- **Historique** : ⌘Z / ⇧⌘Z annulent la frappe, mais aussi les insertions d'images, les grilles et les modifications de tableau.
- **Avant de quitter** : Chrome prévient si des modifications ne sont pas enregistrées.
- **Conflit** : si le fichier a été modifié sur le disque depuis son ouverture (par Claude Code, par exemple), une fenêtre le signale avant d'enregistrer : « Remplacer par ma version » ou « Ne pas enregistrer ». Même principe si quelqu'un d'autre édite le document.
- **Collage depuis Word ou Teams** : les styles sont retirés, et seuls restent la structure (titres, listes, gras, liens, tableaux) et les classes utiles. ⇧⌘V colle en texte brut.
- **JavaScript** : un avertissement apparaît si le document charge des scripts externes (graphiques, diagrammes), parce que l'enregistrement fige l'état affiché de la page.

## Limites connues

- **Mise à jour de Gomme avec des documents ouverts** : l'ancienne version reste dans la page, coupée de l'extension. Au clic suivant sur l'icône, la nouvelle version prend le relais (les modifications non enregistrées restent dans la page) ; le panneau Revue et les réglages demandent de recharger la page si on les utilise avant.

- Les images supprimées du document restent dans `img/` : leurs fichiers ne sont pas effacés automatiquement.
- Les déplacements d'images et les coupures de liste ont leur propre historique, à côté de celui de Chrome. Tout s'annule, mais si l'on alterne beaucoup ces opérations avec de la frappe, l'ordre des ⌘Z peut ne pas être strictement chronologique, et ⇧⌘Z peut ne pas rejouer un déplacement.
- Une image copiée puis collée dans un **autre** document avant d'avoir été enregistrée ne s'affichera pas correctement là-bas. Il faut d'abord enregistrer le premier document.
- Si Chrome refuse l'accès au dossier (certains dossiers système sont protégés), l'enregistrement télécharge à la place une version autonome du document.
- L'autorisation sur le dossier peut être redemandée après un rechargement de la page : c'est un clic sur « Autoriser ».
- **Premier enregistrement** : une seule question, « Enregistrer directement dans « rapport.html » ? Vos modifications seront enregistrées automatiquement. » **Enregistrer dans le fichier** relie le document (Chrome demande son dossier une fois). **Pas maintenant (télécharger une copie)** télécharge une copie autonome, images intégrées ; le fichier d'origine ne change pas, et ⌘S télécharge directement jusqu'à la fin de la session. Un clic sur « Activer l'enregistrement automatique » repose la question.
- **Choix du dossier** : Chrome n'ouvre pas son sélecteur sur un chemin donné, seulement sur un dossier déjà autorisé ou sur le Bureau, les Documents ou les Téléchargements du Mac. Gomme s'en sert : si un dossier parent a déjà été choisi (par exemple `~/Tools`), les documents qu'il contient sont reliés sans sélecteur, avec au plus une demande d'accès. Sinon, le sélecteur s'ouvre dans le dossier déjà relié le plus proche. Choisir un dossier parent une fois fait donc gagner du temps pour tous les documents en dessous.
- **Changements affichés** : la comparaison porte sur le texte. Dans un bloc modifié, le gras et les liens sont masqués tant que l'affichage est actif ; ils reviennent intacts ensuite. **Restaurer** remet le texte de la version, sans sa mise en forme. Une image modifiée est signalée, mais ne se restaure pas (seule son empreinte est gardée).
- **Changements dans les tableaux** : signalés cellule par cellule, sans rouge et vert à l'intérieur ni restauration.
- **Qui a changé quoi** : un changement est rattaché à la version de référence, pas à une personne. Si deux personnes ont modifié le fichier entre deux exports, leurs changements apparaissent ensemble.
- **Annulation de la revue** : elle restaure le contenu de la page. Si le document contient ses propres scripts (sommaire actif, par exemple), ils peuvent cesser de réagir jusqu'au prochain rechargement.
- **Verrou** : il n'est posé qu'une fois le dossier autorisé, c'est-à-dire après un premier enregistrement depuis ce navigateur.

## Publier sur le Chrome Web Store

Tout est prêt dans `store/` : la fiche à copier ([store/LISTING.md](../store/LISTING.md), en français et en anglais), les captures 1280 × 800 (`store/screenshots/`) et `store/build.sh`, qui construit l'archive à envoyer (`store/dist/gomme-<version>.zip`, seulement les fichiers de l'extension).

- **Objectif unique** (à déclarer) : éditer et relire à plusieurs un document HTML (fichier local ou page web), directement dans Chrome.
- **Politique de confidentialité** : [PRIVACY.md](../PRIVACY.md), en français et en anglais, en ligne à https://guillaumechabot.github.io/gomme-privacy/ (page `store/privacy/index.html`, dépôt public `guillaumechabot/gomme-privacy`).
- **Justification des permissions** :
  - `activeTab` et `scripting` : activer l'éditeur sur l'onglet où l'utilisateur clique sur l'icône, et seulement à ce moment ;
  - `storage` : conserver les réglages, le nom et l'identifiant ;
  - `sidePanel` : afficher la revue dans le panneau latéral ;
  - `contextMenus` : entrées « Panneau Revue » et « Réglages » dans le clic droit sur l'icône ;
  - accès aux fichiers (`file:///*.html`) : éditer les fichiers HTML locaux ; option activée par l'utilisateur lui-même.
- **Code distant** : aucun. Tout le code est dans l'extension ; pas d'`eval`. Les pages de l'extension ont une politique de sécurité (CSP) explicite.
- **Données** : aucune collecte. Le texte sélectionné n'est envoyé au moteur de recherche ou à l'assistant IA choisi qu'à la demande de l'utilisateur.
- **Version minimale de Chrome** : 116 (panneau latéral). La fermeture du panneau utilise `sidePanel.close()` à partir de Chrome 141.

## Icônes

Les icônes viennent de [Remix Icon](https://remixicon.com) (v4.9.1, Remix Icon License 1.0 : utilisation dans un produit autorisée, sans attribution obligatoire). Elles sont copiées dans le code (`content.js`, `options.js`, `options.html`), sans bibliothèque à charger. La Revue utilise `layout-column-fill` retourné : un carré à moitié plein à droite.

## Contenu du dossier

- `manifest.json` : déclaration de l'extension (Manifest V3).
- `background.js` : relaie le clic sur l'icône et le raccourci vers la page.
- `content.js` : tout l'éditeur (interface en Shadow DOM, édition, images, tableaux, enregistrement).
- `settings.js` : réglages par défaut et catalogue des actions, partagés entre l'éditeur et la page de réglages.
- `i18n.js` : traduction anglaise de l'interface de l'éditeur (texte français → anglais).
- `options.html` / `options.js` : la page de réglages.
- `sidepanel.html` / `sidepanel.js` : le panneau latéral de Chrome qui affiche la revue (contenu calculé par l'éditeur, nettoyé avant affichage).
- `PRIVACY.md` : politique de confidentialité (FR / EN), pour le Chrome Web Store.
- `welcome.html` / `welcome.js` : la présentation, un carrousel de 8 étapes avec de petites scènes animées (sélection, modes, Revue et export avec ou sans la revue, enregistrement, images, réglages, démarrage, accès aux fichiers). Ouverte à l'installation, sur l'étape « accès » quand il manque, et depuis les réglages (« Revoir la présentation »).
- `icons/` : les icônes de l'extension.

# Traduire Gomme

Consigne pour traduire l'interface et les textes du store dans une nouvelle langue.

## Ce qu'il faut traduire

| Quoi | Source | Résultat |
|---|---|---|
| Interface (392 textes) | `locales/_source.json` | `locales/<code>.json` |
| Nom, description, menus (7 textes) | `_locales/fr/messages.json` | `_locales/<dossier Chrome>/messages.json` |
| Fiche du Chrome Web Store | `store/LISTING.md` | à coller dans le tableau de bord du store |

Langues : voir `LANGS` dans `i18n.js`. Codes et dossiers :

| Code | Langue | Dossier `_locales` | Pluriels à fournir |
|---|---|---|---|
| bg | Български | bg | one, other |
| cs | Čeština | cs | one, few, other |
| da | Dansk | da | one, other |
| de | Deutsch | de | one, other |
| el | Ελληνικά | el | one, other |
| es | Español | es | one, other |
| et | Eesti | et | one, other |
| fi | Suomi | fi | one, other |
| ga | Gaeilge | aucun (pas dans Chrome) | one, two, few, many, other |
| hr | Hrvatski | hr | one, few, other |
| hu | Magyar | hu | one, other |
| it | Italiano | it | one, other |
| lv | Latviešu | lv | zero, one, other |
| lt | Lietuvių | lt | one, few, other |
| mt | Malti | aucun (pas dans Chrome) | one, two, few, many, other |
| nl | Nederlands | nl | one, other |
| pl | Polski | pl | one, few, many |
| pt | Português (Portugal) | pt_PT | one, other |
| ro | Română | ro | one, few, other |
| ru | Русский | ru | one, few, many |
| sk | Slovenčina | sk | one, few, other |
| sl | Slovenščina | sl | one, two, few, other |
| sv | Svenska | sv | one, other |
| ar | العربية | ar | zero, one, two, few, many, other |

## Format de `locales/<code>.json`

Un objet : la clé est le texte français exact (`key` dans la source), la valeur est la traduction.

```json
{
  "Éditer": "Bearbeiten",
  "Enregistré à {time}": "Gespeichert um {time}"
}
```

Chaque entrée de `_source.json` donne :

- `key` : le texte français, à recopier tel quel comme clé ;
- `en` : la version anglaise de référence ;
- `where` : où le texte apparaît (fichier et ligne, ou table de textes) ;
- `vars` : les `{variables}` à garder ;
- `plural` et `pair` : forme singulier (`one`) ou pluriel (`other`) d'une paire ;
- `note` : une consigne particulière, quand il y en a une.

## Règles

1. **Garder chaque `{variable}`** telle quelle, sans la traduire, à la place que demande la phrase.
2. **Pluriels.** Pour chaque texte `"plural": "other"`, la valeur est un objet avec les catégories de la langue (colonne « Pluriels à fournir ») :
   ```json
   "{n} commentaires": { "one": "{n} komentarz", "few": "{n} komentarze", "many": "{n} komentarzy" }
   ```
   Les textes `"plural": "one"` sont alors inutiles : la forme `one` de l'objet est celle affichée pour 1. Dans plusieurs langues (russe, croate, letton, lituanien…), `one` sert aussi pour 21, 31, 101 : mettez `{n}` dans chaque forme plutôt qu'une phrase au singulier sans nombre. Pour les langues à deux formes (`one`, `other`), deux textes simples suffisent aussi.
3. **Interface courte.** Mêmes longueurs que l'anglais autant que possible. Boutons : un verbe. Pas de point final sur les libellés.
4. **Typographie de la langue** : guillemets (« », „ “, “ ”…), espaces, deux-points.
5. **macOS** : en bulgare, estonien, letton, lituanien, irlandais et maltais, macOS n'est pas traduit : citer ses libellés en anglais (« System Settings › Privacy & Security › Files & Folders »).
6. **Ne pas traduire** : Gomme, HTML, GitHub, Chrome, `img/`, `.html`, les symboles de raccourcis (⌘, ⇧, ⌥, Alt) ; « Ctrl+ » et « Maj+ » se traduisent (note dans la source), « Lisbon ».
7. **Forme d'adresse** : celle de Chrome dans la langue (vouvoiement en allemand, tutoiement en espagnol, roumain…), la même partout. Ton neutre et direct.
8. **Termes constants** dans toute l'interface (glossaire ci-dessous).

## Glossaire

| Français | Anglais | Ce que c'est |
|---|---|---|
| Éditer | Edit | Mode où l'on modifie le texte |
| Commenter | Comment | Mode où le texte est verrouillé, on ne fait que commenter |
| Revue | Review | Panneau qui liste changements et commentaires |
| changement | change | Une modification suivie (ajout, suppression) |
| Valider | Accept | Garder un changement |
| Restaurer | Restore | Revenir au texte d'origine |
| Version à relire | Review copy | Fichier exporté avec changements et commentaires |
| version propre | clean copy | Fichier exporté sans rien de suivi |
| Exporter | Export | Créer l'un des deux fichiers |
| Barre de sélection | Selection bar | Barre qui apparaît sur le texte sélectionné |
| Plus | More | Sous-menu (⋯) de la barre de sélection |
| Réglages | Settings | Page des réglages de l'extension |
| Présentation | Tour | Visite guidée en 8 étapes |

## Déroulé avec /translation-quality

1. Lancer `/translation-quality` sur `locales/_source.json`, une langue à la fois ou par lots.
   - Phase 1 (traduction) : produire `locales/<code>.json` au format ci-dessus.
   - Phase 1B (terminologie) : le glossaire ci-dessus fait foi.
   - Phases 2 et 3 (relecture, révision) : inchangées.
   - Phase 4 (mise en page .docx/.pdf) : remplacée par les deux contrôles ci-dessous.
2. Contrôler : `node tools/i18n/check.js <code>` (ou `LOCALES_DIR=<dossier> node tools/i18n/check.js <code>` sur un espace de travail) (clés, variables, pluriels, longueurs, `_locales`).
3. Tester la mise en page : `node tools/i18n/layout-test.js <code>` puis ouvrir `tools/i18n/report/index.html`.
4. Corriger, recommencer 2 et 3 jusqu'à zéro erreur.
5. Faire relire par une personne de langue maternelle, au moins pour l'arabe.

## Après un changement de texte dans le code

```bash
node tools/i18n/extract.js   # met à jour locales/_source.json
node tools/i18n/pseudo.js    # régénère les pseudo-langues de test
node tools/i18n/check.js     # liste ce qui manque dans chaque langue
```

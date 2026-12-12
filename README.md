# V2 FMSLife_Pack

C'est le composant Discourse unique de FMSLife.fr. Il regroupe les 12 anciens composants maison, plus le module « compo tactique ». Chaque partie est un **module** qu'on peut activer ou désactiver.

## Activer ou désactiver un module
Dans Discourse : Admin → Personnaliser → Composants → **V2 FMSLife_Pack** → **Réglages**, puis cocher ou décocher `module_…`.
Un module désactivé n'envoie plus aucun CSS aux visiteurs (ni aucun traitement JavaScript pour la compo tactique).

| Réglage | Fichier(s) | Rôle | Ancien composant |
|---|---|---|---|
| `module_category_box_title` | `scss/category-box-title.scss` | titres des boîtes de catégorie | FMSLife_Category_Box_Title |
| `module_custom_grid_thumbnails` | `scss/custom-grid-thumbnails.scss` | grille de vignettes des sujets | FMSLife_Custom_Grid_Thumbnails |
| `module_custom_league_table` | `scss/custom-league-table.scss` | tableaux de championnat personnalisés | FMSLife_Custom_League_Table |
| `module_custom_skin_stories` | `scss/custom-skin-stories.scss` | habillages des stories (≈ 930 Ko : le plus lourd) | FMSLife_Custom_Skin_Stories |
| `module_download_button` | `scss/download-button.scss` | boutons de téléchargement | FMSLife_Download_button |
| `module_electric_menu` | `scss/electric-menu.scss` | menus Electric (boutons de navigation colorés) | FMSLife_Electric_Menu |
| `module_emoji` | `scss/emoji.scss`, `scss/emoji-mobile.scss` | taille et rendu des émojis custom | FMSLife_Emoji |
| `module_groot_player_face` | `scss/groot-player-face.scss`, `scss/groot-player-face-desktop.scss` | visages de joueurs (images dans `assets/`) | FMSLife_Groot_player_face |
| `module_jelly_classement` | `scss/jelly-classement.scss` | tableaux de classement Jelly | FMSLife_Jelly_Classement |
| `module_jelly_table` | `scss/jelly-table.scss` | tableaux Jelly par club | FMSLife_Jelly_Table |
| `module_jelly_wt_table` | `scss/jelly-wt-table.scss` | tableaux World Tour | FMSLife_Jelly_WT_Table |
| `module_progress_bar` | `scss/progress-bar.scss` | barres de progression | FMSLife_Progress_bar |
| `module_compo_tactique` | `scss/compo-tactique.scss`, `javascripts/discourse/api-initializers/fms-compo-tactique.js`, `locales/` | terrain avec 11 pions à partir de la balise `[wrap=compo]`, et bouton ⚽ dans l'éditeur | nouveau (V2) |

## Modifier un module
1. Ouvrir le fichier du module dans `scss/`. Son contenu est entouré d'un `@if $module_… == "true" { … }` : il faut écrire **à l'intérieur** de ce bloc.
2. Faire un commit, puis un push sur GitHub.
3. Dans Discourse : page du composant → **Mettre à jour**.

## Règles à respecter
- **Ne pas changer l'ordre des `@import`** dans `common/common.scss`, `desktop/desktop.scss` et `mobile/mobile.scss`. C'est l'ordre de chargement d'origine, et il garantit un rendu identique.
- Le test d'un module s'écrit `== "true"`. Discourse transmet les réglages sous forme de texte, et en Sass le texte `"false"` compte comme vrai.
- Les `@import url(...)` de polices Google doivent rester **en tête** de `common/common.scss`. Sass n'autorise pas à les rendre conditionnels : ils restent donc chargés même si le module qui s'en sert est désactivé.
- **Ajouter une image** : la placer dans `assets/`, la déclarer dans `about.json` (`"nom": "assets/fichier.png"`), puis l'utiliser en SCSS avec `url($nom)`.
- **Ajouter un module** : créer `scss/mon-module.scss` avec son bloc `@if $module_mon_module == "true" { … }`, ajouter le réglage dans `settings.yml` et l'`@import` dans `common/common.scss`.

## Compo tactique (`module_compo_tactique`)
À écrire dans un message (ou insérer avec le bouton ⚽ de l'éditeur) :

```text
[wrap=compo schema=4-3-3 titre="Mon XI"]
1 Donnarumma
2 Hakimi, 5 Marquinhos, Pacho, 25 Mendes
17 Vitinha, 87 Neves, 33 Zaïre-Emery
14 Doué, 10 Dembélé, 7 Kvaratskhelia
[/wrap]
```

- `schema` : n'importe quelle suite de chiffres dont le total fait 10 (4-4-2, 4-2-3-1, 3-5-2, 5-3-2, 3-4-2-1…). Par défaut : 4-4-2.
- `titre` : facultatif, s'affiche encadré en haut à droite (coupé par « … » s'il est trop long).
- Joueurs : le gardien d'abord, puis de la défense à l'attaque, de gauche à droite. Séparés par des retours à la ligne, des virgules ou des points-virgules (la disposition en lignes ne compte pas, seul l'ordre compte).
- Un numéro devant le nom (`10 Dembélé`) s'affiche dans le pion.
- `libelle` : facultatif, texte de la pastille à la place du schéma. Exemple : `schema=4-1-2-3 libelle="4-3-3 pointe basse"` (le placement suit `schema`, la pastille affiche le libellé).
- Flèches devant un nom pour décaler un joueur dans sa ligne, d'un tiers de l'écart entre deux lignes par flèche (3 au maximum) : `↑` ou `^` pour monter, `↓` ou `v` pour descendre. Exemple : `^^Hakimi` (latéral offensif), `v Vitinha`. Avec un numéro, les flèches vont avant ou après : `^^2 Hakimi`, `v9 Núñez`, `2 ^^Hakimi` ou `2^^Hakimi`. Un `v` minuscule ne compte comme flèche que s'il est suivi d'une majuscule, d'un chiffre, d'un espace ou d'une autre flèche : `van Dijk` reste un nom.
- Milieu en triangle : pointe basse `schema=4-1-2-3`, pointe haute `schema=4-2-1-3`, avec `libelle="4-3-3"` si on veut garder l'appellation.
- Schéma invalide : un message d'erreur s'affiche à la place du terrain. Moins de 11 joueurs : les places vides montrent « ? ».
- Terrain horizontal (attaque à droite) dès que le message fait au moins 560 px de large (ordinateur), vertical en dessous (mobile, fenêtre étroite).
- Le terrain prend les couleurs du thème actif (`--tertiary`, `--header_primary`), avec une pelouse translucide. Couleurs jelly (uniquement pour la compo) : une compo placée dans un bloc `[jelly_rouge]…[/jelly_rouge]` (ou toute autre couleur jelly du module electric_menu) prend la couleur du bloc ; à défaut, dans un sujet étiqueté `jelly_…`, elle prend la couleur de l'étiquette. La couleur du jelly remplace la 2e couleur du thème (pastilles, contour et numéro des pions), une teinte foncée du même jelly remplace la couleur principale (intérieur des pions). Variables : `--compo-accent`, `--compo-fond`, `--compo-bord`. La liste `$compo-jelly` de `scss/compo-tactique.scss` reprend les bordures des blocs de `scss/electric-menu.scss` : à compléter si on ajoute une couleur jelly. Dans les e-mails et le RSS, on voit la liste des joueurs en texte.
- Le réglage `svg_icons` doit garder `futbol` (icône du bouton de l'éditeur).

# V2 FMSLife_Pack

C'est le composant Discourse unique de FMSLife.fr. Il regroupe les 12 anciens composants maison, et chacun devient un **module** qu'on peut activer ou désactiver.

## Activer ou désactiver un module
Dans Discourse : Admin → Personnaliser → Composants → **V2 FMSLife_Pack** → **Réglages**, puis cocher ou décocher `module_…`.
Un module désactivé n'envoie plus aucun CSS aux visiteurs.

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

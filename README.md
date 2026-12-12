# V2 FMSLife_Emoji_Pack

Composant Discourse de FMSLife.fr qui regroupe 6 anciens composants. Ils se chargeaient les uns à la suite des autres : les réunir ne change pas l'ordre d'application du CSS.

| Fichier | Ancien composant | Rôle |
|---|---|---|
| `scss/emoji.scss` (+ `emoji-mobile.scss`) | FMSLife_Emoji | taille et rendu des émojis custom |
| `scss/groot-player-face.scss` (+ `-desktop.scss`) | FMSLife_Groot_player_face | visages de joueurs ; images dans `assets/` |
| `scss/jelly-classement.scss` | FMSLife_Jelly_Classement | tableaux de classement Jelly |
| `scss/jelly-table.scss` | FMSLife_Jelly_Table | tableaux Jelly par club |
| `scss/jelly-wt-table.scss` | FMSLife_Jelly_WT_Table | tableaux World Tour |
| `scss/progress-bar.scss` | FMSLife_Progress_bar | barres de progression |

## Modifier
1. Modifier le fichier concerné dans `scss/`.
2. Commit + push sur GitHub.
3. Dans Discourse : page du composant → **Mettre à jour**.

Ne pas changer l'ordre des `@import` dans `common/common.scss`, `desktop/desktop.scss` et `mobile/mobile.scss`.
Pour ajouter une image : la mettre dans `assets/`, la déclarer dans `about.json` (`"nom": "assets/fichier.png"`), puis l'utiliser en SCSS avec `url($nom)`.

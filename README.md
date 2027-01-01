# V2 FMSLife_Pack

C'est le composant Discourse unique de FMSLife.fr. Il regroupe les 12 anciens composants maison, plus les modules « compo tactique », « score », « classement » et « calendrier ». Chaque partie est un **module** qu'on peut activer ou désactiver.

## Activer ou désactiver un module
Dans Discourse : Admin → Personnaliser → Composants → **V2 FMSLife_Pack** → **Réglages**, puis cocher ou décocher `module_…`.
Un module désactivé n'envoie plus aucun CSS aux visiteurs (ni aucun traitement JavaScript pour la compo tactique, le score, le classement, le calendrier, l'effectif, les récompenses, la presse et la fiche joueur).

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
| `module_score` | `scss/score.scss`, `javascripts/discourse/api-initializers/fms-score.js`, `locales/` | score de match à partir de la balise `[wrap=score]`, et bouton 🏆 dans l'éditeur | nouveau (V2) |
| `module_classement` | `scss/classement.scss`, `javascripts/discourse/api-initializers/fms-classement.js`, `locales/` | classement à partir de la balise `[wrap=classement]`, zones colorées selon le championnat, et bouton dans l'éditeur | nouveau (V2) |
| `module_calendrier` | `scss/calendrier.scss`, `javascripts/discourse/api-initializers/fms-calendrier.js`, `locales/` | calendrier et résultats à partir de la balise `[wrap=calendrier]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_effectif` | `scss/effectif.scss`, `javascripts/discourse/api-initializers/fms-effectif.js`, `locales/` | liste d'effectif à partir de la balise `[wrap=effectif]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_recompenses` | `scss/recompenses.scss`, `javascripts/discourse/api-initializers/fms-recompenses.js`, `locales/` | podium et classement de récompenses à partir de la balise `[wrap=recompenses]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_presse` | `scss/presse.scss`, `javascripts/discourse/api-initializers/fms-presse.js`, `locales/` | article façon journal sportif à partir de la balise `[wrap=presse]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_joueur` | `scss/joueur.scss`, `javascripts/discourse/api-initializers/fms-joueur.js`, `locales/` | fiche joueur à partir de la balise `[wrap=joueur]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_mercato` | `scss/mercato.scss`, `javascripts/discourse/api-initializers/fms-mercato.js`, `locales/` | arrivées, départs et bilan à partir de la balise `[wrap=mercato]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_match` | `scss/match.scss`, `javascripts/discourse/api-initializers/fms-match.js`, `locales/` | feuille de match détaillée à partir de la balise `[wrap=match]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_social` | `scss/social.scss`, `javascripts/discourse/api-initializers/fms-social.js`, `locales/` | faux posts de réseaux sociaux à partir de la balise `[wrap=social]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_inbox` | `scss/inbox.scss`, `javascripts/discourse/api-initializers/fms-inbox.js`, `locales/` | message de boîte de réception façon FM à partir de la balise `[wrap=inbox]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_coupe` | `scss/coupe.scss`, `javascripts/discourse/api-initializers/fms-coupe.js`, `locales/` | tableau de coupe à élimination directe à partir de la balise `[wrap=coupe]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_radar` | `scss/radar.scss`, `javascripts/discourse/api-initializers/fms-radar.js`, `locales/` | radar d'attributs façon FM à partir de la balise `[wrap=radar]` (aussi dans une fiche joueur), et bouton dans l'éditeur | nouveau (V2) |
| `module_pizza` | `scss/pizza.scss`, `javascripts/discourse/api-initializers/fms-pizza.js`, `locales/` | pizza chart façon Electric Panther à partir de la balise `[wrap=pizza]` (aussi dans une fiche joueur), et bouton dans l'éditeur | nouveau (V2) |
| `module_affiche` | `scss/affiche.scss`, `javascripts/discourse/api-initializers/fms-affiche.js`, `locales/` | affiche d'avant-match façon « Matchday » à partir de la balise `[wrap=affiche]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_objectifs` | `scss/objectifs.scss`, `javascripts/discourse/api-initializers/fms-objectifs.js`, `locales/` | objectifs de la direction (statut, importance, confiance) à partir de la balise `[wrap=objectifs]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_duel` | `scss/duel.scss`, `javascripts/discourse/api-initializers/fms-duel.js`, `locales/` | duel de deux joueurs ou clubs à partir de la balise `[wrap=duel]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_scout` | `scss/scout.scss`, `javascripts/discourse/api-initializers/fms-scout.js`, `locales/` | rapport de recrutement à partir de la balise `[wrap=scout]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_interview` | `scss/interview.scss`, `javascripts/discourse/api-initializers/fms-interview.js`, `locales/` | interview question-réponse à partir de la balise `[wrap=interview]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_palmares` | `scss/palmares.scss`, `javascripts/discourse/api-initializers/fms-palmares.js`, `locales/` | vitrine de trophées à partir de la balise `[wrap=palmares]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_carriere` | `scss/carriere.scss`, `javascripts/discourse/api-initializers/fms-carriere.js`, `locales/` | frise de carrière à partir de la balise `[wrap=carriere]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_finances` | `scss/finances.scss`, `javascripts/discourse/api-initializers/fms-finances.js`, `locales/` | bilan financier à partir de la balise `[wrap=finances]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_infirmerie` | `scss/infirmerie.scss`, `javascripts/discourse/api-initializers/fms-infirmerie.js`, `locales/` | bulletin de l'infirmerie à partir de la balise `[wrap=infirmerie]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_chapitre` | `scss/chapitre.scss`, `javascripts/discourse/api-initializers/fms-chapitre.js`, `locales/` | en-tête de chapitre à partir de la balise `[wrap=chapitre]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_stats` | `scss/stats.scss`, `javascripts/discourse/api-initializers/fms-stats.js`, `locales/` | statistiques du récit à partir de la balise `[wrap=stats]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_historique` | `scss/historique.scss`, `javascripts/discourse/api-initializers/fms-historique.js`, `lib/fms-trophees.js`, `locales/` | historique d'une compétition à partir de la balise `[wrap=historique]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_joueursaison` | `scss/joueursaison.scss`, `javascripts/discourse/api-initializers/fms-joueursaison.js`, `locales/` | carte du joueur de la saison à partir de la balise `[wrap=joueursaison]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_rivalite` | `scss/rivalite.scss`, `javascripts/discourse/api-initializers/fms-rivalite.js`, `locales/` | bilan face à un autre entraîneur à partir de la balise `[wrap=rivalite]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_affluence` | `scss/affluence.scss`, `javascripts/discourse/api-initializers/fms-affluence.js`, `locales/` | suivi des spectateurs saison par saison à partir de la balise `[wrap=affluence]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_maillots` | `scss/maillots.scss`, `javascripts/discourse/api-initializers/fms-maillots.js`, `locales/` | galerie des maillots par saison à partir de la balise `[wrap=maillots]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_merch` | `scss/merch.scss`, `javascripts/discourse/api-initializers/fms-merch.js`, `locales/` | maillots les plus vendus par saison à partir de la balise `[wrap=merch]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_newgens` | `scss/newgens.scss`, `javascripts/discourse/api-initializers/fms-newgens.js`, `locales/` | révélation animée d'une promotion de jeunes à partir de la balise `[wrap=newgens]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_vitrine` | `scss/vitrine.scss`, `javascripts/discourse/api-initializers/fms-vitrine.js`, `locales/` | série de dos de maillots mise en scène à partir de la balise `[wrap=vitrine]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_campagne` | `scss/campagne.scss`, `javascripts/discourse/api-initializers/fms-campagne.js`, `locales/` | matchs d'une grande compétition phase par phase à partir de la balise `[wrap=campagne]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_titre` | `scss/titre.scss`, `javascripts/discourse/api-initializers/fms-titre.js`, `locales/` | intertitre pour séparer un post en parties à partir de la balise `[wrap=titre]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_rumeurs` | `scss/rumeurs.scss`, `javascripts/discourse/api-initializers/fms-rumeurs.js`, `locales/` | candidats et pourcentage de crédibilité (classement, fiches, statuts) à partir de la balise `[wrap=rumeurs]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_preparation` | `scss/preparation.scss`, `javascripts/discourse/api-initializers/fms-preparation.js`, `locales/` | programme d'avant-saison (reprise, stage, matchs amicaux, bilan) à partir de la balise `[wrap=preparation]`, et bouton dans l'éditeur | nouveau (V2) |
| `module_packs` | `scss/packs.scss`, `javascripts/discourse/api-initializers/fms-packs.js`, `lib/fms-packs.js`, `locales/` | cartes de téléchargement par pays à partir de la balise `[wrap=packs]`. **Sans bouton dans l'éditeur** : réservé à la rédaction, la balise s'écrit à la main | nouveau (V2) |
| `menu_story` | `javascripts/discourse/api-initializers/fms-story.js`, `javascripts/discourse/lib/fms-story.js` | un seul bouton « Story » (livre) dans l'éditeur, qui liste tous les modules ; décoché, chaque module a son bouton | nouveau (V2) |
| `boutons_reveles` | `javascripts/discourse/lib/fms-story.js` | modules qui ont un bouton dans l'éditeur, par nom de balise (`score`, `compo`, `blessure`…) ; `tous` (par défaut) pour tous, vide pour aucun. N'agit pas sur l'affichage des blocs | nouveau (V2) |
| `bouton_jelly` | `javascripts/discourse/api-initializers/fms-jelly.js`, `scss/electric-menu.scss` | bouton « Jelly » : palette des `[jelly_…]` et couleur libre `[wrap=jelly couleur="#hex"]` (accepte aussi un nom : `couleur="rouge"`, forme employée dans l'éditeur riche). Demande `module_electric_menu` | nouveau (V2) |
| `toolbar_compacte` | `javascripts/discourse/api-initializers/fms-toolbar.js` | barre de l'éditeur sur une ligne : menus « Mise en forme », « Alignement » et « Images » à la place des boutons du plugin fms-toolbar et de la galerie ; décoché, un bouton par fonction | nouveau (V2) |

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
- Le terrain prend les couleurs du thème actif (`--tertiary`, `--header_primary`), avec une pelouse translucide. Couleurs jelly (uniquement pour la compo) : une compo placée dans un bloc `[jelly_rouge]…[/jelly_rouge]` (ou toute autre couleur jelly du module electric_menu) prend la couleur du bloc ; à défaut, dans un sujet étiqueté `jelly_…`, elle prend la couleur de l'étiquette. La couleur du jelly remplace la 2e couleur du thème (pastilles, contour et numéro des pions), une teinte foncée du même jelly remplace la couleur principale (intérieur des pions). Voir « Couleurs communes des visuels » plus bas. Dans les e-mails et le RSS, on voit la liste des joueurs en texte.
- Le réglage `svg_icons` doit garder `futbol`, `trophy`, `list-ol` et `calendar-days` (icônes des boutons de l'éditeur).

## Score de match (`module_score`)
```text
[wrap=score competition=":supertaca: Finale" lieu="Estádio Municipal de Leiria"]
:sl_benfica: Sport Lisboa de // Benfica | 0
![logo|200x200](upload://…) Vianense // Sporting Club | 3 | Mamadú 31, S.Mata 50, S.Mata 67 pen
[/wrap]
```

- Deux lignes, domicile puis extérieur : `logo nom | score | buteurs`.
- Logo : un émoji (taille moyenne) ou une image envoyée (grand logo, 200 px max conseillé).
- `//` coupe le nom en deux lignes ; la partie la plus longue s'affiche en petit, à sa place (au-dessus ou en dessous).
- Buteurs : `Nom minute`, séparés par des virgules ; `pen` ou `csc` après la minute ; `45+2` accepté. Les buts d'un même joueur sont regroupés (`S.Mata 50', 67' (pen)`).
- Couleur du club : un code `#rrggbb` (ou `#rgb`) dans le nom (`Benfica #e30613`) teinte son côté du bloc en dégradé et la petite ligne de son nom.
- Paramètres facultatifs : `competition` (émojis acceptés), `lieu` (dans une bulle, précédé d'une icône de stade), `tab="4-3"` (tirs au but).
- Le score du perdant est atténué. Couleurs : celles du thème, ou du jelly (bloc `[jelly_…]` ou étiquette du sujet), comme la compo tactique.

## Classement (`module_classement`)
```text
[wrap=classement championnat=ligaportugal titre="Liga Portugal 2044/45"]
:vianense: *Vianense | 34 25 7 2 76 19
:sl_benfica: Benfica | 34 23 8 3 85 33
[/wrap]
```

- Une ligne par équipe, dans l'ordre : `logo nom | J G N P Bm Be`. Différence de buts et points (3/1/0) calculés ; un 7e nombre remplace les points (pénalité…).
- `*` devant le nom, ou nom en gras (`**Vianense**`) : équipe du joueur, surlignée (couleur du thème ou du jelly). Survol d'une ligne : teinte de la couleur d'accent.
- **Coupes d'Europe** : `championnat=ldc`, `le` ou `lec` colore la phase de championnat : 1-8 qualifiés en 1/8, 9-24 barrages, 25-36 éliminés.
- **Plusieurs tableaux dans un bloc** : une ligne sans statistiques (`Play-offs titre`, `Groupe A`) ouvre un groupe. On peut lui donner ses zones et son premier rang : `Play-offs Europe | debut=7 | 7:lec`. Le rang continue d'un groupe à l'autre, mais repart à 1 pour `Groupe…`, `Poule…`, `Conférence…`.
- **Zones de phase** pour `zones=` : `huitiemes` (Qualifié en 1/8), `qualifie`, `barrages-ko` (Barrages), `elimine`, `po-titre`, `po-europe`, `po-maintien`. Exemple de saison régulière avant play-offs : `zones="1-6:po-titre, 7-12:po-europe, 13-16:po-maintien"`.
- Points divisés avant les play-offs : donnez le total en 7e nombre.
- `championnat=` colore seul les places : titre, Ligue des champions, Ligue Europa, Ligue Conférence, Copa Libertadores, Copa Sudamericana, montée, barrages d'accession, barrage de relégation, relégation, avec une légende. 56 championnats couverts nativement (formats 2025-2026, phase régulière ; approximatif pour les ligues à play-offs). Majuscules, accents et espaces ignorés (`Liga Portugal` = `ligaportugal`). Liste `CHAMPIONNATS` et `ALIAS` dans `fms-classement.js` :

| Pays | 1re division (code) | Divisions inférieures (code) | Autres noms acceptés |
|---|---|---|---|
| France | Ligue 1 (`ligue1`) | Ligue 2 (`ligue2`) | `l1`, `l2` |
| Angleterre | Premier League (`premierleague`) | Championship (`championship`), League One (`leagueone`), League Two (`leaguetwo`) | `pl`, `epl`, `efl` |
| Espagne | LaLiga (`liga`) | LaLiga 2 (`liga2`) | `laliga`, `ligaea`, `segunda`, `laliga2`, `ligahypermotion` |
| Italie | Serie A (`seriea`) | Serie B (`serieb`) | `calcio` |
| Allemagne | Bundesliga (`bundesliga`) | 2. Bundesliga (`bundesliga2`) | `bl`, `2bundesliga`, `zweitebundesliga` |
| Portugal | Liga Portugal (`ligaportugal`) | Liga Portugal 2 (`ligaportugal2`) | `ligabetclic`, `ligaportugalbetclic`, `primeiraliga`, `ligasabseg`, `segundaliga` |
| Pays-Bas | Eredivisie (`eredivisie`) | Eerste Divisie (`eerstedivisie`) | `keukenkampioendivisie` |
| Belgique | Jupiler Pro League (`jupilerproleague`) | Challenger Pro League (`challengerproleague`) | `proleague`, `jpl`, `cpl` |
| Écosse | Scottish Premiership (`premiership`) | Scottish Championship (`scottishchampionship`) | `spfl`, `championshipecosse` |
| Turquie | Süper Lig (`superlig`) | TFF 1. Lig (`tff1lig`) | `trendyollig`, `1lig` |
| Suisse | Super League (`superleaguesuisse`) | Challenge League (`challengeleague`) | `suisse` |
| Autriche | Bundesliga (`bundesligaautriche`) | 2. Liga (`2ligaautriche`) | `autriche` |
| Danemark | Superliga (`superligadanemark`) | 1. Division (`1divisiondanemark`) | `danemark` |
| Norvège | Eliteserien (`eliteserien`) | OBOS-ligaen (`obosligaen`) | `norvege`, `1divisjon` |
| Suède | Allsvenskan (`allsvenskan`) | Superettan (`superettan`) | `suede` |
| Pologne | Ekstraklasa (`ekstraklasa`) | I liga (`1ligapologne`) | `pologne`, `1liga` |
| Tchéquie | Chance Liga (`chanceliga`) | | `tchequie`, `fortunaliga` |
| Grèce | Super League (`superleaguegrece`) | | `grece` |
| Croatie | HNL (`hnl`) | | `croatie` |
| Serbie | SuperLiga (`superligaserbie`) | | `serbie` |
| Roumanie | SuperLiga (`superligaroumanie`) | | `roumanie`, `liga1roumanie` |
| Ukraine | Premier League (`upl`) | | `ukraine` |
| Russie | Premier League (`rpl`), sans places européennes | | `russie` |
| Brésil | Brasileirão Série A (`brasileirao`) | Brasileirão Série B (`brasileiraob`) | `bresil`, `brasil`, `serieabresil`, `seriebbresil` |
| Argentine | Liga Profesional (`ligaprofesional`), tableau annuel | Primera Nacional (`primeranacional`), par groupe | `argentine`, `lpf`, `argentine2` |
| Chili | Primera División (`primerachili`) | Primera B (`primerabchili`) | `chili`, `chili2` |
| Colombie | Liga BetPlay (`ligabetplay`), reclassement | Torneo BetPlay (`torneobetplay`) | `colombie`, `colombie2` |
| Uruguay | Primera División (`primerauruguay`) | Segunda División (`segundauruguay`) | `uruguay`, `uruguay2` |
| Équateur | LigaPro (`ligapro`) | LigaPro Serie B (`ligaprob`) | `equateur`, `equateur2` |
| Pérou | Liga 1 (`liga1perou`) | Liga 2 (`liga2perou`) | `perou`, `perou2` |
| Paraguay | Primera División (`primeraparaguay`) | | `paraguay` |

- `zones="2-4:ldc, 5:le, 6:aucune"` ajuste ou remplace (types : champion, ldc, le, lec, lib, sud, afc, caf, concacaf, ofc, montee, barrage-montee, barrage, relegation, aucune) — utile quand la sauvegarde FM diffère (coefficient UEFA, vainqueur de coupe).
- `debut=15` : rang de la première ligne, pour un extrait (bas de tableau).
- Les lignes d'une zone ont leur contour et leur liseré à la couleur de la zone.
- Sur mobile, seules les colonnes J, Diff et Pts restent.

## Calendrier (`module_calendrier`)
```text
[wrap=calendrier titre="Fin de saison" equipe="Vianense"]
08/05 | :europa: Ligue Europa | @ :manunited: Manchester United | 1-1 tab 5-4 | Mamadú
18/05 | :ligaportugal: Liga Portugal | :farense: Farense | 2-1 | S.Mata, Núñez !titre
25/05 | Liga Portugal | Braga | reporté
[/wrap]
```

- Une ligne par match : `date | compétition | adversaire | score | note` (note facultative).
- Compétition : seul son émoji s'affiche, tout à gauche (nom en info-bulle) ; sans émoji, une abréviation (LP, TAÇ…).
- `@` devant l'adversaire : match à l'extérieur (EXT), sinon à domicile (DOM).
- Score de ton point de vue (tes buts d'abord) : victoire en vert, nul en jaune (#FFB600), défaite en rouge, sur le liseré droit de la ligne et la pastille du score. `tab 4-3` départage un nul ; `ap` affiche « a.p. ».
- Score non numérique (`21h00`, `reporté`) ou absent : match à venir (pointillés).
- Enjeu : contour et liseré gauche de la ligne à la couleur de la zone (mêmes couleurs que le classement) ; sans enjeu, liseré gauche neutre. Coupes d'Europe reconnues seules (nom ou émoji contenant champions / europa / conférence) ; sinon un marqueur n'importe où dans la ligne : `!titre` (trophée à la place du logo), `!montee`, `!barrage`, `!descente`, `!ldc`, `!europa`, `!conference`, `!libertadores`, `!sudamericana`, `!afc`, `!caf`, `!concacaf`, `!ofc` (toutes les coupes continentales sont aussi reconnues seules : Ligue des champions/Europa/Conférence, Libertadores, Sudamericana, AFC, CAF et Confédération, CONCACAF et Leagues Cup, OFC).
- Le score est centré verticalement sur toute la hauteur de la ligne.
- Bilan en bas (V, N, D, buts) dès qu'un match est joué ; `bilan=non` pour le masquer. `titre` et `equipe` facultatifs.
- Sur mobile, chaque match devient une petite carte.

## Effectif (`module_effectif`)
```text
[wrap=effectif titre="Effectif 2044/45"]
GB | :portugal: | Diogo Costa | 24 | 45 M€ | 80 k€ | 2028 | 4 | 4.5 | !capitaine
DC | :portugal: :brazil: | Quansah | 18 | 12 M€ | 9 k€ | 2027 | 2.5 | 4.5 | !pepite !u19 !forme
BU | :portugal: | S.Mata | 27 | 80 M€ | 150 k€ | 2029 | 5 | 5 | !franchise
[/wrap]
```

- Une ligne par joueur : `poste | nationalités | nom | âge | valeur | salaire | contrat | niveau | potentiel`. Sans colonne contrat (8 champs), la fin de contrat n'est pas affichée.
- Poste (FR ou EN : GB, DC, DD, MDC, MC, MOC, AD, AG, BU, ST…) : cartouche en tout début de ligne, couleur du liseré gauche (gardien jaune, défenseur bleu, milieu vert, attaquant rouge, buteur rose) et mini-terrain à côté avec un point à la place du poste (côté droit pour DD/AD/RB…, gauche pour DG/AG/LB…, hauteur selon la ligne).
- Salaire : « / mois » est ajouté s'il n'y a pas déjà une période (`/sem`, `/an`…).
- Nationalités : un ou deux drapeaux en émoji.
- Niveau et potentiel : 0 à 5 étoiles, demi-étoiles acceptées (`3.5`, `3,5`, `3½`). Couleur selon la note : neutre (< 2), bronze (2), argent (3), or (4), diamant (5).
- Marqueurs n'importe où dans la ligne : `!franchise` (couronne, ligne légèrement dorée), `!pepite` (diamant), `!capitaine` (C cerclé), `!pret` (flèches), `!forme` (cartouche « Formé au club » avant l'âge, à la couleur du thème ou du jelly, et compteur en bas du bloc) ; `!u19`, `!u21`, `!u23` ou `!reserve` remplacent l'encadré PRO.
- Pied : nombre de joueurs et âge moyen. Sur mobile, chaque joueur tient sur trois lignes.
- `titre` accepte des émojis.

Variante sélection nationale (`style="selection"`) :
```text
[wrap=effectif style="selection" titre=":portugal: Portugal · Euro 2044"]
GB | :losc: LOSC Lille | Diogo Costa | 24 | 45 M€ | 32 | 0 | 4 | 4.5 | !capitaine
DC | :sporting: Sporting | Quansah | 18 | 12 M€ | 1 | 0 | 2.5 | 4.5 | !pepite !binational :brazil:
MC | :sporting: Sporting | Mamadú | 23 | 35 M€ | 21 | 3 | 4 | 4.5
BU | :vianense: Vianense | S.Mata | 27 | 80 M€ | 104 | 61 | 5 | 5 | !franchise
[/wrap]
```

- Une ligne par joueur : `poste | club | nom | âge | valeur | sélections | buts | niveau | potentiel`. La **valeur** et le **potentiel** sont facultatifs : retirez-les de la ligne avec leur `|`. Si aucun joueur n'a de potentiel, la colonne disparaît.
- **Club** : l'écusson en émoji, le nom, ou les deux ; le nom s'affiche sous le joueur.
- Sélections ou buts laissés vides : « – ».
- Mêmes marqueurs que l'effectif de club, sauf `!forme`, sans effet ici.
- `!binational` : cartouche « Binational » avant l'âge, pour un joueur qu'une autre sélection peut convoiter. Ajoutez le drapeau de l'autre pays dans le même champ : `!binational :brazil:`.
- `!u21`… s'affiche après le nom.
- En bas : nombre de joueurs, âge moyen, total des sélections et des buts, nombre de binationaux.

## Récompenses (`module_recompenses`)
```text
[wrap=recompenses titre=":trophy: Ballon d'Or 2045" unite="pts"]
![visage](upload://…) :portugal: S.Mata | :vianense: Vianense | 612 | 41 buts
:portugal: Mamadú | :vianense: Vianense | 431
:norway: Haaland | Man City | 398
:france: Mbappé | Real Madrid | 255
[/wrap]
```

- Une ligne par joueur, dans l'ordre du classement : `joueur | club | valeur | détail` (club, valeur et détail facultatifs).
- Joueur : une photo envoyée (facultative, affichée en rond, cerclée or / argent / bronze) et/ou un drapeau, puis le nom. Sans photo : le logo du club s'il y en a un, sinon les initiales.
- `unite` s'ajoute après chaque valeur (buts, passes, pts…). `titre` accepte les émojis.
- Les 3 premiers montent sur le podium (2e, 1er, 3e, avec médailles et marches), les suivants sont listés en dessous.
- Une photo envoyée (visage détouré façon facepack FM) s'affiche telle quelle, sans rond ni fond coloré.
- Éditions spéciales : `modele="ballondor"` ou `modele="kopa"` (Trophée Kopa) (scène noir et or, rayons de lumière, grand titre doré, reflet sur la marche d'or ; `edition="2045"` affiche l'année). Le trophée : une image envoyée seule sur une ligne (sans `|`), sinon l'image du thème `trophee_ballon_dor` / `trophee_kopa` (fournies dans `assets/`), sinon l'émoji 🏆.

## Presse (`module_presse`)
```text
[wrap=presse journal="lequipe" date="Samedi 13 décembre 2045" rubrique="Liga Portugal" auteur="Marc Dubois" legende="S.Mata a encore frappé."]
![une](upload://…)
# Mata, le roi du Minho
**Le chapô, tout en gras, en un seul paragraphe.**

Le texte de l'article, avec toute la mise en forme habituelle (citations, gras, liens…).
[/wrap]
```

- `journal` : `lequipe`, `francefootball`, `marca`, `as`, `mundodeportivo`, `sport`, `gazzetta`, `corriere`, `tuttosport`, `bild`, `kicker`, `record`, `abola`, `ojogo`, `thesun` (les noms complets marchent aussi : « Gazzetta dello Sport »…). Un autre nom s'affiche tel quel avec un habillage neutre ; `couleur="#rrggbb"` change la couleur du bandeau.
- Style « média en ligne » : photo plein cadre avec titre en surimpression, logo du journal sur une pastille en verre dépoli, rubrique en étiquette, chapô avec liseré de couleur, signature avec initiales et temps de lecture calculé, citations mises en valeur. La couleur d'accent suit le journal.
- Logos : images du thème `assets/logo_<journal>.png` (les 15 journaux, rendus PNG des fichiers de Wikimedia Commons), déclarées dans `about.json` → `assets`. Pour un journal sans logo, le nom s'affiche dans sa police. Les logos sont des marques déposées appartenant à leurs propriétaires.
- La première image envoyée devient la grande photo (légende dessous) ; le premier titre `#` ou `##` devient le titre (ou `titre="…"`) ; un premier paragraphe tout en gras devient le chapô ; le reste forme le corps (tout le Markdown habituel y marche).
- `date`, `rubrique`, `auteur`, `legende` facultatifs.

## Fiche joueur (`module_joueur`)
```text
[wrap=joueur nom="René Matthaei" numero="20"]
![photo](upload://…) ![maillot](upload://…)
Âge: 21
Nationalité: :netherlands: :italy:
Valeur: 4,6-6,4 M€
Salaire: 159 000 €/m
Contrat: 30 juin 2057
Poste: AD
Rôle: Ailier physique
Niveau: 3
Potentiel: 4
:italy: 47/48 | | U18 | :bologna_fc: Bologna FC 1909 | 2 | 0 | 0
:italy: 49/50 | :seriea: | PRO | :bologna_fc: Bologna FC 1909 | 1 | 0 | 0
:czech_republic: 51/52 | :fortuna_liga: | PRO | FK Jablonec | 32 | 9 | 3 | !pret
:netherlands: 49/53 | :uefa: | U21 | :netherlands: Pays-Bas | 5 | 1 | 3 | !selection
[/wrap]
```

- `nom` : le dernier mot s'affiche en grand (ou `Prénom // Nom composé`) ; `numero` facultatif.
- Une ou deux images seules sur une ligne : photos en haut de la fiche, recadrées en portrait.
- Lignes `Clé: valeur` : infos en pastilles, dans l'ordre et avec les libellés de ton choix. `Nationalité` (drapeaux), `Poste` (pastille aux couleurs de l'effectif), `Rôle`, `Niveau` et `Potentiel` (étoiles 0 à 5, demi-étoiles) vont dans la bande profil.
- Lignes avec `|` : parcours `saison | compétition | catégorie | club | matchs | buts | passes` (drapeau facultatif devant la saison, compétition vide possible). Catégories colorées : U18/U19 rouge, U20-U23 vert, PRO or, sélection bleu. `!pret` ajoute une étiquette « prêt », `!selection` (ou catégorie `A` / `SEL`) marque une ligne en sélection.
- Totaux calculés en bas (clubs et sélection séparés s'il y a des lignes en sélection).

## Mercato (`module_mercato`)
```text
[wrap=mercato titre="Mercato été 2045"]
Arrivées
:brazil: Vitor Roque | :barcabadge: FC Barcelone | 40 M€
:portugal: Rodrigo Mora | :porto: FC Porto | prêt
Départs
:portugal: Gonçalo Inácio | :real_madrid_cf: Real Madrid | 65 M€ | clause
:spain: Álex Moreno | | libre
[/wrap]
```

- Une ligne `Arrivées` puis une ligne `Départs` ouvrent les deux sections (pas de `+` / `-` en début de ligne : le forum en ferait une liste à puces). `IN` / `OUT` devant le nom forcent le sens d'une ligne.
- Une ligne par transfert : `joueur | club | montant | détail`. Joueur : drapeau(x) et/ou photo, puis nom. Club : d'où il vient ou où il va.
- Montant : `40 M€`, `12,5 M€`, `800 k€`, `1,2 Md€`… ou un mot. Type reconnu dans le montant ou le détail, en étiquette colorée : prêt (bleu), libre (gris), clause (or), retour de prêt (violet) ; sinon achat.
- Bilan automatique : dépenses, recettes, solde (vert ou rouge) ; `bilan=non` pour le masquer ; `devise="£"` pour changer la devise.
- Deux colonnes côte à côte, l'une sous l'autre sur mobile.

### Variante records (`style="records"`)
```text
[wrap=mercato style="records" titre="Records du récit"]
Achats
:real_valladolid: :argentina: :it: Damian Muller | :arsenal: Arsenal CF | 18 M€ | 20 ans | 2051
:real_valladolid: :brazil: Estêvão | :palmeiras: SE Palmeiras | 18 M€ | 20 ans | 2052
Ventes
:vianense: :es: Hugo Barrachina | :juventus: Juventus | 32 M€ | 23 ans | 2055
[/wrap]
```

- Suivi des plus gros achats et ventes sur tout le récit (plusieurs saisons, plusieurs clubs). Sections `Achats` / `Ventes` (ou `Arrivées` / `Départs`).
- Ligne : `[logo de notre club] drapeau(x) Nom | logo Club d'origine ou de destination | montant | âge | saison | détail`. Âge (`20 ans` ou `20`), saison (`2051`, `2051/52`) et détail dans n'importe quel ordre après le montant.
- Rangé du plus cher au moins cher (`ordre="ecrit"` pour garder l'ordre), podium or / argent / bronze, jauge proportionnelle au record de la section, total par section. `limite="10"` n'affiche que les 10 premiers.
- En-tête : période couverte (`2051 → 2055`) et, si plusieurs clubs, une pastille par club avec son nombre de transferts ; titre par défaut « Records du récit » (« Records du club » avec un seul club). Deux cartes en tête : record d'achat et record de vente.

## Feuille de match (`module_match`)
```text
[wrap=match dom=":vianense: Vianense" ext=":benfica: Benfica #e2001a" score="3-1" competition="Liga Portugal · J14" lieu="Estádio do Minho" homme="S.Mata" note="9.1"]
12' | but S.Mata (Mamadú) |
34' | | but Pavlidis
67' | remp Núñez > Vitor Roque |
Possession | 58% | 42%
Tirs | 17 | 9
[/wrap]
```

- Attributs : `dom`, `ext` (logo en émoji + nom, couleur `#rrggbb` facultative pour les barres), `score`, `competition`, `lieu`, `date`, `homme` (homme du match), `note`.
- Ligne qui commence par une minute (`12'`, `45+2'`) : événement, dans la 2e colonne pour l'équipe à domicile, la 3e pour l'extérieur. Mot-clé en tête : `but`, `pen`, `csc`, `raté` (penalty manqué), `jaune`, `2jaune`, `rouge`, `remp` (`sortant > entrant`), `blessure`, `var` ; ou un émoji (`:soccer:`, `:yellow_square:`…). Passeur entre parenthèses.
- Autres lignes : statistiques `libellé | domicile | extérieur`, en barres face à face ; la meilleure valeur est en gras.

## Réseaux sociaux (`module_social`)
```text
[wrap=social nom="Mercato Insider" pseudo="mercato_insider" certifie=oui date="2 h" likes="48,2 k" partages="9 k" reponses="1,1 k" vues="2,4 M"]
🚨 S.Mata vers le Real Madrid, c'est fait ! #Vianense

---

Ultra Vianense (@ultra_minho) · 1 h
Impossible…
[/wrap]
```

- Corps en Markdown libre ; les images envoyées deviennent les médias (1 à 4 en grille). `#hashtags` et `@pseudos` en couleur.
- `---` sépare les messages : sans nouvel auteur, c'est la suite du fil (trait entre les avatars) ; une ligne `Nom (@pseudo) · date` en tête change d'auteur (réponse). `✓` après le nom : certifié ; image sur la ligne : avatar.
- Attributs : `nom`, `pseudo`, `avatar` (`:emoji:` ou adresse d'image ; sinon initiales colorées), `certifie` (`oui` bleu, `or` doré), `date`, `likes`, `partages`, `reponses`, `vues`, `couleur`.
- `reseau=insta` : en-tête avec anneau de story, photo(s) carrées en carrousel, `likes` en « J'aime », légende, `reponses` en « Afficher les N commentaires », messages suivants en commentaires ; `lieu` sous le pseudo.
- Un `---` collé sous une ligne en fait un titre en Markdown : le module le remet en texte suivi d'un séparateur.

## Boîte de réception (`module_inbox`)
```text
[wrap=inbox type="board" de="Pedro Proença" role="Président" objet="Objectifs de la saison" date="1er juillet 2045" urgent=oui reponses="Accepter|Négocier|Refuser" choix="Accepter"]
Bonjour,

Le conseil attend **une qualification en Ligue des champions**.
[/wrap]
```

- `type` : `board`, `staff`, `agent`, `joueur`, `medias`, `recrutement`, `medical`, `finances`, `supporters`, `federation` (couleur du liseré, icône, étiquette) ; un autre texte s'affiche tel quel.
- `de`, `role`, `objet`, `date` ; `urgent=oui` ajoute une étiquette rouge.
- Avatar : une image envoyée seule tout en haut du message, sinon `avatar=":emoji:"`, sinon les initiales.
- Corps : Markdown libre.
- `reponses="A|B|C"` : boutons de réponse façon FM ; `choix="B"` met en avant la réponse retenue (les autres s'estompent).

## Tableau de coupe (`module_coupe`)
```text
[wrap=coupe titre="Taça de Portugal 2045/46" equipe="Vianense"]
Demies
:vianense: Vianense | 2-1 ap | :braga: SC Braga
:sporting: Sporting CP | 1-1 tab 4-2 | :benfica: Benfica
Finale
:vianense: Vianense | 21/05 | :sporting: Sporting CP
[/wrap]
```

- Une ligne sans `|` ouvre un tour (8es, Quarts, Demies, Finale…), une ligne par match : `équipe A | score | équipe B`.
- Score : `3-1`, `1-1 tab 4-2` (tirs au but), `2-1 ap` (prolongation) ; texte ou vide (`21/05`) : match à venir (pointillés). `*` devant un nom force le vainqueur (aller-retour, forfait…).
- Vainqueur en gras, perdant estompé ; colonne « Vainqueur » avec trophée quand la finale est jouée.
- Matchs reliés par paires au tour suivant si chaque tour a deux fois moins de matchs (dans l'ordre du tableau) ; sinon colonnes sans liaisons.
- `equipe="…"` : matchs de ce club entourés et sa ligne surlignée.
- Défilement horizontal si le tableau est trop large (mobile).

## Radar d'attributs (`module_radar`)
```text
[wrap=radar titre="Général"]
Défense | 16
Physique | 15
Vitesse | 13
Vision du jeu | 12
Attaque | 10
Technique | 12
Jeu aérien | 15
Mental | 16
[/wrap]
```

- Une ligne par axe `libellé | valeur` (3 axes minimum), dans le sens des aiguilles d'une montre depuis le haut. Échelle 0-20 ; `max="100"` pour une autre échelle.
- Ligne et remplissage à la couleur d'accent : celle du thème, ou du jelly (`[jelly_…]` ou étiquette `jelly_…`).
- Valeurs colorées selon le niveau : comme dans FM sur 20 : 15+ vert, 10-14 jaune, 6-9 orange, 1-5 rouge.
- 3e colonne : un 2e joueur en pointillés, `legende="Joueur 1|Joueur 2"` pour la légende.
- `court="oui"` : libellés courts façon carte de joueur (DÉF, PHY, VIT, VIS, ATT, TEC, AÉR, MEN…, sinon 3 premières lettres), nom complet au survol. Automatique dans un rapport de scout.

## Pizza chart (`module_pizza`)
```text
[wrap=pizza titre="Pizza chart" note="Centiles dans le poste"]
!Déc/90 | 0,34 | 95 | 0,00 | 0,04 | 0,31
PCI/90 | 1,19 | 92
Drb/90 | 2,88 | 97
Int/90 | 2,88 | 50
[/wrap]
```

- Une ligne par tranche `libellé | valeur | centile [| min | moy | max]`. Le centile (0-100) donne la longueur et la couleur : 90+ bleu, 65-89 vert, 35-64 orange, < 35 rouge. Sans centile mais avec min et max, il est calculé.
- `!` devant le libellé : tranche mise en avant, affichée dans l'encart. Au survol d'une tranche, l'encart montre ses chiffres.
- `note="…"` : texte sous la légende.

### Radar et pizza dans la fiche joueur
Un `[wrap=radar]…[/wrap]` ou `[wrap=pizza]…[/wrap]` placé à l'intérieur d'un `[wrap=joueur]` s'affiche en bas de la fiche (côte à côte s'il y en a deux et que la place le permet).

## Affiche d'avant-match (`module_affiche`)
```text
[wrap=affiche competition=":taca: Taça de Portugal · Finale" date="Samedi 21 mai 2046" heure="20:45" lieu="Estádio Nacional, Oeiras" forme="VVNVV|VDVVN"]
:vianense: Vianense #1d4ed8
:sporting: Sporting CP #16a34a
Le premier trophée majeur de l'histoire du club ?
[/wrap]
```

- 1re ligne : club à domicile, 2e ligne : club à l'extérieur (logo émoji ou image, nom, couleur `#hex` facultative qui teinte son côté de l'affiche).
- Lignes suivantes : accroche / enjeu. Une photo envoyée dans le bloc sert de fond.
- `competition`, `date`, `heure` (en grand au centre, sinon « VS »), `lieu`, `titre` (« Matchday » par défaut), `forme="VVNDV|DVVVN"` (5 derniers résultats de chaque club, V/N/D).

## Objectifs de la direction (`module_objectifs`)
```text
[wrap=objectifs titre="Attentes de la direction" saison="2046/47" confiance="78"]
:trophy: Championnat | Terminer dans le top 4 | atteint | essentiel
:taca: Coupe | Atteindre les demi-finales | en cours | important
:star: Europe | Sortir de la phase de ligue | raté | souhaité
:baby: Jeunes | Lancer **3 joueurs** du centre de formation | dépassé
:moneybag: Finances | Respecter le budget salarial | menacé | essentiel
Le président salue une saison ambitieuse, mais attend désormais un trophée.
[/wrap]
```

- Une ligne par objectif : `domaine | objectif | statut | importance` (domaine et importance facultatifs : `objectif | statut` suffit).
- Statut : `atteint`, `dépassé`, `en cours` (par défaut), `menacé`, `raté` (synonymes : réussi, ok, échoué, manqué, en danger…).
- Importance : `essentiel`, `important`, `souhaité`.
- `confiance` : 0 à 100 ou une note de A à F → jauge et mention (Excellente, Bonne, Moyenne, Fragile, Critique).
- Lignes sans `|` : commentaire de la direction. Bilan « Objectifs atteints » calculé.

## Duel (`module_duel`)
```text
[wrap=duel titre="Le duel de la finale"]
:vianense: Sérgio Mata #2563eb | :sporting: Rui Pereira #22c55e
Vianense · BT · 21 ans | Sporting CP · BT · 24 ans
Matchs | 41 | 38
Buts | 34 | 28
Passes décisives | 9 | 12
Note moyenne | 7,62 | 7,41
Cartons jaunes | 3 | 7 | -
Valeur | 38 M€ | 45 M€
Avantage Mata, plus décisif dans les grands matchs.
[/wrap]
```

- Photos : images seules sur une ligne (la 1re à gauche, la 2e à droite).
- 1re ligne à deux colonnes : les noms (émoji/logo, couleur `#hex` facultative) ; 2e ligne à deux colonnes : sous-titres.
- Lignes `statistique | gauche | droite` : barre partagée, meilleure valeur en couleur ; 4e colonne `-` si la plus petite valeur l'emporte.
- Score des statistiques remportées en haut ; lignes sans `|` : verdict.
- Sans photo, le logo (émoji ou image) placé devant le nom s'affiche en grand : idéal pour un duel de clubs.
- `style="derby"` : ambiance guerrière (« DERBY » en lettres de feu, camps séparés par une fracture, épées croisées, braises, verdict façon tampon) ; animations coupées si l'utilisateur réduit les animations.

```text
[wrap=duel style="derby" titre="Derby du Minho · J23"]
:vianense: Vianense #7c3aed | :braga: SC Braga #dc2626
3e · 52 pts | 4e · 49 pts
Victoires | 4 | 3
Buts marqués | 41 | 38
Buts encaissés | 18 | 22 | -
Possession moyenne | 54 % | 51 %
Cartons rouges | 1 | 3 | -
Il n'en restera qu'un.
[/wrap]
```

## Rapport de scout (`module_scout`)
```text
[wrap=scout nom="Rui Pereira" recruteur="Luís Campos" date="12 janvier 2046"]
Club: :sporting: Sporting CP
Poste: BT
Âge: 24 ans
Nationalité: :portugal:
Valeur: 45 M€
Contrat: 30/06/2049
Niveau: 4
Potentiel: 4,5
Connaissance: 85
Recommandation: A
[wrap=radar titre="Comparaison au poste"]
Défense | 6 | 7
Physique | 16 | 15
Vitesse | 15 | 17
Vision du jeu | 12 | 13
Attaque | 18 | 15
Technique | 15 | 14
Jeu aérien | 17 | 11
Mental | 16 | 14
[/wrap]

Points forts
Finition clinique
Excellent jeu de tête
Mentalité de leader
Points faibles
Pied gauche faible
Peu d'implication défensive
Avis
Un buteur prêt pour un grand club. Le prix est élevé, mais justifié.
[/wrap]
```

- Image seule sur une ligne : photo du joueur, à gauche de la fiche.
- Lignes `Clé: valeur` : fiche ; `Poste` en pastille, `Niveau` et `Potentiel` en étoiles (0 à 5, demi-étoiles), `Connaissance` en jauge (%).
- `Recommandation` : note A+ à E en cartouche dans le bandeau (texte libre après la note pour remplacer l'avis par défaut : `B+ : à surveiller`).
- `[wrap=radar]…[/wrap]` dans le rapport : radar à droite de la carte (sous la fiche sur mobile). Avec une 2e colonne (joueur actuel au même poste), le joueur supervisé est en surbrillance ; sans `legende`, la légende devient « nom | Joueur actuel ». Libellés courts (DÉF, PHY…) et radar à la hauteur de la fiche, comme la photo.
- `Points forts`, `Points faibles`, `Avis` : titres de section, chaque ligne suivante (ou puce) en est un élément.
- Attributs : `nom`, `recruteur`, `date` (signature), `titre` (« Rapport de recrutement »), `tampon` (« Confidentiel »).

## Interview (`module_interview`)
```text
[wrap=interview media="abola" nom="Sérgio Mata" role="Attaquant · Vianense" date="3 février 2046" auteur="J. Silva" titre="« Je veux gagner un titre ici »"]
![portrait](upload://…)
Auteur d'un triplé face à Benfica, l'attaquant revient sur sa saison record.

Q: Sérgio, trois buts ce soir : votre plus beau match ?
R: Sans doute. Mais le plus important, c'est la victoire.

Q: On parle de vous à Manchester…
R: Je suis heureux ici. **Je veux gagner un titre avec Vianense.**

> Je veux gagner un titre ici.
[/wrap]
```

- Image seule en haut : portrait de l'interviewé ; texte avant la première question : chapô.
- `Q:` (ou `Question :`) : question, en couleur ; `R:` (ou `Réponse :`) : réponse, marquée des initiales de `nom`. Les lignes suivantes sans préfixe prolongent la réponse.
- `> citation` : grande citation en exergue, signée `nom`. Un titre `##` dans le corps devient un intertitre.
- Attributs : `media` (mêmes journaux et logos que l'article de presse, ou un nom libre), `nom`, `role`, `date`, `auteur` (« Propos recueillis par… »), `titre` (sinon le premier `#`), `genre` (« Interview »).

## Palmarès (`module_palmares`)
```text
[wrap=palmares nom="Vianense" periode="2045 – 2049"]
Trophées collectifs
:trophy: !Liga Portugal | 2047, 2049
:taca: Taça de Portugal | 2046, 2048 | 2049
:medal_sports: Supertaça | 2047
Distinctions individuelles
:star: Entraîneur de l'année | 2047, 2049
[/wrap]
```

- Ligne `icône Nom | années gagnées | finales perdues` : un trophée. L'icône est un emoji ou une image en début de ligne (coupe dorée par défaut).
- Trophées reconnus : le nom de la compétition suffit à afficher la vraie coupe (accents, majuscules et année ignorés : `Coupe du monde 2050` marche). Une image envoyée par l'auteur reste prioritaire ; un emoji est remplacé. Toutes les coupes ont la même hauteur. Images `assets/trophee_*.png` issues de Wikimedia Commons : auteurs et licences dans `CREDITS-TROPHEES.md`.

  Périmètre couvert (47 compétitions) et noms reconnus :

  | Zone | Compétitions (noms acceptés) |
  |---|---|
  | Coupes d'Europe (UEFA) | Ligue des champions (`Champions League`, `LDC`, `C1`), Europa League (`Ligue Europa`, `C3`, `Coupe UEFA`), Conference League (`Ligue Conférence`, `C4`), Supercoupe d'Europe (`Supercoupe de l'UEFA`), Euro (`Championnat d'Europe`), Ligue des nations |
  | Monde (FIFA) | Coupe du monde (`Mondial`), Coupe du monde des clubs (`Mondial des clubs`), Coupe intercontinentale |
  | Amérique du Sud (CONMEBOL) | Copa América, Recopa Sudamericana |
  | Autres continents | Ligue des champions AFC, Ligue des champions CAF, Coupe des champions CONCACAF, Coupe d'Afrique des nations (`CAN`), Coupe d'Asie, Gold Cup |
  | Angleterre | Premier League, Championship (D2), FA Cup, EFL Cup (`League Cup`, `Carabao Cup`), Community Shield |
  | Espagne | Liga (`LaLiga`), Copa del Rey (`Coupe du Roi`), Supercoupe d'Espagne |
  | Italie | Serie A (`Scudetto`), Coupe d'Italie (`Coppa Italia`), Supercoupe d'Italie |
  | Allemagne | Bundesliga, 2. Bundesliga (D2), DFB-Pokal (`Coupe d'Allemagne`) |
  | France | Ligue 1, Coupe de France, Coupe de la Ligue |
  | Pays-Bas | Eredivisie, Coupe des Pays-Bas (`KNVB Beker`) |
  | Portugal | Liga Portugal (`Primeira Liga`), Taça de Portugal (`Coupe du Portugal`), Taça da Liga |
  | Belgique | Pro League (`Jupiler Pro League`, `Championnat de Belgique`) |
  | Brésil | Brasileirão (`Campeonato Brasileiro`), Brasileirão Série B (D2) |
  | Argentine | Liga Profesional (`Championnat d'Argentine`) |
  | Uruguay | Championnat d'Uruguay (`Primera División Uruguay`) |
  | Colombie | Primera A (`Liga BetPlay`), Primera B (D2, `Torneo BetPlay`) |
  | Équateur | LigaPro (`Championnat d'Équateur`) |

  Pas encore couverts (faute d'image libre) : Libertadores, Sudamericana, Serie B, Segunda División, Ligue 2, Liga Portugal 2, Eerste Divisie, Challenger Pro League, D1 et D2 tchèques et turques, D2 argentine, uruguayenne et équatorienne, Trophée des champions, Supercoupe d'Allemagne. Ces lignes gardent leur emoji ou la coupe dorée.
- Années séparées par des virgules, en or ; finales perdues en argent (pointillés). Un simple nombre (`| 3`) donne le nombre de titres sans les années.
- Ligne sans `|` : titre de section, avec son total. `!` devant le nom : trophée majeur, bordé d'or.
- Attributs : `titre` (« Palmarès »), `nom`, `periode`. Le total de titres s'affiche dans l'en-tête.

## Carrière (`module_carriere`)
```text
[wrap=carriere nom="Marvin W." role="Entraîneur"]
![portrait](upload://…)
Formé au Portugal, passé par trois clubs en dix ans.
2041 – 2043 | :braga: SC Braga B #c8102e | Liga Portugal 2 | 76 matchs · 41 V · Montée
Premier poste, montée dès la deuxième saison.
2043 – 2045 | :braga: SC Braga #c8102e | Liga Portugal | 98 matchs · 55 V · 1 titre
2045 – | :vianense: Vianense #a78bfa | Liga Portugal | 210 matchs · 132 V · 6 titres
[/wrap]
```

- Ligne `période | club #couleur | contexte | bilan` : une étape de la frise. L'emoji avant le club devient son logo, la couleur `#hex` colore son point, son trait et sa carte. Contexte et bilan sont facultatifs ; le bilan est découpé en pastilles sur `·` ou `,`.
- Pastilles : titres, trophées, coupes en or ; montée, promotion, qualification en vert ; relégation, limogeage en rouge.
- Période ouverte (`2045 –`, `2045 – aujourd'hui`, `en cours`) ou `!` devant : poste actuel, avec « En poste » et un point qui pulse.
- Ligne sans `|` : note de l'étape précédente ; avant la première étape, introduction. Image seule en haut : portrait rond.
- Attributs : `nom`, `role`, `titre` (« Carrière »). L'en-tête compte les clubs et les années.

### Variante stats : la carrière en chiffres

```text
[wrap=carriere style="stats" nom="Groot" role="Entraîneur"]
23/24 | :portugal: | :liga3: | :sporting: | 32 17 6 9 54 33
24/25 | :portugal: | :campeonato: | :vianense: | 36 24 5 7 89 45 | Champion, montée
25/26 | :portugal: | :liga3: | :vianense: | 32 22 4 6 68 33
[/wrap]
```

- Une ligne par saison : `saison | drapeau | ligue | club | matchs V N D buts pour buts contre | note`. Saison : `23/24`, `2034`, `2034/35`.
- Couleur du club : `#hex` après son nom (`:botafogo: Botafogo #000000`) ou dans sa propre case ; tout le bloc du club (en-tête et saisons) est encadré et teinté à sa couleur. Une saison à 0 match affiche « Pas encore de match ».
- Logos dans n'importe quel ordre, chacun avec son nom ou non : `:botafogo: Botafogo | :serieabre: Brasileirao` marche comme `:portugal: | :liga3: | :sporting:`. Drapeau = emoji standard ou drapeau du forum ; ligue = reconnue à son nom ou à celui de son emoji (liga, ligue, league, serie, brasileirão, bundesliga, division, primeira, eredivisie, championship, campeonato, J1, MLS, süper lig…) ; le reste est le club. Sans nom reconnaissable, l'ordre écrit compte : ligue puis club.
- Nombres étiquetés, dans n'importe quel ordre : `32 M, 17 V, 6N, 9D, 54 BP, 33 BC` (aussi `MJ`, `J`, `G`, `P`, `BM`, `BE`). Sinon : 6 nombres = matchs V N D BP BC ; 5 = V N D BP BC ; 4 = matchs V N D ; 3 = V N D. Séparés par des espaces ou des `|`. Les valeurs déjà calculées (`53%`, `+21`, `1.69`) sont ignorées : une ligne copiée d'un tableau complet marche telle quelle. Une ligne d'en-tête (`Saison | Pays | …`) est ignorée.
- Calculé : % de victoires, barre V / N / D (contours vert, jaune, rouge), buts marqués (ballon) et encaissés (filet), différence de buts, buts marqués par match (jauge à l'échelle de la meilleure saison), totaux de carrière (matchs, % de victoires et points par match, buts, clubs et pays).
- Saisons consécutives au même club groupées sous son logo, avec un sous-total (`groupes="non"` pour une liste simple, le club passe alors dans la ligne).
- Records (saisons d'au moins 10 matchs) : meilleur % de victoires, meilleure attaque, meilleure défense ; ligne bordée d'or et pastille.
- Note après les nombres : pastille (titre, coupe, `1er` en or ; montée, qualif en vert ; relégation, limogeage en rouge).
- Texte seul avant la première saison : introduction ; image seule : portrait.
- Attributs : `nom`, `role`, `titre` (« Carrière en chiffres »), `groupes`, `ordre="recent"`.

## Finances (`module_finances`)
```text
[wrap=finances club="Vianense" saison="2050/51"]
Solde bancaire | 48,2 M | 31 M
Budget transferts | 12 M / 35 M
Masse salariale | 1,8 M / 2,1 M
Revenus
:tv: Droits TV | 41 M | 36 M
:ticket: Billetterie | 22 M | +8 %
Transferts | 30 M
Dépenses
Salaires | 38 M | 33 M
Transferts | 45 M
[/wrap]
```

- Avant la première section : indicateurs clés `libellé | valeur | valeur précédente ou variation %`. `12 M / 35 M` donne une jauge (utilisé / plafond, verte, orange au-delà de 75 %, rouge au-delà de 90 %).
- Ligne sans `|` : section. `Revenus` (ou Recettes, Entrées) et `Dépenses` (ou Charges, Sorties) sont totalisées ; le résultat s'affiche dans l'en-tête avec la comparaison revenus / dépenses.
- Lignes de section : barre proportionnelle, part de la section et variation (une hausse de dépense est en rouge).
- Montants : `22 M`, `850 k€`, `1,2 Md`, `1 200 000`, `-3 M`.
- Attributs : `club`, `saison`, `titre` (« Finances »), `devise` (« € » ; `devise="£"`, ou `devise=""` pour aucune).

## Infirmerie (`module_infirmerie`)
```text
[wrap=infirmerie club="Vianense" date="12 mars 2051"]
:portugal: Rui Pereira (BU) | Rupture des ligaments croisés du genou droit | 7 mois
Diogo Costa (G) | Entorse de la cheville gauche | 2/3 semaines
João Silva (MC) | Élongation à l'ischio | 10 jours | incertain pour samedi
Tiago Mendes (DC) | Suspension | 2 matchs
[/wrap]
```

- Ligne `joueur (poste) | blessure | durée | note` (note facultative). Le poste entre parenthèses devient une pastille ; un emoji avant le nom est gardé.
- La zone touchée (tête, épaule, bras, dos, hanche, adducteurs, ischio, cuisse, genou, mollet, cheville, pied…) et le côté (gauche / droit) placent un point sur une silhouette.
- Gravité selon la durée restante : légère (≤ 1 semaine), moyenne (≤ 4 semaines), longue durée. Durées : `10 jours`, `3 semaines`, `4 à 6 semaines`, `7 mois`. `2/3 semaines` (écoulé / total) affiche ce qui reste et une barre de rétablissement.
- `Suspension`, `suspendu`, `carton` : carton rouge à la place de la silhouette. `incertain` ou `doute` : incertain (non compté absent). `reprise` : en reprise.
- Ligne sans `|` : section. Attributs : `club`, `date`, `titre` (« Infirmerie »). L'en-tête compte les absents et la répartition par gravité.

### Annonce de blessure d'un joueur (`[wrap=blessure]`, même réglage)
```text
[wrap=blessure joueur="Rui Pereira" poste="BU" club="Vianense" date="12 mars 2051"]
![photo](upload://…)
Rupture des ligaments croisés du genou droit
Durée | 7 mois
Retour prévu | Octobre 2051
Opération | Réussie
Opéré cette semaine à Porto, il manquera le reste de la saison.
[/wrap]
```

- Image seule : photo du joueur (sans photo, ses initiales). Première ligne de texte : la blessure ; la zone et le côté s'affichent sur une grande silhouette, avec leur nom.
- Lignes `libellé | valeur` : faits en tuiles. La ligne `Durée` (ou Absence, Indisponibilité) donne la gravité et la couleur de la carte ; `2/3 semaines` affiche le temps restant et une barre de rétablissement.
- Autres lignes : communiqué, sous la carte. `Suspension` comme blessure : carton rouge à la place de la silhouette.
- Attributs : `joueur`, `poste`, `club`, `date`, `titre` (« Blessure »).

## Chapitre (`module_chapitre`)
```text
[wrap=chapitre saison="3" episode="12" club="Vianense" date="Août 2051"]
![bannière](upload://…)
:vianense: :portugal:
Le retour au sommet
Une saison pour tout reconquérir, avec un effectif rajeuni.
- Le mercato d'été
- Les premiers matchs
- Le derby du Minho
[/wrap]
```

- Image seule : fond du bandeau, assombri pour lire le texte. Sans image : dégradé aux couleurs du thème et grand numéro d'épisode en filigrane.
- Ligne faite seulement d'emojis ou de logos : rangée de logos en bas du bandeau.
- Première ligne de texte : titre ; lignes suivantes : chapô.
- Liste à puces : sommaire numéroté sous le bandeau.
- Sommaire en liens : `- [Un premier stage](https://fmslife.fr/t/…)` ou `- Un premier stage | https://fmslife.fr/t/…` rend l'élément cliquable (flèche, couleur au survol).
- Récit en actes : `acte="3" actes="10" saison="2" numero="12" saisons="26"` affiche « Acte 3 / 10 · Saison 2 », le grand numéro 12 en filigrane et « 12ᵉ saison sur 26 » en bas. `actes` et `saisons` (les totaux) sont facultatifs ; `numero` choisit le grand numéro (sinon l'épisode, ou la saison quand il y a un acte).
- Acte avec un nom : `acte="0 - Introduction"` affiche « Acte 0 · Introduction » (texte libre aussi : `acte="Prologue"`).
- Post récapitulatif du récit : une liste imbriquée groupe le sommaire par acte (l'acte en étiquette, ses épisodes numérotés dessous, tous cliquables). `sommaire="Le récit"` renomme « Au sommaire ». `Prologue`, `Introduction` ou `Épilogue` seuls deviennent une étiquette, avec leurs épisodes dessous.
```text
[wrap=chapitre surtitre="Sommaire du récit" club="Vianense SC" sommaire="Tous les épisodes"]
:vianense:
La légende du Vianense
26 saisons, 10 actes : retrouvez chaque épisode ici.
- Prologue
  - Le choix du club | https://fmslife.fr/t/…
- Acte 0 · Introduction
  - Présentation du club | https://fmslife.fr/t/…
  - Le staff | https://fmslife.fr/t/…
- Acte 1 · Des débuts dans l'ombre
  - Un premier stage constructif | https://fmslife.fr/t/…
  - L'effectif | https://fmslife.fr/t/…
[/wrap]
```
- Attributs : `saison` et `episode` (ou `chapitre`) forment « Saison 3 · Épisode 12 » ; `surtitre` remplace ce texte (« Saison 2023/2024 », « Prologue »…) ; `club`, `date` ; `titre` à la place de la première ligne.

## Statistiques du récit (`module_stats`)
```text
[wrap=stats club="Vianense" periode="2023 – 2051"]
:sporting: :vianense: :valladolid:
Joueurs les plus capés | Matchs | Buts | Passes
:vianense: | :angola: :portugal: | Carlos Simões | 446 | 44 | 30
:vianense: | :portugal: | Sérgio Mata | 425 | 134 | 98
:sporting: :vianense: | :portugal: | João Infante | 421 | 254 | 27
Meilleurs buteurs | Buts | Matchs
:vianense: | :portugal: | João Infante | 254 | 421
[/wrap]
```

- Avant la première section, une ligne d'emojis seuls : les clubs du récit, en vitrine dans l'en-tête.
- Section : ligne sans nombre. `Titre | Col 1 | Col 2` nomme les colonnes (texte ou emoji) ; la première sert au classement et à la barre de fond. Sans colonnes : celles de l'attribut `colonnes` (« Matchs, Buts, Passes »).
- Joueur : `clubs | nationalités | Prénom Nom | nombres…`. Champs d'emojis avant le nom : emojis personnalisés = clubs (plusieurs se chevauchent), drapeaux = nationalités. Le premier mot du nom est le prénom (en italique), le reste le NOM.
- Tri automatique sur la première colonne, ex aequo au même rang, médailles pour les trois premiers. `tri="non"` garde l'ordre écrit.
- Classements « à venir » (trop tôt dans le récit) : une section sans joueurs (`Meilleurs buteurs | Buts | Matchs` seule) affiche 3 lignes vides en pointillés, « À désigner », et l'étiquette « Classement à venir ». Bloc sans aucune section (juste `club`, `periode` ou des logos) : trois classements vides par défaut, Joueurs les plus capés, Meilleurs buteurs et Meilleurs passeurs, et « À venir » dans l'en-tête. `lignes="5"` change le nombre de lignes vides (1 à 10), `attente="…"` le texte de l'étiquette.
- Attributs : `titre` (« Statistiques du récit »), `club`, `periode`, `colonnes`, `tri`, `lignes`, `attente`.

## Historique des compétitions (`module_historique`)
```text
[wrap=historique competition="Liga Portugal" club="Vianense"]
23/24 | :benfica: SL Benfica | :porto: FC Porto | :sporting: Sporting CP
24/25 | :porto: FC Porto | :braga: SC Braga | :benfica: SL Benfica
25/26 | :vianense: Vianense | :porto: FC Porto | :sporting: Sporting CP
[/wrap]

[wrap=historique competition="Taça de Portugal"]
2050 | :vianense: Vianense | 2-1 | :braga: SC Braga
2051 | :porto: FC Porto | 1-1 (4-3 tab) | :vianense: Vianense
[/wrap]
```

- `saison | 1er | 2e | 3e…` : un podium (or, argent, bronze ; autant de places que voulu). `saison | vainqueur | score | finaliste` : une finale. Saison : `23/24`, `2050`, `2050/51`.
- Une ligne d'emojis seuls avant la première saison : logos de l'en-tête (fédération, ligue).
- Ligne sans saison : `Année | Champion | Vice…` renomme les colonnes ; un texte seul ouvre une section.
- La vraie coupe s'affiche dans l'en-tête si la compétition est reconnue (même liste que le palmarès, `lib/fms-trophees.js`).
- Tableau d'honneur : titres par club, calculés (`honneur="non"` pour le masquer).
- Attributs : `competition`, `club` (mis en avant ; plusieurs séparés par des virgules), `titre` (« Historique »).

### Variante frise : le parcours d'un club

```text
[wrap=historique style="frise" club="Vianense"]
Compétitions | Liga Portugal | Liga 2 | Taça de Portugal | Ligue Europa
2050/51 | Liga 2 : 1er, montée | Taça de Portugal : 1/8
2051/52 | Liga Portugal : 5e | Taça de Portugal : 1/4
2052/53 | Liga Portugal : 3e, qualif Ligue Europa | Taça de Portugal : Vainqueur
2053/54 | Liga Portugal : 2e | Ligue Europa : 1/2
[/wrap]
```

- Saisons en colonnes (la dernière visible, défilement horizontal au-delà), compétitions en lignes.
- `saison | compétition : résultat | …` ; la compétition peut aussi être un emoji (`:taca: 1/4`). `Compétitions | A | B…` (facultatif) fixe l'ordre des lignes et leurs logos.
- Un pion par résultat, avec le résultat en bref (`7e`, `1/4`, `★` pour un titre, `F` pour une finale perdue ; le détail au survol). Couleur devinée d'après le résultat : neutre par défaut, pour une qualification continentale bleu (Ligue des champions), orange (Europa League) ou vert fluo (Conference League), bleu par défaut pour une autre, vert sapin pour une montée, rouge pour une descente, argent pour une finale perdue ou une place de vice-champion, doré avec un éclat qui passe pour un titre. Forcer : `!!` (titre), `!` (couleur du thème) ou `.` (neutre) en début de résultat.
- Mots reconnus pour une qualification continentale : `qualif` avec une coupe, ou directement `Ligue des champions`, `Champions`, `LdC`, `C1` (bleu), `Europa`, `C3` (orange), `Conference`, `C4` (vert fluo), `Europe`, `Libertadores`, `Sudamericana`, `continental`, `AFC`, `CAF`, `CONCACAF` (bleu). Montée : `montée`, `promu`, `promotion`, `accession`. Descente : `descente`, `relégué`, `relégation`. Titre : un résultat qui commence par `Champion`, `Vainqueur`, `Titre`, `Sacre`, `Gagnant`, `1er`, `1re` ou 🏆. Finale perdue : `Finale`, `Finaliste`, `Vice`, `2e` (pas `1/2`, `demi`, `quart`…).
- Un titre (Champion, Vainqueur…) dans l'élite (la première compétition de la ligne `Compétitions`, ou l'attribut `division="Liga Portugal"`) compte aussi comme qualification en Ligue des champions : pion doré avec une pastille bleue, compté dans le bilan. Un titre suivi d'une précision (« Vainqueur, Champions », « Champion, qualif Europa », « …, Conference ») prend une pastille orange ou verte.
- Logo en tête de ligne : un emoji avant le nom dans la ligne `Compétitions` (`:laliga: Liga EA Sport`) ; le logo remplace alors le nom (affiché au survol).
- Bilan en haut (titres, montées, qualifications, finales, descentes) ; apparition de gauche à droite quand la frise arrive à l'écran.
- Attributs : `club`, `titre` (« Frise du parcours »).

## Joueur de la saison (`module_joueursaison`)
```text
[wrap=joueursaison joueur="Afonso Moreira" numero="98" poste="AD" saison="2023/2024" club="Sporting Portugal B" couleur="#00965e"]
![photo](upload://…)
:sporting:
Âge | 18
Nationalité | :portugal:
Apparitions | 15
Buts | 3
Passes | 4
Note moyenne | 7,21
Révélation de la saison, il a gagné sa place chez les pros.
[/wrap]
```

- Première image : photo. Deuxième image (facultative) : ton dos de maillot maison ; sinon un dos façon gabarit de flocage : panneau à la couleur `couleur`, nom de famille (ou `nom`) en haut, grand `numero`.
- Police du flocage : « La Liga 23 - 24 », fournie avec le thème (`assets/police-laliga-23-24.ttf`, voir `CREDITS-POLICES.md`). Le réglage `police_flocage` (adresse d'un autre fichier de police) la remplace.
- Ligne d'emojis seuls : logo du club, dans le bandeau.
- Lignes `libellé | valeur` : statistiques en tuiles (une valeur emoji, comme un drapeau, s'affiche en grand). Une ligne `Note` ou `Moyenne` devient un badge doré sur la photo.
- Autres lignes : texte de présentation.
- Attributs : `joueur`, `numero`, `nom` (nom au dos), `poste`, `saison`, `club`, `titre` (« Joueur de la saison » ; « Révélation de l'année »…), `couleur` (maillot, `#hex`), `texte` (couleur du nom et du numéro ; sinon blanc ou noir selon le maillot).
- Carte « à venir » (trop tôt dans le récit) : sans `joueur`, ou `joueur="?"` (aussi `À venir`, `À désigner`). Silhouette avec un « ? », dos de maillot `???` grisé, « Joueur à désigner / À venir », `attente="…"` pour remplacer « Verdict en fin de saison ». Sans statistiques : tuiles vides Apparitions, Buts, Passes, Note moyenne. Une ligne `Buts |` sans valeur donne aussi une tuile vide (« – »), avec ou sans joueur.

## Rivalité (`module_rivalite`)
```text
[wrap=rivalite coach="Paulo Fonseca" moi="Marvin W." club="Vianense"]
![photo de l'adversaire](upload://…)
2050/51 | :spain: | :atletico: Atletico Madrid | :laliga: | 2-1 | C. Echeverri (55), J. Infante (58, 82)
2050/51 | :spain: | :atletico: Atletico Madrid | :copa: | 0-1 | T. Araújo (45)
[/wrap]
```

- Une ligne par match : `[date] | [drapeau] | club adverse | [compétition] | score | [buteurs]`. Le score se lit de ton point de vue (`2-1` : 2 pour toi) ; `1-1 (4-3 tab)` compte comme un nul.
- Drapeau : emoji standard avant le club. Logo : emoji en tête du club. Compétition : emoji seul (ou texte) après le club.
- Bilan calculé : victoires, nuls, défaites, barre tricolore, buts marqués et encaissés, différence, pourcentage de victoires.
- Première image : photo de l'adversaire ; deuxième image : ta photo, pour un face-à-face.
- Attributs : `coach` (adversaire), `moi`, `club` (ton club), `titre` (« Rivalité »).

## Affluence (`module_affluence`)
```text
[wrap=affluence club="Vianense" stade="Estádio Dr. José de Matos" capacite="12000"]
![photo du stade](upload://…)
2050/51 | 4 120 | 7 850
2051/52 | 6 540 | 10 200
2052/53 | 9 870 | 12 000
2053/54 | 13 450 | 15 000 | 15000
Record | 15 000 | :porto: FC Porto, 2053/54
Le stade a été agrandi à 15 000 places à l'été 2053.
[/wrap]
```

- Une ligne par saison : `saison | moyenne | [meilleure affluence] | [capacité]`. La capacité d'une ligne remplace l'attribut `capacite` (agrandissement du stade).
- `Record | nombre | contexte` : record historique (sinon la meilleure affluence des saisons).
- Nombres acceptés : `6 540`, `6.540`, `6540`, `6,5k`.
- Calculé : moyenne de la dernière saison et évolution, taux de remplissage, progression depuis la première saison, graphique (barres de moyenne, trait doré de meilleure affluence, capacité en pointillés).
- Première image : photo du stade en bandeau. Les autres lignes : texte sous le graphique.
- Attributs : `club`, `stade`, `capacite`, `titre` (« Affluence »).

## Maillots (`module_maillots`)
```text
[wrap=maillots club="Vianense"]
:vianense:
2050/51 | Puma | Câmara Municipal
Domicile | ![](upload://…)
Extérieur | ![](upload://…)
2051/52 | adidas | Emirates
Domicile | #1e3fd0 | #ffffff
Maillot du centenaire
Extérieur | #ffffff | #1e3fd0 | manches
Third | #00965e | #ffffff | rayures | Nike | Spotify
[/wrap]
```

- Ligne de saison : `saison | [équipementier] | [sponsor]`, valables pour tous les maillots de la saison.
- Grille : 3 colonnes jusqu'à 3 maillots (une place reste libre s'il n'y en a que deux), 4 au-delà ; 3 par rangée sur mobile. Maillots générés et images au format du gabarit DF11 (4/5), cadre sombre avec ombre.
- Maillot en image : `nom | image`, ou plusieurs images sur une ligne (leur texte alternatif sert de nom). Un clic agrandit l'image.
- Maillot plat généré : `nom | #couleur | [#couleur 2] | [#couleur 3] | [motif] | [équipementier] | [sponsor]` (les deux derniers remplacent ceux de la saison). La deuxième couleur fait le col et le motif ; sans elle, blanc ou noir selon la couleur principale. La troisième couleur impose celle des marquages (sponsor, équipementier) ; sans elle, choisie automatiquement pour rester lisible.
- Design détaillé : le champ du motif accepte aussi des décors et un col, chacun suivi de ses couleurs : `chevron #ffffff #1b2a4a epaules #1b2a4a rond #ffffff`. Décors : `chevron` (bande en V sur la poitrine, 2 couleurs), `epaules`, `cotes` (panneaux latéraux), `liseres` (filets fins sur les côtés), `vitrail` (éclats géométriques, 2 couleurs), `eclats` (traînées et points, 2 couleurs), `degrade`. Cols : `rond`, `polo`, `v` (ou `col-v`), `montant`. Un motif (`rayures`, `diagonale`…) peut s'y ajouter.
- Blason propre à un maillot : un emoji dans son nom (`Fourth :mon_blason: | …`) remplace celui du club pour ce maillot.
- Sponsor mot + symbole : `boulanger :mon_symbole:` affiche le mot et l'emoji en dessous.
- Style du sponsor, entre crochets à la fin de son nom (sur la ligne de saison ou du maillot) : `Boulanger [minuscules italique]`. Casse : `minuscules`, `majuscules`, `normal` ; graisse : `fin`, `gras` ; police : `serif`, `script`, `italique` ; espacement : `espace`, `serre` ; taille : `grand`, `petit` ; position : `haut`, `bas` ; habillage : `contour` (lettres détourées), `souligne`, `encadre`, `bandeau` (texte en réserve dans un pavé à la couleur des marquages). Les styles se combinent ; avec un style, un sponsor à vrai logo passe en texte.
- Équipementier et sponsor : du texte, ou un emoji / une image (ton propre logo, par exemple un emoji du forum).

### Couvert nativement, sans rien importer

Écrire simplement le nom (majuscules et accents indifférents) suffit. Les marques et sponsors marqués ✔ s'affichent avec leur vrai logo, fourni avec le thème (`assets/kits/`, logos du domaine public de Wikimedia Commons, voir `CREDITS-LOGOS.md`), à la couleur des marquages du maillot. Les autres sont rendus en mot-symbole stylisé. Pour un logo non couvert, ajoute-le en emoji du forum et mets l'emoji à la place du nom.

| Motifs (design) | Rendu |
|---|---|
| `uni` (par défaut) | couleur principale |
| `rayures` | rayures verticales des deux couleurs |
| `bandes` | bandes horizontales des deux couleurs |
| `moitie` | moitié gauche / moitié droite |
| `diagonale` | écharpe en diagonale |
| `manches` | côtés (et manches) à la deuxième couleur |
| `cerceau` | une large bande horizontale sur la poitrine, le sponsor posé dessus |
| `centre` | bande verticale centrale |

| Équipementiers (14) | Sponsors (13) |
|---|---|
| adidas ✔, Nike ✔, Puma ✔, Kappa ✔, Macron ✔, Umbro ✔, Joma ✔, Hummel ✔, New Balance ✔, Le Coq Sportif ✔, Erreà ✔, Lotto ✔, Mizuno ✔, Castore | Emirates ✔, Fly Emirates ✔, Betano ✔, Etihad ✔ (Etihad Airways), Qatar Airways ✔, Jeep ✔, Spotify ✔, Rakuten ✔, bwin ✔, TIM ✔, Pirelli ✔, Visit Rwanda, Boulanger |

Tout autre nom fonctionne aussi, dans un style neutre en capitales. `Texte / Sous-texte` met un sponsor sur deux lignes (`Banco Minho / Seguros`).

Toujours présents sur un maillot généré : cadre sombre avec ombre, col rond, texture discrète du tissu ; couleur des marquages choisie automatiquement pour rester lisible.

- Un emoji seul sur une ligne : blason (avant la première saison pour toutes, sinon pour cette saison). Sans blason : écusson aux initiales du club.
- Une ligne de texte seule après un maillot : note sous ce maillot.
- Attributs : `club`, `titre` (« Maillots »), `ordre="recent"` (dernière saison en premier).

## Merch (`module_merch`)
```text
[wrap=merch club="Vianense" couleur="#1e3fd0"]
2050/51
Afonso Moreira | 98 | 12 450 | Afonso
Rui Fernandes | 10 | 9 800
Javi Corral | 7 | 7 150
Tiago Rubio | 9 | 5 900
Diego Imparato | 23 | 4 300
Total | 52 000
2051/52 | #ffffff | #1e3fd0
Rui Fernandes | 10 | 15 200
Javi Corral | 7 | 11 000 | Corral | ![dos maison](upload://…)
[/wrap]
```

- Ligne de saison : `saison | [#couleur du maillot] | [#couleur du flocage]` (sinon les attributs `couleur` et `texte` ; flocage blanc ou noir selon la couleur).
- Ligne de joueur : `joueur | numéro | ventes | [nom au dos] | [image]`. Classement automatique par ventes, 5 premiers (attribut `max`). Le nom au dos est le nom de famille par défaut.
- Dos généré façon gabarit de flocage (police La Liga 23 - 24), ou ton dos maison si une image est sur la ligne.
- `Total | nombre` : total des ventes de la saison, pour la part de chaque joueur (sinon la somme des lignes).
- Nombres : `12 450`, `12.450`, `12450`, `12,4k`.
- Attributs : `club`, `couleur`, `texte`, `titre` (« Top ventes maillots »), `ordre="recent"`, `max`.

## Newgens (`module_newgens`)
```text
[wrap=newgens club="Vianense" annee="2051"]
:vianense:
Génération | 5 | La meilleure promotion de l'histoire du club
Diogo Mata | 15 | MC | :portugal: | 5 | 2 | Vision de jeu hors norme
Rui Pinto | 16 | BU | :portugal: | 4 | 2.5 | Finisseur
Kofi Mensah | 15 | DC | :ghana: | 3.5 | 2
[/wrap]
```

- `Génération | étoiles | [commentaire]` : niveau de la promotion (0,5 à 5, demi-étoiles comprises : `4.5`, `4,5` ou `★★★★½`). Verdict automatique : dorée (4,5 et plus), très belle (3,5), bonne cuvée (2,5), moyenne (1,5), décevante. Sans cette ligne : moyenne des trois meilleurs potentiels.
- Une ligne par jeune : `nom | âge | poste | drapeau | potentiel | actuel | description`. Tout est facultatif sauf le nom ; le drapeau peut être n'importe où.
- Photo ou facepack : sur la ligne du jeune, ou seule sur la ligne suivante. Sans photo : initiales.
- Un emoji seul avant les jeunes : blason (aussi au dos des cartes).
- Le meilleur potentiel est la pépite : carte dorée, retournée en dernier.
- Animation quand le bloc arrive à l'écran : la jauge et les étoiles se remplissent, le verdict tombe (avec reflet et éclats pour une génération dorée), puis les cartes se retournent une à une. Bouton « Rejouer ». Les lecteurs qui ont réduit les animations dans leur système voient directement le résultat.
- Attributs : `club`, `annee`, `titre` (« Promotion des jeunes »), `verdict` (remplace le verdict automatique).

## Vitrine (`module_vitrine`)
```text
[wrap=vitrine titre="Crossover" style="crossover" camps="L. Jackson | Coach Anibal" couleurs="#b3122e | #0a8a5c"]
Quand deux histoires se croisent.
1 | ![](upload://…)
2 | 2051/52 | ![](upload://…)
[/wrap]
```

- Une image par maillot (dos maison, captures…), avec une légende facultative avant : `légende | image`. Plusieurs images sur une ligne : un maillot chacune. Un clic agrandit l'image.
- Lignes de texte sans image : texte de présentation sous le titre.
- Cadre sombre avec ombre (comme le merch), format 4/5 ; grille sans case vide, dernière rangée centrée ; reflet au survol.
- `style` :
  - `grille` (par défaut) : vitrine simple ;
  - `zoom` : le premier maillot en grand à côté du texte, les autres dessous ;
  - `retour` : maillots floutés, révélés un par un au clic ou d'un coup avec « Tout révéler » ; la légende (par exemple `:benfica: → :vianense:`) apparaît avec le maillot ;
  - `crossover` : deux camps (`camps="A | B"`, `couleurs="#c1 | #c2"`), chaque maillot commence par `1` ou `2` (ou le nom du camp) ; numéro de chronologie en coin et compteur en haut.
- Attributs : `titre` (bandeau « — Titre — »), `surtitre`, `style`, `camps`, `couleurs`.

## Campagne (`module_campagne`)
```text
[wrap=campagne competition="Ligue des champions" couleur="#2652f3" club="Vianense" saison="2051/52"]
:vianense:
Groupes | :it: :juventus: Juventus Turin | 5-4 | M. Mané (43', 81')
1/8 | :england: :man_utd: Manchester United | 2-1 / 1-1 | E. Adjei (37')
Finale | :fr: :psg: Paris Saint-Germain | 1-1 tab 4-3 | F. Benaïssa (62')
[/wrap]
```

- Ligne `phase | [notre logo] [drapeau] logo adversaire Nom | score | buteurs`. Le score est écrit de notre point de vue (nos buts d'abord). Trois logos = notre club, drapeau, adversaire (pour un changement de club en cours de compétition) ; deux = drapeau et adversaire ; un = adversaire. Notre club vient sinon de la ligne d'emojis du haut.
- Phases reconnues et rangées dans l'ordre de la compétition : tours préliminaires, groupes / phase de ligue / poule / journée, barrages / play-off, 1/16, 1/8, 1/4, 1/2, finale. Les matchs de groupes restent sous le nom écrit. `ordre="ecrit"` garde l'ordre des lignes.
- Score : `2-1`, `2-1 a.p.`, `1-1 tab 4-3` (ou `(4-3 tab)`), aller-retour `2-1 / 1-1` ou deux lignes de suite de la même phase contre le même adversaire. `qualifié` ou `éliminé` dans le score force l'issue.
- Match à venir : `à venir` (ou `à jouer`, `?`) à la place du score, puis date et lieu libres (`| à venir | 12 mars, 21h00`). Sans adversaire connu : `1/2 | à venir`. Retour à jouer : `2-1 / à venir` ou `2-1 / 18 mars`, ou deux lignes ; badge « En course », pas d'issue avant le retour. Hors bilan.
- Score coloré : vert (victoire), jaune (nul), rouge (défaite) ; aux tirs au but, la couleur suit l'issue. Aller-retour : score cumulé, détail aller / retour, badge Qualifié ou Éliminé, liseré vert ou rouge.
- Verdict calculé dans l'en-tête : Vainqueur (doré), Finaliste, Éliminé en 1/4, En course… ; `verdict="…"` le remplace. Finale mise en avant, dorée avec un éclat si gagnée.
- Bilan : matchs, victoires, nuls, défaites, buts marqués et encaissés (une séance de tirs au but compte comme un nul).
- Ligne d'emojis seuls avant les matchs : notre club, puis le logo de la compétition (`:vianense: :grootchampions:`). Quand chaque saison donne son club (`2051 | :vianense: Vianense`), un emoji seul en haut est le logo de la compétition. Image seule : logo de la compétition. Sans logo, la vraie coupe s'affiche si la compétition est reconnue (mêmes 47 compétitions que le palmarès) ; `trophee="oui"` l'ajoute à côté du logo.
- Texte seul avant les matchs : introduction.
- Plusieurs campagnes dans un bloc : une ligne `saison | :club: Club` ouvre une campagne (le club contrôlé peut changer d'une saison à l'autre), suivie de ses matchs. Pour une compétition à match unique (supercoupe), la saison peut aussi se mettre en tête du match : `2051 | :fr: :paris: PSG | 1-1 tab 3-4 | …` (sans phase, c'est une finale). En-tête : nombre de titres et pastille `club × n` par club contrôlé ; chaque saison a son cadre, son club et son verdict.
- Campagne sans match (ligne de saison seule, ou bloc vide avec `competition`) : « Pas encore de match joué », verdict « À venir », bilan masqué.
- Saison sans participation : `2027 | :vianense: Vianense | Non qualifié` (avec ou sans le `|` ; aussi `Pas qualifié`, `NQ`, `Absent`, `Forfait`). Cadre grisé en pointillés, verdict « Non qualifié ». Bloc d'une seule saison : `verdict="Non qualifié"` sans match.
- Badge d'issue (Qualifié / Éliminé ; rien sur la finale, déjà dans le verdict) puis score, dans des colonnes fixes : le score est toujours la dernière information à droite, aligné d'une carte à l'autre.
- Attributs : `competition`, `couleur` (`#hex`, couleur de l'en-tête, des étiquettes de phase et du contour ; par défaut celle du thème ou du jelly), `club`, `saison`, `titre` (surtitre, « Campagne »), `verdict`, `ordre`, `trophee`.

## Titre (`module_titre`)
```text
[wrap=titre]Suivi de l'affluence[/wrap]

[wrap=titre surtitre="Partie 2" numero="02" couleur="#2fbf71"]
:vianense:
Suivi de l'affluence
Saison par saison, le stade se remplit.
[/wrap]
```

- Intertitre pour découper un post en parties, au-dessus d'une série de blocs. Bandeau arrondi, liseré de couleur à gauche, filet en dégradé dessous.
- Une ligne : le titre. Plusieurs lignes : ligne d'emojis seuls = logos ; image seule = fond assombri ; première ligne de texte = titre ; lignes suivantes = sous-titre.
- Attributs : `titre` (à la place de la première ligne), `surtitre`, `numero` (grand numéro détouré, « 02 »), `couleur` (`#hex` ; sinon les mêmes couleurs que les autres blocs : celles du jelly ou du thème), `align="centre"`, `taille="petit"` (sous-partie) ou `taille="grand"`.
- Ancre automatique : `#titre-suivi-de-l-affluence` (suffixe `-2`, `-3` si le même titre revient), pour un lien `[Affluence](#titre-suivi-de-l-affluence)` dans un sommaire.

## Couleurs communes des visuels (`scss/fms-visuels.scss`)

Les étoiles de niveau et de potentiel (`.fv-etoiles`, `.fv-note`) sont aussi définies ici, partagées par l'effectif et la fiche joueur.
Compo tactique, score, classement et calendrier partagent les variables `--fv-accent`, `--fv-fond`, `--fv-bord` sur la classe `.fms-visuel`, et les couleurs de zone (`--zone`, classes `--zone-…`). Dans un bloc jelly, le cadre du bloc est masqué : seul celui du visuel reste. `--fv-ligne` (contour des lignes ordinaires) vaut la couleur du thème hors jelly et un gris neutre dans un jelly ; `--fv-moi` est le fond de la ligne de l'équipe du joueur. La liste `$fv-jelly` reprend les bordures des blocs de `scss/electric-menu.scss` : à compléter si on ajoute une couleur jelly.

## Packs (`module_packs`)
Cartes de téléchargement par pays, pour les sujets de la rédaction. Ce module n’a volontairement pas de bouton dans l’éditeur, ni dans le menu « Story » :

```text
[wrap=packs]
**:france: France**
![fc12-france|600x338,50%](upload://…)
- [Ligue 1](https://…) | 53 kits | 06/12/2026
- [Ligue 2](https://…) | 47 kits | nouveau
- [Première Ligue](https://…) | 30 kits | féminines

**:albania: Albanie**
- [Kategoria Superiore](https://…) | 25 kits
[/wrap]
```

- Une ligne en gras ouvre une carte. L'image seule qui suit est son aperçu (600 × 338, fond transparent). Une phrase peut suivre.
- Une ligne de liste par division : le lien, puis des champs facultatifs, dans n'importe quel ordre, séparés par `|` : un nombre (`53 kits`, `12 logos`…), une date, `nouveau`, ou tout autre mot (`féminines`).
- Une ligne sans lien affiche « Bientôt » à la place du bouton.
- Récapitulatif calculé : « 3 divisions, 130 kits ». Le total n'apparaît que si chaque ligne donne un nombre de la même unité.
- À partir de 12 lignes dans le message, une recherche au-dessus du premier bloc filtre tous les blocs du message. `recherche="non"` sur le premier bloc la retire.
- `couleur="#2fbf71"` : couleur du bloc. Sans elle, celle du thème.
- Les liens d'origine sont gardés : le forum continue de compter les clics.
- Module désactivé : le texte reste lisible (noms en gras, images et listes de liens).

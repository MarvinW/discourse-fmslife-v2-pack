// Barre de l'éditeur sur une ligne : les boutons d'une même famille sont
// rangés dans un menu (réglage toolbar_compacte).
//  - Mise en forme : couleur, police, mise en page de titre, retour à la ligne
//  - Alignement : à gauche, centré, à droite, justifié
//  - Images : image, galerie, GIF
// Les boutons viennent de plusieurs endroits (plugin fms-toolbar, composants
// Slick et GIF, Discourse). On ne les recrée pas : chaque entrée de menu
// déclenche l'action du bouton d'origine. Un bouton inconnu reste dans la barre.
import { apiInitializer } from "discourse/lib/api";
import { i18n } from "discourse-i18n";

// groupe : partie de la barre où va le menu. boutons :
// [identifiant, clé du nom dans locales/ (toolbar.…), icône]. Les icônes sont
// redonnées ici : le plugin emploie d'anciens noms, vides dans un menu.
const MENUS = [
  {
    id: "fms_menu_texte",
    groupe: "fontStyles",
    titre: "texte",
    icone: "paintbrush",
    boutons: [
      ["color_ui_button", "couleur", "paintbrush"],
      ["police_ui_button", "police", "font"],
      ["titlenews_ui_button", "titre", "far-newspaper"],
      ["retourligne_ui_button", "ligne", "arrow-turn-down"],
    ],
  },
  {
    id: "fms_menu_alignement",
    groupe: "fontStyles",
    titre: "alignement",
    icone: "align-center",
    boutons: [
      ["floatl_ui_button", "gauche", "indent"],
      ["center_ui_button", "centre", "align-center"],
      ["right_ui_button", "droite", "align-right"],
      ["justify_ui_button", "justifie", "align-justify"],
    ],
  },
  {
    id: "fms_menu_images",
    groupe: "insertions",
    titre: "images",
    icone: "far-image",
    boutons: [
      ["addimg_ui_button", "image", "far-image"],
      ["SlickGallery", "galerie", "images"],
      [/gif/i, "gif"],
    ],
  },
];

const texte = (cle) => i18n(themePrefix(`toolbar.${cle}`));

export function regrouper(toolbar) {
  MENUS.forEach((menu) => {
    const trouves = [];
    menu.boutons.forEach(([id, nom, icone]) => {
      toolbar.groups.forEach((groupe) => {
        const b = groupe.buttons.find((x) => (id instanceof RegExp ? id.test(x.id || "") : x.id === id));
        // un bouton qui ouvre déjà un menu ne peut pas entrer dans un autre
        if (b && !b.popupMenu) {
          trouves.push({ b, nom, icone, groupe });
        }
      });
    });
    // un menu d'une seule entrée n'apporte rien
    if (trouves.length < 2 || !toolbar.groups.some((g) => g.group === menu.groupe)) {
      return;
    }

    trouves.forEach(({ b, groupe }) => {
      groupe.buttons = groupe.buttons.filter((x) => x !== b);
    });
    toolbar.addButton({
      id: menu.id,
      group: menu.groupe,
      icon: menu.icone,
      title: themePrefix(`toolbar.${menu.titre}`),
      popupMenu: {
        options: () =>
          trouves.map(({ b, nom, icone }) => ({
            name: b.id,
            icon: icone || b.icon,
            translatedLabel: texte(nom),
            translatedTitle: b.title,
            condition: !b.hiddenByUser && b.condition(toolbar.context),
            action: () => b.action(),
          })),
      },
    });
  });
}

export default apiInitializer((api) => {
  if (!settings.toolbar_compacte) {
    return;
  }
  // après le démarrage, pour passer derrière tous ceux qui ajoutent un bouton
  let pose = false;
  api.onPageChange(() => {
    if (!pose) {
      pose = true;
      api.onToolbarCreate(regrouper);
    }
  });
});

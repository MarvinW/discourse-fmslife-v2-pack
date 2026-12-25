// Bouton « Story » : la liste de tous les modules du pack dans un menu
// (voir lib/fms-story.js)

import { apiInitializer } from "discourse/lib/api";
import { i18n } from "discourse-i18n";
import { MODULES_STORY } from "../lib/fms-story";

// « Insérer un rapport de scout » → « Rapport de scout »
function nomCourt(texte) {
  const t = texte
    .replace(/^(insérer|ajouter|insert|add)\s+/i, "")
    .replace(/^((une?|des|les?|la|an?|the)\s+|l['’])/i, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export default apiInitializer((api) => {
  if (!settings.menu_story) {
    return;
  }

  api.onToolbarCreate((toolbar) => {
    // aucun module révélé (réglage boutons_reveles) : pas de bouton
    if (!MODULES_STORY.length) {
      return;
    }
    toolbar.addButton({
      id: "fms_story",
      group: "extras",
      icon: "book-open",
      title: themePrefix("story.bouton"),
      popupMenu: {
        options: () =>
          MODULES_STORY.map((m) => {
            const nom = nomCourt(i18n(m.title));
            return {
              name: m.id,
              icon: m.icon,
              translatedLabel: nom,
              translatedTitle: i18n(m.title),
              condition: true,
              action: (e) => m.perform(e),
            };
          }).sort((a, b) => a.translatedLabel.localeCompare(b.translatedLabel, "fr")),
      },
    });
  });
});

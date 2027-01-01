// Module « packs » du FMSLife Pack : cartes de téléchargement par pays
//
//   [wrap=packs]
//   **:france: France**
//   ![fc12-france|600x338,50%](upload://…)
//   - [Ligue 1](https://…) | 53 kits | 06/12/2026
//   - [Ligue 2](https://…) | 47 kits | nouveau
//   [/wrap]
//
// Pas de boutonModule ici, et c'est voulu : ce module sert à la rédaction, il n'est donc
// pas proposé dans l'éditeur. Lecture et rendu : ../lib/fms-packs

import { apiInitializer } from "discourse/lib/api";
import { iconHTML } from "discourse/lib/icon-library";
import { i18n } from "discourse-i18n";
import presenterPacks from "../lib/fms-packs";

export default apiInitializer((api) => {
  if (!settings.module_packs) {
    return;
  }

  const t = (nom, options) => i18n(themePrefix(`packs.${nom}`), options);

  api.decorateCookedElement((message) => presenterPacks(message, { t, icone: iconHTML }), { id: "fms-packs" });
});

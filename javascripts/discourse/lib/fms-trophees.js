// Coupes reconnues par leur nom, partagées par le palmarès et l'historique
// des compétitions. Images du thème « trophee_<clé> » (assets, crédits dans
// CREDITS-TROPHEES.md) : passer settings.theme_uploads à imageTrophee.

// trophées reconnus : nom de la compétition → image du thème
// « trophee_<clé> » (assets, crédits dans CREDITS-TROPHEES.md)
export const TROPHEES = {
  ldc: ["ligue des champions", "ligue des champions uefa", "champions league", "uefa champions league", "ldc", "c1", "coupe des clubs champions", "coupe d europe des clubs champions"],
  europa: ["europa league", "ligue europa", "uefa europa league", "c3", "coupe uefa"],
  conference: ["conference league", "ligue conference", "europa conference league", "uefa conference league", "c4"],
  supercoupe_europe: ["supercoupe d europe", "supercoupe de l uefa", "uefa super cup", "super coupe d europe"],
  euro: ["euro", "championnat d europe", "coupe henri delaunay", "uefa euro"],
  nations: ["ligue des nations", "nations league", "uefa nations league"],
  coupe_monde: ["coupe du monde", "world cup", "fifa world cup", "mondial"],
  mondial_clubs: ["coupe du monde des clubs", "mondial des clubs", "club world cup", "fifa club world cup"],
  intercontinentale: ["coupe intercontinentale", "intercontinentale", "intercontinental cup", "fifa intercontinental cup"],
  recopa: ["recopa", "recopa sudamericana"],
  copa_america: ["copa america", "coupe d amerique du sud", "conmebol copa america"],
  premier_league: ["premier league", "championnat d angleterre"],
  liga: ["liga", "la liga", "laliga", "liga ea sports", "championnat d espagne"],
  serie_a: ["serie a", "scudetto", "championnat d italie"],
  bundesliga: ["bundesliga", "championnat d allemagne"],
  ligue1: ["ligue 1", "championnat de france"],
  liga_portugal: ["liga portugal", "primeira liga", "liga nos", "liga betclic", "championnat du portugal"],
  argentine: ["liga profesional", "liga profesional argentina", "primera division argentine", "superliga argentine", "championnat d argentine"],
  fa_cup: ["fa cup", "coupe d angleterre"],
  copa_del_rey: ["copa del rey", "coupe du roi", "coupe d espagne"],
  coppa_italia: ["coppa italia", "coupe d italie"],
  dfb_pokal: ["dfb pokal", "coupe d allemagne"],
  coupe_de_france: ["coupe de france"],
  taca: ["taca de portugal", "coupe du portugal"],
  supercoupe_italie: ["supercoppa italiana", "supercoupe d italie"],
  supercoupe_espagne: ["supercopa de espana", "supercoupe d espagne"],
  coupe_ligue: ["coupe de la ligue"],
  brasileirao: ["brasileirao", "brasileirao serie a", "campeonato brasileiro", "championnat du bresil"],
  afc_cl: ["ligue des champions afc", "afc champions league", "afc champions league elite"],
  caf_cl: ["ligue des champions caf", "caf champions league"],
  concacaf_cl: ["ligue des champions concacaf", "concacaf champions league", "concacaf champions cup", "coupe des champions concacaf"],
  can: ["coupe d afrique des nations", "can", "afcon", "africa cup of nations"],
  asian_cup: ["coupe d asie", "coupe d asie des nations", "asian cup", "afc asian cup"],
  gold_cup: ["gold cup", "concacaf gold cup"],
  championship: ["championship", "efl championship"],
  bundesliga2: ["2 bundesliga", "bundesliga 2", "zweite bundesliga"],
  eredivisie: ["eredivisie", "championnat des pays bas"],
  pro_league: ["pro league", "jupiler pro league", "first division a", "championnat de belgique"],
  brasileirao_b: ["brasileirao serie b", "serie b bresil", "championnat du bresil serie b"],
  uruguay: ["championnat d uruguay", "primera division uruguay", "campeonato uruguayo", "liga auf uruguaya"],
  colombie: ["primera a", "liga betplay", "championnat de colombie", "categoria primera a"],
  colombie_b: ["primera b", "torneo betplay", "categoria primera b"],
  equateur: ["ligapro", "liga pro", "championnat d equateur", "serie a equateur"],
  community_shield: ["community shield", "charity shield", "fa community shield"],
  knvb: ["knvb beker", "knvb cup", "coupe des pays bas"],
  taca_liga: ["taca da liga", "coupe de la ligue portugaise"],
  efl_cup: ["efl cup", "league cup", "carabao cup", "coupe de la ligue anglaise"],
};

const normaliser_nom = (t) =>
  (t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(19|20)\d{2}(\s+\d{2,4})?\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const INDEX_TROPHEES = new Map();
Object.entries(TROPHEES).forEach(([cle, noms]) =>
  noms.forEach((n) => INDEX_TROPHEES.set(normaliser_nom(n), cle))
);

export function imageTrophee(nom, uploads) {
  const cle = INDEX_TROPHEES.get(normaliser_nom(nom));
  return cle ? uploads?.[`trophee_${cle}`] || null : null;
}

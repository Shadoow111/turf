/** Données inventées, réservées aux tests : elles ne sont jamais compilées dans le site. */
import type { CourseResume, Detail, Jour, Partant } from "../../src/types";

const MIN = 60_000;

export function donneesDeTest({ ageCotes = 2, etat = "test" as Jour["etat"], arrivee = null as number[][] | null, deux = false } = {}): Record<string, unknown> {
  const t = Date.now();
  const base = {
    r: 1, hippodrome: "VINCENNES", pays: "FRA", nom: "PRIX DE TEST", discipline: "TROT_ATTELE", distance: 2700, partants: 3,
    statut: arrivee ? "ARRIVEE_DEFINITIVE_COMPLETE" : "PROGRAMMEE", arrivee, cotes_a: t - ageCotes * MIN,
  };
  const depart = arrivee ? t - 20 * MIN : t + 14 * MIN;
  const c1: CourseResume = { ...base, id: "20990101-R1-C2", c: 2, depart, conseil: {
    jouer: true, raison: "Le modèle voit le 7 plus haut que le marché.", pris_a: t - ageCotes * MIN,
    tickets: [{ pari: "SIMPLE_GAGNANT", chevaux: [{ num: 7, nom: "ETOILE DE TEST" }], mise_min: 2, fraction: 0.01, proba: 0.24, rapport: 5.1, esperance: 0.22, esperance_basse: 0.04 },
      ...(deux ? [{ pari: "COUPLE_PLACE", chevaux: [{ num: 7, nom: "ETOILE DE TEST" }, { num: 1, nom: "FAUX DEPART" }], mise_min: 1, fraction: 0.006, proba: 0.3, rapport: 4, esperance: 0.2, esperance_basse: 0.03, au_moins_un: 0.41 }] : [])].map((t) => ({ ...t, au_moins_un: 0.41 })) } };
  const c2: CourseResume = { ...base, id: "20990101-R1-C3", c: 3, depart: t + 44 * MIN, arrivee: null, tete: [{ num: 1, nom: "FAUX DEPART", p: 0.44 }, { num: 3, nom: "GRAND ESSAI", p: 0.32 }],
    meilleur: { pari: "SIMPLE_PLACE", esperance: -0.08 }, conseil: { jouer: false, raison: "Aucun écart suffisant avec le marché.", pris_a: t, tickets: [] } };
  const c3: CourseResume = { ...c2, id: "20990101-R2-C1", r: 2, c: 1, hippodrome: "CAGNES/MER", depart: t + 150 * MIN, meilleur: null,
    conseil: { jouer: false, raison: "", pris_a: null, tickets: [] } };
  const p = (num: number, nom: string, cote: number, m: number, f: number): Partant => ({
    num, nom, non_partant: false, driver: "A.TEST", entraineur: "B.TEST", musique: "1a2a3a", age: 5, sexe: "MALES", poids: null, corde: null,
    recul: null, deferre: "DEFERRE_ANTERIEURS_POSTERIEURS", cote, place: null, p_marche: m, p_modele: f, p_bas: f - 0.04, p_haut: f + 0.04,
    raisons: num === 7 ? [{ texte: "forme récente", effet: 0.3 }] : [] });
  const detail = (c: CourseResume): Detail => ({ ...c, allocation: 40000, terrain: null, parcours: null, conditions: null,
    liste: [p(7, "ETOILE DE TEST", 5, 0.17, 0.24), p(1, "FAUX DEPART", 1.8, 0.5, 0.44), p(3, "GRAND ESSAI", 2.6, 0.33, 0.32)],
    evolution: [{ t: t - 30 * MIN, cotes: { 7: 7, 1: 1.7, 3: 2.7 } }, { t: t - 2 * MIN, cotes: { 7: 5, 1: 1.8, 3: 2.6 } }],
    comparaison: [{ pari: "SIMPLE_GAGNANT", chevaux: [7], proba: 0.24, rapport: 5.1, esperance: 0.22, esperance_basse: 0.04 }, { pari: "SIMPLE_GAGNANT", chevaux: [3], proba: 0.32, rapport: 2.6, esperance: -0.17, esperance_basse: -0.3 }],
    rapports: arrivee ? [{ pari: "SIMPLE_GAGNANT", libelle: "Simple Gagnant", combinaison: String(arrivee[0]![0]), rapport: 5.3, rembourse: false }] : [] });
  const jour: Jour = { jour: new Date(t).toISOString().slice(0, 10), maj: t, etat, masse: "pdv", courses: [c1, c2, c3] };
  const tri = [-0.004, -0.012, 0.003];
  const r = { n: 420, rendement: -0.08, bas: -0.19, haut: 0.04, sans_top3: -0.12, serie_perdante: 21 };
  const modele = {
    maj: t, direct: { etat, courses: 120, paris: 3, paris_requis: 500, logloss_modele: 1.91, logloss_marche: 1.92, ecart: tri, rendement: [-0.2, -1, 0.9], courbe: [-1, 3.3, 2.3] },
    fictifs: [{ course: "20990101-R1-C1", fait_a: t, pari: "SIMPLE_GAGNANT", chevaux: [4], proba: 0.2, rapport: 5.3, gain: 5.3 }],
    backtest: { periode: ["2099-01-01", "2099-03-01"], courses: 1500,
      logloss: { marche: { valeur: 1.92, brier: 0.8, ecart_au_marche: [0, 0, 0] }, final: { valeur: 1.916, brier: 0.8, ecart_au_marche: tri }, marche_a_la_fin: { valeur: 1.85, brier: 0.78, ecart_au_marche: [-0.1, -0.12, -0.08] } },
      disciplines: { trot: { courses: 700, ecart_au_marche: tri, paris: { n: 0 } } }, benter: {},
      calibration: { modele: [{ annonce: 0.05, observe: 0.06, n: 900 }, { annonce: 0.3, observe: 0.28, n: 200 }], marche: [{ annonce: 0.06, observe: 0.05, n: 900 }] },
      meilleurs_tickets: { TRIO: r }, paris: r, paris_par_type: { SIMPLE_GAGNANT: r }, reperes: { favori: r, hasard: r } } };
  return { "jour.json": jour, "modele.json": modele, "courses/20990101-R1-C2.json": detail(c1), "courses/20990101-R1-C3.json": detail(c2) };
}

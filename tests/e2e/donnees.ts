/** Données inventées, réservées aux tests : elles ne sont jamais compilées dans le site. */
import type { CourseResume, Detail, Jour, Partant } from "../../src/types";

const MIN = 60_000;

export function donneesDeTest({ ageCotes = 2, etat = "test" as Jour["etat"], arrivee = null as number[][] | null } = {}): Record<string, unknown> {
  const t = Date.now();
  const base = {
    r: 1, hippodrome: "VINCENNES", pays: "FRA", nom: "PRIX DE TEST", discipline: "TROT_ATTELE", distance: 2700, partants: 3,
    statut: arrivee ? "ARRIVEE_DEFINITIVE_COMPLETE" : "PROGRAMMEE", arrivee, cotes_a: t - ageCotes * MIN,
  };
  const depart = arrivee ? t - 20 * MIN : t + 14 * MIN;
  const c1: CourseResume = { ...base, id: "20990101-R1-C2", c: 2, depart, conseil: {
    jouer: true, raison: "Le modèle voit le 7 plus haut que le marché.", pris_a: t - ageCotes * MIN,
    tickets: [{ pari: "SIMPLE_GAGNANT", chevaux: [{ num: 7, nom: "ETOILE DE TEST" }], mise_min: 2, fraction: 0.01, proba: 0.24, rapport: 5.1, esperance: 0.22, esperance_basse: 0.04 }] } };
  const c2: CourseResume = { ...base, id: "20990101-R1-C3", c: 3, depart: t + 44 * MIN, arrivee: null, conseil: {
    jouer: false, raison: "Aucun écart suffisant avec le marché.", pris_a: t, tickets: [] } };
  const p = (num: number, nom: string, cote: number, m: number, f: number): Partant => ({
    num, nom, non_partant: false, driver: "A.TEST", entraineur: "B.TEST", musique: "1a2a3a", age: 5, sexe: "MALES", poids: null, corde: null,
    recul: null, deferre: "DEFERRE_ANTERIEURS_POSTERIEURS", cote, place: null, p_marche: m, p_modele: f, p_bas: f - 0.04, p_haut: f + 0.04,
    raisons: num === 7 ? [{ texte: "forme récente", effet: 0.3 }] : [] });
  const detail = (c: CourseResume): Detail => ({ ...c, allocation: 40000, terrain: null, parcours: null, conditions: null,
    liste: [p(7, "ETOILE DE TEST", 5, 0.17, 0.24), p(1, "FAUX DEPART", 1.8, 0.5, 0.44), p(3, "GRAND ESSAI", 2.6, 0.33, 0.32)],
    evolution: [{ t: t - 30 * MIN, cotes: { 7: 7, 1: 1.7, 3: 2.7 } }, { t: t - 2 * MIN, cotes: { 7: 5, 1: 1.8, 3: 2.6 } }],
    comparaison: [{ pari: "SIMPLE_GAGNANT", chevaux: [7], proba: 0.24, rapport: 5.1, esperance: 0.22, esperance_basse: 0.04 }],
    rapports: arrivee ? [{ pari: "SIMPLE_GAGNANT", libelle: "Simple Gagnant", combinaison: String(arrivee[0]![0]), rapport: 5.3 }] : [] });
  const jour: Jour = { jour: new Date(t).toISOString().slice(0, 10), maj: t, etat, masse: "pdv", courses: [c1, c2] };
  return { "jour.json": jour, "courses/20990101-R1-C2.json": detail(c1), "courses/20990101-R1-C3.json": detail(c2) };
}

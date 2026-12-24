import { beforeEach, describe, expect, it } from "vitest";
import { bilan, cleTicket, exporter, garderParis, garderReglages, importer, paris, perteDuMois, regler, repartir, type Pari } from "../src/jeu";
import type { CourseResume, Jour } from "../src/types";

const memoire = new Map<string, string>();
globalThis.localStorage = { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) } as unknown as Storage;
beforeEach(() => memoire.clear());

const T = Date.parse("2099-06-15T12:00:00Z");
const course = (id: string, fraction: number, mise_min = 1): CourseResume => ({
  id, r: 1, c: 1, hippodrome: "H", pays: "FRA", nom: "N", depart: T + 6e5, discipline: "PLAT", distance: 1600, partants: 8, statut: "", arrivee: null, cotes_a: T,
  conseil: { jouer: true, raison: "", pris_a: T, tickets: [{ pari: "SIMPLE_GAGNANT", chevaux: [{ num: 4, nom: "X" }], mise_min, fraction, proba: 0.3, rapport: 4, esperance: 0.2, esperance_basse: 0.05 }] } });
const jour = (courses: CourseResume[], etat: Jour["etat"] = "valide"): Jour => ({ jour: "2099-06-15", maj: T, etat, masse: "pdv", courses });
const pari = (x: Partial<Pari> = {}): Pari => ({ id: Math.random().toString(), course: "Z", lieu: "R1 C1", depart: T, pari: "SIMPLE_GAGNANT", chevaux: [4], mise: 10, rapportAttendu: 4, proba: 0.3, fictif: false, joueA: T, gain: null, ...x });
const R = { capital: 1000, perteMax: 100, budgetJour: null };

describe("répartition", () => {
  it("vaut zéro sans opportunité", () => expect(repartir(jour([]), R, [], T).budget).toBe(0));
  it("suit la part du capital", () => {
    const c = course("A", 0.01);
    expect(repartir(jour([c]), R, [], T).mises.get(cleTicket("A", c.conseil.tickets[0]!))).toBe(10);
  });
  it("plafonne la journée à 6 % du capital", () =>
    expect(repartir(jour([1, 2, 3, 4, 5].map((i) => course(`A${i}`, 0.02))), R, [], T).budget).toBeLessThanOrEqual(60));
  it("compte ce qui est déjà joué sur la course", () =>
    expect(repartir(jour([course("A", 0.02)]), R, [pari({ course: "A", chevaux: [2], mise: 25, gain: 25 })], T).mises.values().next().value).toBe(5));
  it("ignore un conseil aux cotes trop vieilles", () => {
    const c = course("A", 0.02);
    c.conseil.pris_a = T - 36e5;
    expect(repartir(jour([c]), R, [], T).budget).toBe(0);
  });
  it("n'arrondit jamais vers le haut", () =>
    expect([...repartir(jour([course("A", 0.001, 2)]), R, [], T).mises.values()]).toEqual([0]));
  it("le budget du jour ne peut que réduire", () => {
    const j = jour([course("A", 0.02)]);
    expect(repartir(j, { ...R, budgetJour: 5 }, [], T).budget).toBe(5);
    expect(repartir(j, { ...R, budgetJour: 900 }, [], T).budget).toBe(20);
  });
  it("s'arrête à la perte maximale du mois", () => {
    const l = [pari({ mise: 100, gain: 0 })];
    expect(repartir(jour([course("A", 0.01)]), R, l, T).bloque).toContain("Perte maximale");
    expect(repartir(jour([course("A", 0.01)]), R, [pari({ mise: 100, gain: 0, joueA: T - 40 * 864e5 })], T).bloque).toBeNull();
  });
  it("ne dépasse pas ce qui reste avant la perte maximale", () =>
    expect(repartir(jour([course("A", 0.02)]), R, [pari({ mise: 93, gain: 0, joueA: T - 2 * 864e5 })], T).budget).toBe(7));
  it("n'augmente pas après une perte", () => {
    const j = jour([course("A", 0.01)]);
    const [avant] = repartir(j, R, [], T).mises.values(), [apres] = repartir(j, R, [pari({ gain: 0 })], T).mises.values();
    expect(apres!).toBeLessThanOrEqual(avant!);
  });
  it("les paris fictifs ne comptent pas comme pertes réelles", () => expect(perteDuMois([pari({ fictif: true, gain: 0 })], T)).toBe(0));
});

describe("règlement", () => {
  const liste = [1, 2, 3, 4, 5, 6].map((num) => ({ num, non_partant: num === 6 }));
  const d = (...r: [string, string, string, number, boolean?][]) => ({ statut: "ARRIVEE_DEFINITIVE", liste, rapports: r.map(([pari, libelle, combinaison, rapport, rembourse = false]) => ({ pari, libelle, combinaison, rapport, rembourse })) });
  it("simple gagné, perdu, non partant, absent", () => {
    const x = d(["SIMPLE_GAGNANT", "Simple", "4", 5.3]);
    expect([regler("SIMPLE_GAGNANT", [4], x), regler("SIMPLE_GAGNANT", [1], x), regler("SIMPLE_GAGNANT", [6], x), regler("TRIO", [1, 2, 3], x)]).toEqual([5.3, 0, 1, null]);
  });
  it("respecte l'ordre quand le pari le demande", () => {
    const x = d(["COUPLE_ORDRE", "Ordre", "4-1", 20], ["COUPLE_GAGNANT", "Couplé", "4-1", 9]);
    expect([regler("COUPLE_ORDRE", [1, 4], x), regler("COUPLE_ORDRE", [4, 1], x), regler("COUPLE_GAGNANT", [1, 4], x)]).toEqual([0, 20, 9]);
  });
  it("ordre et désordre du Tiercé", () => {
    const x = d(["TIERCE", "Tiercé Ordre", "4-1-2", 90], ["TIERCE", "Tiercé Désordre", "4-1-2", 15]);
    expect([regler("TIERCE", [4, 1, 2], x), regler("TIERCE", [1, 2, 4], x), regler("TIERCE", [1, 2, 3], x)]).toEqual([90, 15, 0]);
  });
  it("course annulée ou pari remboursé", () => {
    expect(regler("TRIO", [1, 2, 3], { ...d(), statut: "COURSE_ANNULEE" })).toBe(1);
    expect(regler("TRIO", [1, 2, 3], d(["TRIO", "Trio", "", 0, true]))).toBe(1);
  });
});

describe("carnet", () => {
  it("compare réel et attendu", () => {
    const b = bilan([pari({ gain: 40 }), pari({ gain: 0, depart: T + 1 }), pari()]);
    expect([b.n, b.mise, b.net, b.courbe]).toEqual([2, 20, 20, [30, 20]]);
    expect(b.attendu).toBeCloseTo(0.2);
  });
  it("exporte puis importe sans doublon", () => {
    garderReglages(R); garderParis([pari({ id: "a" }), pari({ id: "b" })]);
    const f = exporter();
    expect(importer(f)).toBe(0);
    memoire.clear();
    expect(importer(f)).toBe(2);
    expect(paris()).toHaveLength(2);
  });
  it("refuse un fichier étranger sans rien changer", () => {
    garderParis([pari()]);
    expect(() => importer('{"version":1,"paris":[{"id":3}]}')).toThrow();
    expect(paris()).toHaveLength(1);
  });
});

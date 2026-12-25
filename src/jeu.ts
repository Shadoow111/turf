/**
 * Argent et paris de l'utilisateur. Tout est calculé et gardé dans le navigateur, rien n'est envoyé.
 * Le moteur ne publie que des parts de capital ; c'est ici qu'elles deviennent des euros.
 */
import { conseilPerime, JOUR_PERIME } from "./donnees";
import { e, euros, pct } from "./format";
import type { CourseResume, Detail, Jour, Ticket } from "./types";

export interface Reglages { capital: number; perteMax: number; budgetJour: number | null }
export interface Pari {
  id: string; course: string; lieu: string; depart: number; pari: string; chevaux: number[];
  mise: number; rapportAttendu: number; proba: number; fictif: boolean; joueA: number;
  /** Gain total encaissé en euros, mise comprise. null : pas encore réglé. */
  gain: number | null; manuel?: boolean;
}

const lire = <T>(cle: string, defaut: T): T => {
  try { return (JSON.parse(localStorage.getItem(cle) ?? "null") as T | null) ?? defaut; } catch { return defaut; }
};
const ecrire = (cle: string, v: unknown) => localStorage.setItem(cle, JSON.stringify(v));

export const reglages = () => lire<Reglages | null>("turf.reglages", null);
export const garderReglages = (r: Reglages) => ecrire("turf.reglages", r);
export const paris = () => lire<Pari[]>("turf.paris", []);
export const garderParis = (l: Pari[]) => ecrire("turf.paris", l);

const mois = (t: number) => new Date(t).toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" }).slice(0, 7);
const jourDe = (t: number) => new Date(t).toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" });

/** Perte du mois en cours sur les vrais paris. Un pari en attente compte comme perdu, par prudence. */
export function perteDuMois(l: Pari[], maintenant: number): number {
  return Math.max(0, l.filter((p) => !p.fictif && mois(p.joueA) === mois(maintenant)).reduce((s, p) => s + p.mise - (p.gain ?? 0), 0));
}

export interface Repartition {
  bloque: string | null; // raison pour laquelle on ne mise rien
  budget: number; // budget suggéré du jour
  engage: number; // déjà joué aujourd'hui
  mises: Map<string, number>; // clé course|pari|chevaux -> euros, 0 = trop petit pour être joué
}

export const cleTicket = (course: string, t: { pari: string; chevaux: { num: number }[] }) =>
  `${course}|${t.pari}|${t.chevaux.map((h) => h.num).join("-")}`;

export const PLAFOND_JOUR = 0.06, PLAFOND_COURSE = 0.03;

/**
 * Du capital aux mises. Le budget du jour est la somme des mises conseillées, donc 0 sans opportunité.
 * Les plafonds ne font que réduire. On arrondit vers le bas à un multiple de la mise de base :
 * si la mise conseillée n'atteint pas le minimum du pari, on ne joue pas, on n'arrondit jamais vers le haut.
 */
export function repartir(jour: Jour, r: Reglages | null, l: Pari[], maintenant: number): Repartition {
  const rep: Repartition = { bloque: null, budget: 0, engage: 0, mises: new Map() };
  if (!r || !(r.capital > 0)) return { ...rep, bloque: "Indique ton capital de jeu dans Budget pour voir les mises en euros." };
  const reel = jour.etat === "valide";
  const siens = l.filter((p) => p.fictif !== reel);
  rep.engage = siens.filter((p) => jourDe(p.joueA) === jourDe(maintenant)).reduce((s, p) => s + p.mise, 0);
  const perte = perteDuMois(l, maintenant);
  if (r.perteMax > 0 && perte >= r.perteMax) return { ...rep, bloque: "Perte maximale du mois atteinte. Plus aucun conseil avant le mois prochain." };
  const deja = new Set(siens.map((p) => `${p.course}|${p.pari}|${p.chevaux.join("-")}`));
  const tickets = jour.courses.filter((c) => c.conseil.jouer && !conseilPerime(c.conseil.pris_a, c.depart, maintenant) && maintenant - jour.maj <= JOUR_PERIME).sort((a, b) => a.depart - b.depart)
    .flatMap((c) => c.conseil.tickets.map((t) => ({ cle: cleTicket(c.id, t), t, course: c.id }))).filter((x) => !deja.has(x.cle));
  const voulu = tickets.reduce((s, x) => s + x.t.fraction * r.capital, 0);
  const plafonds = [PLAFOND_JOUR * r.capital - rep.engage];
  if (r.budgetJour != null) plafonds.push(r.budgetJour - rep.engage);
  if (r.perteMax > 0) plafonds.push(r.perteMax - perte);
  const permis = Math.max(0, Math.min(...plafonds));
  const echelle = voulu > 0 ? Math.min(1, permis / voulu) : 0;
  const surCourse = new Map<string, number>();
  for (const p of siens) surCourse.set(p.course, (surCourse.get(p.course) ?? 0) + p.mise);
  for (const { cle, t, course } of tickets) {
    const pris = surCourse.get(course) ?? 0;
    const voulue = Math.max(0, Math.min(t.fraction * r.capital * echelle, PLAFOND_COURSE * r.capital - pris));
    const mise = Math.floor(voulue / t.mise_min + 1e-9) * t.mise_min;
    surCourse.set(course, pris + mise);
    rep.mises.set(cle, mise);
    rep.budget += mise;
  }
  rep.budget += rep.engage;
  return rep;
}

export function miseAffichee(t: Ticket, c: CourseResume, jour: Jour): { texte: string; note: string } {
  const part = `${pct(t.fraction, 2)} du capital`;
  const rep = repartir(jour, reglages(), paris(), Date.now());
  if (rep.bloque) return { texte: pct(t.fraction, 2), note: reglages() ? e(rep.bloque) : "du capital" };
  const m = rep.mises.get(cleTicket(c.id, t));
  if (m === undefined) return { texte: "Joué", note: part };
  if (m === 0) return { texte: "0\u00a0€", note: `mise trop petite, minimum ${euros(t.mise_min)}` };
  return { texte: euros(m), note: part };
}

/** Somme des mises conseillées d'une course, ou null si on ne peut pas la dire en euros. */
export function totalCourse(c: CourseResume, jour: Jour): number | null {
  const rep = repartir(jour, reglages(), paris(), Date.now());
  return rep.bloque ? null : c.conseil.tickets.reduce((s, t) => s + (rep.mises.get(cleTicket(c.id, t)) ?? 0), 0);
}

export const boutonJoue = (c: CourseResume, t: Ticket) =>
  paris().some((p) => `${p.course}|${p.pari}|${p.chevaux.join("-")}` === cleTicket(c.id, t)) ? "" :
  `<div class="actions"><button type="button" class="bouton second" data-joue="${e(cleTicket(c.id, t))}">Je l'ai joué</button></div>`;

// --- Règlement avec les rapports officiels, mêmes règles que le moteur ---

const ORDRE = new Set(["COUPLE_ORDRE", "TRIO_ORDRE", "SUPER_QUATRE"]);
const RANGS = new Set(["TIERCE", "QUARTE_PLUS", "QUINTE_PLUS"]);
const pareil = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const inclus = (a: number[], b: number[]) => a.every((x) => b.includes(x));

/** Rapport pour 1 € misé : 1 = remboursé, 0 = perdu, null = pas réglable automatiquement. */
export function regler(pari: string, choix: number[], d: Pick<Detail, "rapports" | "statut"> & { liste: Pick<Detail["liste"][number], "num" | "non_partant">[] }): number | null {
  if (d.statut === "COURSE_ANNULEE") return 1;
  const lignes = d.rapports.filter((r) => r.pari === pari);
  if (!lignes.length) return null;
  if (lignes.some((r) => r.rembourse)) return 1;
  const absents = choix.filter((n) => d.liste.find((p) => p.num === n)?.non_partant);
  const nums = (s: string) => s.split("-").filter((x) => /^\d+$/.test(x)).map(Number);
  const pleines = lignes.filter((r) => !r.combinaison.includes("NP"));
  const mieux = (l: typeof lignes) => Math.max(0, ...l.map((r) => r.rapport));
  const presents = choix.filter((n) => !absents.includes(n));
  if (pari === "MULTI" || pari === "MINI_MULTI") {
    if (presents.length < 4) return 1;
    return mieux(pleines.filter((r) => r.libelle.toLowerCase().endsWith(`en ${presents.length}`) && inclus(nums(r.combinaison), presents)));
  }
  if (absents.length) {
    if (choix.length === 1 || !presents.length || pari === "COUPLE_ORDRE") return 1;
    if (absents.length > 1) return presents.length < 2 || ["TRIO", "TRIO_ORDRE", "TIERCE"].includes(pari) ? 1 : null;
    const np = lignes.find((r) => r.combinaison.includes("NP") && inclus(nums(r.combinaison), presents) && nums(r.combinaison).length === presents.length);
    if (np && np.rapport > 0) return np.rapport;
    return ["QUARTE_PLUS", "QUINTE_PLUS", "SUPER_QUATRE", "PICK5"].includes(pari) ? null : 0;
  }
  return mieux(pleines.filter((r) => {
    const c = nums(r.combinaison), lib = r.libelle.toLowerCase();
    if (RANGS.has(pari)) {
      if (lib.includes("désordre")) return c.length === choix.length && inclus(c, choix);
      return lib.includes("ordre") ? pareil(c, choix) : inclus(c, choix);
    }
    return ORDRE.has(pari) ? pareil(c, choix) : c.length === choix.length && inclus(c, choix);
  }));
}

/** Règle les paris en attente dont la course est arrivée. Renvoie vrai si quelque chose a changé. */
export async function reglerEnAttente(charger: (id: string) => Promise<Detail>): Promise<boolean> {
  const attente = paris().filter((p) => p.gain == null && p.depart < Date.now() - 5 * 60_000);
  const gains = new Map<string, number>();
  const details = new Map<string, Promise<Detail | null>>();
  for (const p of attente) {
    if (!details.has(p.course)) details.set(p.course, charger(p.course).catch(() => null));
    const d = await details.get(p.course)!;
    const g = d && regler(p.pari, p.chevaux, d);
    if (g != null) gains.set(p.id, Math.round(p.mise * g * 100) / 100);
  }
  if (gains.size) garderParis(paris().map((p) => (gains.has(p.id) ? { ...p, gain: gains.get(p.id)! } : p)));
  return gains.size > 0;
}

/** Bilan des paris réglés. `attendu` : ce que les probabilités annonçaient au moment de jouer. */
export function bilan(l: Pari[]) {
  const r = l.filter((p) => p.gain != null).sort((a, b) => a.depart - b.depart);
  const mise = r.reduce((s, p) => s + p.mise, 0);
  let cumul = 0;
  const courbe = r.map((p) => (cumul += p.gain! - p.mise));
  const attendu = r.reduce((s, p) => s + p.mise * (p.proba * p.rapportAttendu - 1), 0);
  return { n: r.length, mise, net: cumul, rendement: mise ? cumul / mise : 0, attendu: mise ? attendu / mise : 0, courbe };
}

const estPari = (p: unknown): p is Pari => {
  const x = p as Partial<Pari>;
  return !!x && typeof x.id === "string" && typeof x.course === "string" && typeof x.pari === "string" && typeof x.lieu === "string" &&
    Array.isArray(x.chevaux) && x.chevaux.every(Number.isInteger) && typeof x.depart === "number" && typeof x.joueA === "number" &&
    typeof x.mise === "number" && x.mise > 0 && typeof x.fictif === "boolean" && typeof x.proba === "number" &&
    typeof x.rapportAttendu === "number" && (x.gain === null || typeof x.gain === "number");
};

export const exporter = () => JSON.stringify({ version: 1, reglages: reglages(), paris: paris() }, null, 1);

/** Fusionne un export : un pari déjà présent n'est pas ajouté deux fois. Renvoie le nombre de paris ajoutés. */
export function importer(texte: string): number {
  const d = JSON.parse(texte) as { version?: number; reglages?: Reglages | null; paris?: unknown[] };
  if (d.version !== 1 || !Array.isArray(d.paris) || !d.paris.every(estPari)) throw new Error("Ce fichier n'est pas un export de ce site.");
  const connus = new Set(paris().map((p) => p.id));
  const neufs = d.paris.filter((p) => !connus.has(p.id));
  garderParis([...paris(), ...neufs]);
  if (!reglages() && d.reglages && d.reglages.capital > 0) garderReglages(d.reglages);
  return neufs.length;
}

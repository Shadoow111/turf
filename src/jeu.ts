/** Conversion d'un conseil (part du capital) en euros. Tout reste dans le navigateur. */
import { e, euros, pct } from "./format";
import type { CourseResume, Jour, Ticket } from "./types";

export function miseAffichee(t: Ticket, _c: CourseResume, _jour: Jour): { texte: string; note: string } {
  return { texte: pct(t.fraction, 2), note: `du capital, minimum ${euros(t.mise_min)}` };
}

export const boutonJoue = (c: CourseResume, t: Ticket) =>
  `<div class="actions"><button type="button" class="bouton second" data-joue="${e(JSON.stringify([c.id, t.pari, t.chevaux.map((h) => h.num)]))}">Je l'ai joué</button></div>`;

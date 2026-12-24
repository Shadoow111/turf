/** Fenêtre « Je l'ai joué » : mise et rapport modifiables avant d'enregistrer. */
import { e, nomPari, nomPropre } from "../format";
import { cleTicket, garderParis, paris, reglages, repartir } from "../jeu";
import type { Jour } from "../types";
import { tapis } from "./aujourdhui";

export function ouvrirJoue(cle: string, jour: Jour, fini: () => void) {
  const c = jour.courses.find((x) => x.conseil.tickets.some((t) => cleTicket(x.id, t) === cle));
  const t = c?.conseil.tickets.find((x) => cleTicket(c.id, x) === cle);
  if (!c || !t) return;
  const mise = repartir(jour, reglages(), paris(), Date.now()).mises.get(cle) || t.mise_min;
  const d = document.createElement("dialog");
  const fictif = jour.etat !== "valide";
  d.innerHTML = `<form method="dialog"><h2 style="margin-top:0">${e(nomPari(t.pari))}</h2>
    <p>R${c.r} C${c.c} ${e(nomPropre(c.hippodrome))} ${t.chevaux.map((h) => tapis(h.num, true)).join(" ")}</p>
    ${fictif ? "<p class=\"alerte\">Conseil fictif : il sera compté à part, sans argent réel.</p>" : ""}
    <label>Mise en euros<input name="mise" type="number" inputmode="decimal" min="0.5" step="0.5" value="${mise}" required></label><br>
    <label>Rapport affiché<small>Celui que tu vois dans PMU+ au moment de jouer</small><input name="rapport" type="number" inputmode="decimal" min="1" step="0.1" value="${t.rapport.toFixed(1)}" required></label>
    ${fictif ? "<p><label style=\"font-weight:400\"><input type=\"checkbox\" name=\"reel\" style=\"width:auto;min-height:0;margin-right:.5rem\">J'ai quand même misé pour de vrai</label></p>" : ""}
    <div class="actions"><button class="bouton" value="ok">Enregistrer</button><button class="bouton second" value="non" formnovalidate>Annuler</button></div></form>`;
  document.body.append(d);
  d.addEventListener("close", () => {
    if (d.returnValue === "ok") {
      const f = new FormData(d.querySelector("form")!);
      garderParis([...paris(), {
        id: crypto.randomUUID(), course: c.id, lieu: `R${c.r} C${c.c} ${nomPropre(c.hippodrome)}`, depart: c.depart, pari: t.pari,
        chevaux: t.chevaux.map((h) => h.num), mise: Number(f.get("mise")), rapportAttendu: Number(f.get("rapport")), proba: t.proba,
        fictif: fictif && !f.get("reel"), joueA: Date.now(), gain: null,
      }]);
      fini();
    }
    d.remove();
  });
  d.showModal();
}

import { e, euros, heure, nomPari, nomPropre } from "../format";
import { cleTicket, garderReglages, paris, perteDuMois, reglages, repartir } from "../jeu";
import type { Jour } from "../types";
import { tapis } from "./aujourdhui";

export function budget(el: HTMLElement, jour: Jour | null) {
  const r = reglages(), t = Date.now();
  const rep = jour ? repartir(jour, r, paris(), t) : null;
  const lignes = jour && rep ? jour.courses.filter((c) => c.conseil.jouer && c.depart > t).sort((a, b) => a.depart - b.depart)
    .flatMap((c) => c.conseil.tickets.map((k) => ({ c, k, m: rep.mises.get(cleTicket(c.id, k)) }))).filter((x) => x.m !== undefined) : [];
  el.innerHTML = `<h1>${!r ? "Quel capital veux-tu jouer ?" : rep?.bloque ? "Rien à miser" : `Budget du jour : ${euros(rep?.budget ?? 0)}`}</h1>
    ${rep?.bloque && r ? `<p class="alerte">${e(rep.bloque)}</p>` : ""}
    ${r && rep && !rep.bloque ? `<p>${rep.budget > 0 ? "C'est la somme des mises conseillées, plafonds compris. Il peut bouger jusqu'aux derniers départs." : "Aucune opportunité pour l'instant, donc zéro. C'est le cas le plus fréquent."}${jour!.etat !== "valide" ? " Montant fictif : le modèle n'est pas validé, ne mise pas d'argent réel." : ""}</p>` : ""}
    ${r ? `<dl class="faits"><div><dt>Capital</dt><dd>${euros(r.capital)}</dd></div><div><dt>Déjà joué aujourd'hui</dt><dd>${euros(rep?.engage ?? 0)}</dd></div>
      <div><dt>Perte réelle ce mois</dt><dd>${euros(perteDuMois(paris(), t))}</dd></div><div><dt>Perte maximale par mois</dt><dd>${r.perteMax ? euros(r.perteMax) : "non fixée"}</dd></div></dl>` : ""}
    ${lignes.length ? `<h2>Répartition</h2><div class="table"><table><thead><tr><th>Départ</th><th>Course</th><th>Pari</th><th class="n">Mise</th></tr></thead><tbody>${lignes.map(({ c, k, m }) =>
      `<tr><td>${heure(c.depart)}</td><td>R${c.r} C${c.c} ${e(nomPropre(c.hippodrome))}</td><td>${e(nomPari(k.pari))} ${k.chevaux.map((h) => tapis(h.num)).join(" ")}</td><td class="n">${m ? euros(m) : "trop petite"}</td></tr>`).join("")}</tbody></table></div>` : ""}
    <h2>Mes limites</h2>
    <form class="champs"><label>Capital de jeu en euros<small>L'argent que tu peux perdre en entier sans conséquence</small><input name="capital" type="number" inputmode="decimal" min="1" step="1" required value="${r?.capital ?? ""}"></label>
      <label>Perte maximale par mois en euros<small>Une fois atteinte, plus aucun conseil avant le mois suivant</small><input name="perte" type="number" inputmode="decimal" min="1" step="1" required value="${r?.perteMax || ""}"></label>
      <label>Budget du jour en euros, facultatif<small>Il ne peut que réduire les mises, jamais les augmenter</small><input name="jour" type="number" inputmode="decimal" min="0" step="1" value="${r?.budgetJour ?? ""}"></label>
      <div><button class="bouton">Enregistrer</button></div></form>
    <h2>Comment les mises sont fixées</h2>
    <p>Chaque mise est une petite part du capital : 2 % au plus par ticket, 3 % par course, 6 % par jour. Elle dépend de l'avantage estimé dans l'hypothèse prudente, divisé par quatre. Elle n'augmente jamais après une perte. Si elle tombe sous le minimum du pari, on ne joue pas.</p>
    <p class="discret">Ces chiffres restent dans ce navigateur.</p>`;
  el.querySelector("form")!.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target as HTMLFormElement), j = String(f.get("jour") ?? "");
    garderReglages({ capital: Number(f.get("capital")), perteMax: Number(f.get("perte")), budgetJour: j === "" ? null : Number(j) });
    budget(el, jour);
    scrollTo(0, 0);
  });
}

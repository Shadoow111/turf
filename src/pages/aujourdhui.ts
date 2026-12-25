import { conseilPerime, JOUR_PERIME } from "../donnees";
import { date, delai, DISCIPLINES, e, euros, heure, nombre, nomPari, nomPropre, pct, signe } from "../format";
import { boutonJoue, miseAffichee, totalCourse } from "../jeu";
import type { CourseResume, Jour, Ticket } from "../types";

export const tapis = (n: number, fort = false) => `<span class="tapis${fort ? " fort" : ""}">${n}</span>`;
export const lienCourse = (c: CourseResume) => `#/course/${encodeURIComponent(c.id)}`;

export function ticketHtml(t: Ticket, c: CourseResume, jour: Jour): string {
  const m = miseAffichee(t, c, jour);
  return `<div class="ticket"><div class="pari">${e(nomPari(t.pari))}</div>
    <div class="mise">${m.texte}<small>${m.note}</small></div>
    <ul>${t.chevaux.map((h) => `<li>${tapis(h.num, true)} ${e(nomPropre(h.nom))}</li>`).join("")}</ul></div>
    <p class="discret">Chances estimées ${pct(t.proba)}, rapport attendu ${t.rapport.toFixed(1).replace(".", ",")}. Gain moyen ${signe(t.esperance)} par euro, ${signe(t.esperance_basse)} au plus prudent.</p>`;
}

/** Tous les tickets d'une course, avec le total et la chance qu'au moins un soit payé. */
export function carteConseil(c: CourseResume, jour: Jour, maintenant: number, seule = false): string {
  const vieux = conseilPerime(c.conseil.pris_a, c.depart, maintenant) || maintenant - jour.maj > JOUR_PERIME;
  const n = c.conseil.tickets.length, total = totalCourse(c, jour), un = c.conseil.tickets[0]?.au_moins_un;
  const bilan = n > 1 ? `<p class="bilan"><strong>${n} tickets à jouer ensemble${total ? `, ${euros(total)} en tout` : ""}.</strong>${un ? ` ${pct(un)} de chances qu'au moins un soit payé.` : ""}</p>` : "";
  return `<article class="conseil${vieux ? " perime" : ""}">
    ${seule ? "" : `<div class="ligne"><a class="lieu" href="${lienCourse(c)}">R${c.r} C${c.c} ${e(nomPropre(c.hippodrome))}</a>
      <span>${heure(c.depart)}</span><span class="quand" data-depart="${c.depart}">${delai(c.depart, maintenant)}</span></div>`}
    ${vieux ? `<p class="alerte">Conseil périmé : cotes trop anciennes. Ne le suis pas.</p>` : ""}${bilan}
    ${c.conseil.tickets.map((t) => ticketHtml(t, c, jour) + (vieux ? "" : boutonJoue(c, t))).join("")}
    <p class="discret">${jour.etat === "valide" ? "" : "Conseil fictif, à ne pas miser. "}Cotes de ${c.conseil.pris_a ? heure(c.conseil.pris_a) : "?"}.</p></article>`;
}

/** La décision tombe dans l'heure avant le départ. */
const DECISION = 60 * 60_000;

function verdict(c: CourseResume): string {
  if (c.conseil.jouer) return `<span class="verdict oui">à jouer</span>`;
  if (!c.conseil.pris_a) return `<span class="verdict">décision vers ${heure(c.depart - DECISION)}</span>`;
  return `<span class="verdict non">ne pas jouer</span>`;
}

function ligne(c: CourseResume, maintenant: number): string {
  const passee = c.depart < maintenant, annulee = c.statut === "COURSE_ANNULEE";
  const podium = c.arrivee?.slice(0, 3).flat().slice(0, 4) ?? [];
  const chevaux = podium.length ? `<span class="chevaux" aria-label="Arrivée">${podium.map((n) => tapis(n)).join("")}</span>`
    : (c.tete ?? []).length ? `<span class="chevaux" aria-label="Meilleures chances">${c.tete!.map((h) => `<span>${tapis(h.num)} ${pct(h.p, 0)}</span>`).join("")}</span>` : "";
  const perte = !passee && !c.conseil.jouer && c.meilleur && c.meilleur.esperance <= 0
    ? `Meilleur ticket : ${nomPari(c.meilleur.pari)}, ${signe(c.meilleur.esperance)} en moyenne` : "";
  const detail = !passee && c.conseil.pris_a ? perte || c.conseil.raison : "";
  return `<li class="${passee ? "passee" : ""}"><a href="${lienCourse(c)}"><span class="h">${heure(c.depart)}</span>
    <span class="nom"><strong>R${c.r} C${c.c}</strong> ${e(nomPropre(c.hippodrome))}<span class="discret sous">${e(DISCIPLINES[c.discipline] ?? c.discipline)}${c.distance ? ` ${nombre(c.distance)} m` : ""}, ${c.partants} partants</span></span>
    <span class="fin">${annulee ? `<span class="erreur">annulée</span>` : passee ? (podium.length ? "" : `<span class="discret">arrivée attendue</span>`) : verdict(c)}</span>
    ${chevaux}${detail ? `<span class="raison">${e(detail)}</span>` : ""}</a></li>`;
}

let filtre = "";

export function aujourdhui(el: HTMLElement, jour: Jour | null) {
  if (!jour) {
    el.innerHTML = `<h1>Programme indisponible</h1><p>Les courses du jour n'ont pas pu être chargées. Aucun conseil tant que la source ne répond pas.</p>`;
    return;
  }
  const t = Date.now();
  const toutes = [...jour.courses].sort((a, b) => a.depart - b.depart);
  const lieux = [...new Map(toutes.map((c) => [`R${c.r}`, nomPropre(c.hippodrome)])).entries()].sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)));
  if (!lieux.some(([r]) => r === filtre)) filtre = "";
  const ouverte = (c: CourseResume) => c.depart > t && c.statut !== "COURSE_ANNULEE";
  const jouer = toutes.filter((c) => ouverte(c) && c.conseil.jouer), restantes = toutes.filter(ouverte);
  const courses = toutes.filter((c) => !filtre || `R${c.r}` === filtre);
  const eviter = courses.filter((c) => ouverte(c) && !c.conseil.jouer), passees = courses.filter((c) => !ouverte(c)).reverse();
  const reel = jour.etat === "valide", suivante = restantes[0];
  const titre = !toutes.length ? "Aucune course au programme" : jouer.length === 1 ? (reel ? "Une course à jouer" : "Un conseil fictif")
    : jouer.length ? `${jouer.length} ${reel ? "courses à jouer" : "conseils fictifs"}` : restantes.length ? "Rien à jouer pour l'instant" : "La journée est finie";
  const prochain = suivante ? `<a class="prochain" href="${lienCourse(suivante)}"><span>Prochain départ</span>
    <strong data-depart="${suivante.depart}">${delai(suivante.depart, t)}</strong>
    <span>${heure(suivante.depart)}, R${suivante.r} C${suivante.c} ${e(nomPropre(suivante.hippodrome))}</span></a>` : "";
  const suite = jouer.length || !restantes.length ? "" : restantes.some((c) => c.conseil.pris_a)
    ? `<p>Aucun pari ne vaut son prix pour le moment. ${restantes.length > 1 ? `Il reste ${restantes.length} courses.` : "Il reste une course."}</p>`
    : `<p>Chaque course est étudiée dans l'heure avant son départ, quand les cotes deviennent fiables.</p>`;
  const plie = el.querySelector<HTMLDetailsElement>("#passees")?.open ?? !restantes.length;
  el.innerHTML = `<div class="ouverture"><div><p class="discret">${e(date(jour.jour))}</p><h1>${titre}</h1>${suite}</div>${prochain}</div>
    ${jouer.map((c) => carteConseil(c, jour, t)).join("")}
    ${lieux.length > 1 ? `<div class="filtres" role="group" aria-label="Hippodrome">${[["", "Toutes"], ...lieux].map(([r, nom]) =>
      `<button type="button" data-filtre="${r}" aria-pressed="${r === filtre}">${r ? `${r} ` : ""}${e(nom!)}</button>`).join("")}</div>` : ""}
    ${eviter.length ? `<h2>À venir</h2><ul class="journee">${eviter.map((c) => ligne(c, t)).join("")}</ul>` : ""}
    ${passees.length ? `<details id="passees"${plie ? " open" : ""}><summary>Courses passées : ${passees.length}</summary><ul class="journee">${passees.map((c) => ligne(c, t)).join("")}</ul></details>` : ""}`;
  el.querySelectorAll<HTMLButtonElement>("[data-filtre]").forEach((b) => b.addEventListener("click", () => {
    filtre = b.dataset.filtre!;
    aujourdhui(el, jour);
    el.querySelector<HTMLElement>(`[data-filtre="${filtre}"]`)?.focus();
  }));
}

setInterval(() => document.querySelectorAll<HTMLElement>("[data-depart]").forEach((x) => {
  x.textContent = delai(Number(x.dataset.depart), Date.now());
}), 10_000);

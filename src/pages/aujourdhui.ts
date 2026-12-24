import { conseilPerime, JOUR_PERIME } from "../donnees";
import { date, delai, DISCIPLINES, e, heure, nomPari, nomPropre, pct, signe } from "../format";
import { boutonJoue, miseAffichee } from "../jeu";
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

function conseil(c: CourseResume, jour: Jour, maintenant: number): string {
  const vieux = conseilPerime(c.conseil.pris_a, c.depart, maintenant) || maintenant - jour.maj > JOUR_PERIME;
  return `<article class="conseil${vieux ? " perime" : ""}">
    <div class="ligne"><a class="lieu" href="${lienCourse(c)}">R${c.r} C${c.c} ${e(nomPropre(c.hippodrome))}</a>
      <span>${heure(c.depart)}</span><span class="quand" data-depart="${c.depart}">${delai(c.depart, maintenant)}</span></div>
    ${vieux ? `<p class="alerte">Conseil périmé : cotes trop anciennes. Ne le suivez pas.</p>` : ""}
    ${c.conseil.tickets.map((t) => ticketHtml(t, c, jour) + (vieux ? "" : boutonJoue(c, t))).join("")}
    <p class="discret">${jour.etat === "valide" ? "" : "Conseil fictif, à ne pas miser. "}Cotes de ${c.conseil.pris_a ? heure(c.conseil.pris_a) : "?"}.</p></article>`;
}

function ligne(c: CourseResume, maintenant: number, avecRaison: boolean): string {
  const passee = c.depart < maintenant;
  const podium = c.arrivee?.length ? c.arrivee.slice(0, 3).flat().slice(0, 4).map((n) => tapis(n)).join("") : "";
  const annulee = c.statut === "COURSE_ANNULEE" ? `<span class="erreur">annulée</span>` : "";
  return `<li class="${passee ? "passee" : ""}"><a href="${lienCourse(c)}"><span class="h">${heure(c.depart)}</span>
    <span class="rc">R${c.r} C${c.c}</span><span class="nom">${e(nomPropre(c.hippodrome))} <span class="discret cache-petit">${e(DISCIPLINES[c.discipline] ?? c.discipline)}${c.distance ? ` ${c.distance} m` : ""}, ${c.partants} partants</span></span>
    <span class="fin">${annulee || podium}</span>${avecRaison ? `<span class="raison">${e(c.conseil.raison)}</span>` : ""}</a></li>`;
}

export function aujourdhui(el: HTMLElement, jour: Jour | null) {
  if (!jour) {
    el.innerHTML = `<h1>Programme indisponible</h1><p>Les courses du jour n'ont pas pu être chargées. Aucun conseil tant que la source ne répond pas.</p>`;
    return;
  }
  const t = Date.now();
  const courses = [...jour.courses].sort((a, b) => a.depart - b.depart);
  const aVenir = courses.filter((c) => c.depart > t && c.statut !== "COURSE_ANNULEE");
  const jouer = aVenir.filter((c) => c.conseil.jouer);
  const eviter = aVenir.filter((c) => !c.conseil.jouer);
  const passees = courses.filter((c) => c.depart <= t || c.statut === "COURSE_ANNULEE").reverse();
  const reel = jour.etat === "valide";
  const titre = !courses.length ? "Aucune course au programme" : jouer.length === 1 ? (reel ? "Une course à jouer" : "Un conseil fictif")
    : jouer.length ? `${jouer.length} ${reel ? "courses à jouer" : "conseils fictifs"}` : aVenir.length ? "Rien à jouer pour l'instant" : "La journée est finie";
  const suite = jouer.length || !aVenir.length ? "" :
    `<p>Aucun pari ne vaut son prix sur les ${aVenir.length} courses restantes. La prochaine part à ${heure(aVenir[0]!.depart)}, à ${e(nomPropre(aVenir[0]!.hippodrome))}.</p>`;
  const ouvertes = el.querySelector<HTMLDetailsElement>("#eviter")?.open ?? !jouer.length;
  el.innerHTML = `<p class="discret">${e(date(jour.jour))}</p><h1>${titre}</h1>${suite}
    ${jouer.map((c) => conseil(c, jour, t)).join("")}
    ${eviter.length ? `<details id="eviter"${ouvertes ? " open" : ""}><summary>Ne pas jouer : ${eviter.length} course${eviter.length > 1 ? "s" : ""}</summary>
      <div class="maintenant">${heure(t)}</div><ul class="journee">${eviter.map((c) => ligne(c, t, true)).join("")}</ul></details>` : ""}
    ${passees.length ? `<h2>Courses passées</h2><ul class="journee">${passees.map((c) => ligne(c, t, false)).join("")}</ul>` : ""}`;
}

setInterval(() => document.querySelectorAll<HTMLElement>("[data-depart]").forEach((x) => {
  x.textContent = delai(Number(x.dataset.depart), Date.now());
}), 10_000);

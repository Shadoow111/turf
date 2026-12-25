import "./style.css";
import { chargerJour, JOUR_PERIME } from "./donnees";
import { e, heure } from "./format";
import { aujourdhui } from "./pages/aujourdhui";
import { course } from "./pages/course";
import { ouvrirJoue } from "./pages/joue";
import type { Jour } from "./types";
import { autresPages } from "./pages/autres";

const contenu = document.querySelector<HTMLElement>("#contenu")!;
const etat = document.querySelector<HTMLElement>("#etat")!;
let jour: Jour | null = null;
let panne = false;

function bandeau() {
  if (!jour) { etat.innerHTML = ""; return; }
  const age = Date.now() - jour.maj;
  const retard = panne || age > JOUR_PERIME ? ` <span class="alerte">Données anciennes, conseils suspendus.</span>` : "";
  const mode = { test: "Test : paris fictifs, rien ne prouve encore que les conseils gagnent.",
    prometteur: "Prometteur : résultats positifs mais pas encore prouvés. Paris toujours fictifs.",
    valide: "Validé sur les paris suivis en direct. Les résultats passés ne garantissent rien." }[jour.etat];
  etat.innerHTML = `<p><a href="#/modele">${e(mode)}</a> <span class="discret">Mis à jour à ${heure(jour.maj)}.</span>${retard}</p>`;
}

async function afficher(deplacer: boolean) {
  const [, page = "", id = ""] = location.hash.split("/");
  document.querySelectorAll<HTMLAnchorElement>("nav a").forEach((a) => {
    const cible = a.hash.slice(2);
    a.toggleAttribute("aria-current", cible === page || (cible === "" && page === "course"));
  });
  try {
    jour = await chargerJour();
    panne = false;
  } catch {
    panne = true;
  }
  bandeau();
  try {
    if (page === "course") await course(contenu, decodeURIComponent(id), jour);
    else if (page in autresPages) await autresPages[page]!(contenu, jour);
    else aujourdhui(contenu, jour);
  } catch (err) {
    contenu.innerHTML = `<h1>Page indisponible</h1><p class="erreur">Les données n'ont pas pu être lues. Vérifiez la connexion, puis rechargez.</p><p class="discret">${e(err)}</p>`;
  }
  if (deplacer) { contenu.focus({ preventScroll: true }); scrollTo(0, 0); }
}

contenu.addEventListener("click", (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>("[data-joue]");
  if (b && jour) ouvrirJoue(b.dataset.joue!, jour, () => void afficher(false));
});

const sombre = () => document.documentElement.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
document.querySelector("#theme")!.addEventListener("click", () => {
  const t = sombre() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = t;
  localStorage.setItem("turf.theme", t);
});
addEventListener("hashchange", () => void afficher(true));
document.addEventListener("visibilitychange", () => { if (!document.hidden && libre()) void afficher(false); });
/** On ne redessine pas sous les doigts de quelqu'un qui remplit un formulaire. */
const libre = () => !document.querySelector("dialog[open]") && !["INPUT", "SELECT"].includes(document.activeElement?.tagName ?? "");
setInterval(() => { if (!document.hidden && libre()) void afficher(false); }, 60_000);
void afficher(false);

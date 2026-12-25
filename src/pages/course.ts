import { chargerCourse } from "../donnees";
import { cote, delai, DISCIPLINES, e, euros, heure, nomPari, nomPropre, nombre, pct, signe } from "../format";
import type { Comparaison, Detail, Jour, Partant } from "../types";
import { carteConseil, tapis } from "./aujourdhui";

const FERRURE: Record<string, string> = {
  DEFERRE_ANTERIEURS_POSTERIEURS: "déferré des 4", DEFERRE_ANTERIEURS: "déferré devant", DEFERRE_POSTERIEURS: "déferré derrière",
};

/** Un cheval : numéro, nom, cote, puis une barre pour le modèle avec un repère là où le marché le place. */
function lignePartant(p: Partant, max: number): string {
  const infos = [p.driver ? nomPropre(p.driver) : "", p.recul ? `${p.recul} m` : "", p.poids ? `${nombre(p.poids / 10, 1)} kg` : "", p.corde ? `corde ${p.corde}` : "",
    FERRURE[p.deferre ?? ""] ?? ""].filter(Boolean).join(", ");
  const l = (v: number) => `${Math.min(100, (v / max) * 100).toFixed(1)}%`;
  const v = p.p_modele ?? p.p_marche;
  return `<li class="${p.non_partant ? "np" : ""}">${tapis(p.num)}
    <span class="qui"><strong>${e(nomPropre(p.nom))}</strong>${p.place ? ` <span class="place">${p.place === 1 ? "1er" : `${p.place}e`}</span>` : ""}
      <span class="discret sous">${e(infos)}</span><span class="discret sous">${e((p.musique ?? "").slice(0, 18))}</span></span>
    <span class="cote">${p.non_partant ? "non partant" : p.cote == null ? "" : `<small>cote</small> ${cote(p.cote)}`}</span>
    ${v == null || p.non_partant ? "" : `<span class="chance"><span class="piste"><i style="width:${l(v)}"${p.p_modele == null ? ` class="m"` : ""}></i>${p.p_modele != null && p.p_marche != null ? `<b style="left:${l(p.p_marche)}"></b>` : ""}</span>
      <span class="val"><strong>${pct(v)}</strong>${p.p_modele != null && p.p_marche != null ? ` <span class="discret">marché ${pct(p.p_marche)}</span>` : ""}</span></span>`}</li>`;
}

function comparaison(l: Comparaison[]): string {
  if (!l.length) return "";
  const tri = [...l].sort((a, b) => b.esperance - a.esperance), vus = new Set<string>();
  const premiers = tri.filter((x) => !vus.has(x.pari) && vus.add(x.pari)), autres = tri.filter((x) => !premiers.includes(x));
  const table = (z: Comparaison[]) => `<div class="table"><table><thead><tr><th>Pari</th><th class="n">Gain moyen</th><th class="n">Au plus prudent</th><th class="n">Chances</th><th class="n">Rapport attendu</th></tr></thead>
    <tbody>${z.map((x) => `<tr><td>${e(nomPari(x.pari))}<br>${x.chevaux.map((n) => tapis(n)).join(" ")}</td><td class="n ${x.esperance > 0 ? "plus" : "moins"}">${signe(x.esperance)}</td><td class="n">${signe(x.esperance_basse)}</td><td class="n">${pct(x.proba)}</td><td class="n">${cote(x.rapport)}</td></tr>`).join("")}</tbody></table></div>`;
  return `<h2>Meilleur ticket de chaque pari</h2><p class="discret">Gain moyen par euro misé. En dessous de zéro, on perd à la longue.</p>${table(premiers)}
    ${autres.length ? `<details><summary>Autres tickets étudiés : ${autres.length}</summary>${table(autres)}</details>` : ""}`;
}

function graphe(d: Detail): string {
  const ev = d.evolution.filter((x) => Object.keys(x.cotes).length);
  if (ev.length < 2) return `<p class="discret">Pas encore assez de relevés pour tracer une évolution.</p>`;
  const L = 640, H = 240, g = 4, dr = 150;
  const dernier = ev.at(-1)!.cotes;
  const nums = Object.entries(dernier).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([n]) => n);
  const vals = ev.flatMap((x) => nums.map((n) => x.cotes[n]).filter((v): v is number => v != null)).map(Math.log);
  const [bas, haut] = [Math.min(...vals), Math.max(...vals) + 0.01];
  const [t0, t1] = [ev[0]!.t, ev.at(-1)!.t];
  const X = (t: number) => g + ((t - t0) / Math.max(1, t1 - t0)) * (L - g - dr);
  const Y = (v: number) => 12 + ((haut - Math.log(v)) / (haut - bas)) * (H - 40);
  let occupe = -99;
  const noms = nums.map((n) => ({ n, y: Y(dernier[n]!) })).sort((a, b) => a.y - b.y).map((o) => ({ ...o, y: (occupe = Math.max(o.y, occupe + 24)) }));
  const lignes = nums.map((n, i) => {
    const pts = ev.filter((x) => x.cotes[n] != null).map((x) => `${X(x.t).toFixed(1)},${Y(x.cotes[n]!).toFixed(1)}`).join(" ");
    return `<polyline points="${pts}" fill="none" stroke="var(--${i === 0 ? "pelouse" : "marche"})" stroke-opacity="${1 - i * 0.15}" stroke-width="${i === 0 ? 3 : 1.8}"/>`;
  }).join("");
  return `<svg class="graphe courbe" viewBox="0 0 ${L} ${H}" role="img" aria-label="Évolution des cotes des cinq favoris">
    ${lignes}${noms.map((o) => `<text x="${L - dr + 6}" y="${o.y + 4}">n° ${o.n} à ${cote(dernier[o.n]!)}</text>`).join("")}
    <text x="${g}" y="${H - 6}">${heure(t0)}</text><text x="${L - dr}" y="${H - 6}" text-anchor="end">${heure(t1)}</text></svg>
    <p class="discret">Plus la ligne descend, plus le cheval est joué. Cinq favoris du dernier relevé.</p>`;
}

function explications(d: Detail): string {
  const interessants = d.liste.filter((p) => !p.non_partant && p.p_modele != null && p.p_marche != null)
    .sort((a, b) => Math.abs(b.p_modele! - b.p_marche!) - Math.abs(a.p_modele! - a.p_marche!)).slice(0, 4);
  if (!interessants.length) return "";
  return `<h2>Là où le modèle et le marché ne sont pas d'accord</h2>${interessants.map((p) => `<p>${tapis(p.num)}
    <strong>${e(nomPropre(p.nom))}</strong> est estimé à ${pct(p.p_modele!)}, le marché dit ${pct(p.p_marche!)}.
    ${p.raisons.map((r) => `${e(r.texte)} (${r.effet > 0 ? "pour" : "contre"})`).join(", ")}${p.raisons.length ? "." : ""}</p>`).join("")}`;
}

export async function course(el: HTMLElement, id: string, jour: Jour | null) {
  const d = await chargerCourse(id);
  const t = Date.now();
  const actifs = d.liste.filter((p) => !p.non_partant);
  const max = Math.max(0.01, ...actifs.map((p) => Math.max(p.p_modele ?? 0, p.p_marche ?? 0)));
  const avecModele = actifs.some((p) => p.p_modele != null), finie = d.liste.some((p) => p.place);
  const liste = [...d.liste].sort((a, b) => Number(a.non_partant) - Number(b.non_partant) || (a.place ?? 99) - (b.place ?? 99) || (b.p_modele ?? b.p_marche ?? 0) - (a.p_modele ?? a.p_marche ?? 0));
  const meme = [...(jour?.courses ?? [])].filter((c) => c.r === d.r).sort((a, b) => a.c - b.c);
  const faits = [DISCIPLINES[d.discipline] ?? d.discipline, d.distance ? `${nombre(d.distance)} m` : "", `${actifs.length} partants`,
    d.terrain ? `terrain ${d.terrain.toLowerCase()}` : "", d.allocation ? `${euros(d.allocation)} d'allocation` : ""].filter(Boolean).join(", ");
  const avenir = d.depart > t;
  el.innerHTML = `<nav class="reunion" aria-label="Courses de la réunion"><a href="#/">Toutes les courses</a>${meme.map((c) => `<a href="#/course/${encodeURIComponent(c.id)}"${c.id === d.id ? ` aria-current="page"` : ""}>C${c.c}</a>`).join("")}</nav>
    <h1>R${d.r} C${d.c} ${e(nomPropre(d.hippodrome))}</h1>
    <p>${heure(d.depart)}, <strong data-depart="${d.depart}">${delai(d.depart, t)}</strong>. ${e(nomPropre(d.nom))}.<br><span class="discret">${e(faits)}</span></p>
    ${d.conseil.jouer && jour ? `<h2>${avenir ? "Tickets conseillés" : "Ce qui était conseillé"}</h2>${carteConseil(d, jour, t, true)}`
      : `<p class="decision"><strong>${!avenir ? "Aucun conseil n'a été donné." : d.conseil.pris_a ? "Ne joue pas cette course." : "Pas encore de décision."}</strong> ${avenir || d.conseil.pris_a ? e(d.conseil.raison) : ""}</p>`}
    <h2>${finie ? "Arrivée" : "Chances de gagner"}</h2>
    <div class="legende">${avecModele ? `<span>Notre estimation</span><span class="repere">Marché, d'après les cotes</span>` : `<span style="--c:var(--marche)">Marché, d'après les cotes</span>`}</div>
    <ul class="partants">${liste.map((p) => lignePartant(p, max)).join("")}</ul>
    <p class="discret">${d.cotes_a ? `Cotes de ${heure(d.cotes_a)}, ${jour?.masse === "internet" ? "en ligne" : "point de vente"}.` : "Pas encore de cotes."}</p>
    ${explications(d)}${comparaison(d.comparaison)}
    <h2>Évolution des cotes</h2>${graphe(d)}
    ${d.rapports.length ? `<h2>Rapports officiels</h2><div class="table"><table><thead><tr><th>Pari</th><th>Combinaison</th><th class="n">Pour 1 €</th></tr></thead>
      <tbody>${d.rapports.map((x) => `<tr><td>${e(x.libelle)}</td><td>${e(x.combinaison)}</td><td class="n">${nombre(x.rapport, 2)}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
}

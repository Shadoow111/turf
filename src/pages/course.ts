import { chargerCourse } from "../donnees";
import { cote, delai, DISCIPLINES, e, euros, heure, nomPari, nomPropre, nombre, pct, signe } from "../format";
import type { Detail, Partant } from "../types";
import { tapis } from "./aujourdhui";

const FERRURE: Record<string, string> = {
  DEFERRE_ANTERIEURS_POSTERIEURS: "déferré des 4", DEFERRE_ANTERIEURS: "déferré devant", DEFERRE_POSTERIEURS: "déferré derrière",
};

function lignePartant(p: Partant, max: number): string {
  const infos = [p.recul ? `${p.recul} m` : "", p.poids ? `${nombre(p.poids / 10, 1)} kg` : "", p.corde ? `corde ${p.corde}` : "",
    FERRURE[p.deferre ?? ""] ?? ""].filter(Boolean).join(", ");
  const barre = (v: number | null, c = "") => (v == null ? "" : `<i class="${c}" style="width:${Math.max(1, (v / max) * 100)}%"></i>`);
  return `<tr class="${p.non_partant ? "np" : ""}"><td>${tapis(p.num)}</td>
    <td><strong>${e(nomPropre(p.nom))}</strong><br><span class="discret">${e(nomPropre(p.driver ?? ""))}${infos ? `, ${e(infos)}` : ""}</span></td>
    <td class="cache-petit discret">${e((p.musique ?? "").slice(0, 14))}</td>
    <td class="n">${p.non_partant ? "non partant" : cote(p.cote)}</td>
    <td class="n">${p.p_marche == null ? "" : pct(p.p_marche)}</td>
    <td class="n mod">${p.p_modele == null ? "" : `<strong>${pct(p.p_modele)}</strong>`}</td>
    <td class="cache-petit"><div class="barres">${barre(p.p_modele)}${barre(p.p_marche, "m")}</div></td>
    <td class="n">${p.place ?? ""}</td></tr>`;
}

function graphe(d: Detail): string {
  const ev = d.evolution.filter((x) => Object.keys(x.cotes).length);
  if (ev.length < 2) return `<p class="discret">Pas encore assez de relevés pour tracer une évolution.</p>`;
  const L = 640, H = 240, g = 34, dr = 92;
  const dernier = ev.at(-1)!.cotes;
  const nums = Object.entries(dernier).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([n]) => n);
  const vals = ev.flatMap((x) => nums.map((n) => x.cotes[n]).filter((v): v is number => v != null)).map(Math.log);
  const [bas, haut] = [Math.min(...vals), Math.max(...vals) + 0.01];
  const [t0, t1] = [ev[0]!.t, ev.at(-1)!.t];
  const X = (t: number) => g + ((t - t0) / Math.max(1, t1 - t0)) * (L - g - dr);
  const Y = (v: number) => 12 + ((haut - Math.log(v)) / (haut - bas)) * (H - 40);
  let occupe = -99;
  const noms = nums.map((n) => ({ n, y: Y(dernier[n]!) })).sort((a, b) => a.y - b.y).map((o) => ({ ...o, y: (occupe = Math.max(o.y, occupe + 15)) }));
  const lignes = nums.map((n, i) => {
    const pts = ev.filter((x) => x.cotes[n] != null).map((x) => `${X(x.t).toFixed(1)},${Y(x.cotes[n]!).toFixed(1)}`).join(" ");
    return `<polyline points="${pts}" fill="none" stroke="var(--${i === 0 ? "pelouse" : "marche"})" stroke-opacity="${1 - i * 0.15}" stroke-width="${i === 0 ? 3 : 1.8}"/>`;
  }).join("");
  return `<svg class="graphe" viewBox="0 0 ${L} ${H}" role="img" aria-label="Évolution des cotes des cinq favoris">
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

export async function course(el: HTMLElement, id: string) {
  const d = await chargerCourse(id);
  const t = Date.now();
  const actifs = d.liste.filter((p) => !p.non_partant);
  const max = Math.max(0.01, ...actifs.map((p) => Math.max(p.p_modele ?? 0, p.p_marche ?? 0)));
  const sans = actifs.some((p) => p.p_modele != null) ? "" : " sans-modele";
  const liste = [...d.liste].sort((a, b) => Number(a.non_partant) - Number(b.non_partant) || (a.place ?? 99) - (b.place ?? 99) || (b.p_modele ?? b.p_marche ?? 0) - (a.p_modele ?? a.p_marche ?? 0));
  el.innerHTML = `<p class="discret"><a href="#/">Retour aux courses</a></p>
    <h1>R${d.r} C${d.c} ${e(nomPropre(d.hippodrome))}</h1>
    <p>${e(nomPropre(d.nom))}. Départ à ${heure(d.depart)}, <span data-depart="${d.depart}">${delai(d.depart, t)}</span>.</p>
    <dl class="faits"><div><dt>Discipline</dt><dd>${e(DISCIPLINES[d.discipline] ?? d.discipline)}</dd></div>
      ${d.distance ? `<div><dt>Distance</dt><dd>${nombre(d.distance)} m</dd></div>` : ""}
      <div><dt>Partants</dt><dd>${actifs.length}</dd></div>
      ${d.allocation ? `<div><dt>Allocation</dt><dd>${euros(d.allocation)}</dd></div>` : ""}
      ${d.terrain ? `<div><dt>Terrain</dt><dd>${e(nomPropre(d.terrain))}</dd></div>` : ""}</dl>
    <p><strong>${d.conseil.jouer ? "À jouer." : "Ne joue pas cette course."}</strong> ${e(d.conseil.raison)}</p>
    <h2>Partants</h2>
    <div class="legende${sans}"><span class="mod">Modèle</span><span style="--c:var(--marche)">Marché</span></div>
    <div class="table${sans}"><table><thead><tr><th>N°</th><th>Cheval</th><th class="cache-petit">Musique</th><th class="n">Cote</th><th class="n">Marché</th><th class="n mod">Modèle</th><th class="cache-petit">Chances</th><th class="n">Arrivée</th></tr></thead>
      <tbody>${liste.map((p) => lignePartant(p, max)).join("")}</tbody></table></div>
    <p class="discret">${d.cotes_a ? `Cotes de ${heure(d.cotes_a)}, masse ${"point de vente"}.` : "Pas encore de cotes."}</p>
    ${explications(d)}
    <h2>Évolution des cotes</h2>${graphe(d)}
    ${d.comparaison.length ? `<h2>Meilleur ticket par type de pari</h2><div class="table"><table><thead><tr><th>Pari</th><th>Chevaux</th><th class="n">Chances</th><th class="n">Rapport attendu</th><th class="n">Gain moyen par euro</th><th class="n">Au plus prudent</th></tr></thead>
      <tbody>${d.comparaison.map((x) => `<tr><td>${e(nomPari(x.pari))}</td><td>${x.chevaux.map((n) => tapis(n)).join(" ")}</td><td class="n">${pct(x.proba)}</td><td class="n">${cote(x.rapport)}</td><td class="n">${signe(x.esperance)}</td><td class="n">${signe(x.esperance_basse)}</td></tr>`).join("")}</tbody></table></div>` : ""}
    ${d.rapports.length ? `<h2>Rapports officiels</h2><div class="table"><table><thead><tr><th>Pari</th><th>Combinaison</th><th class="n">Pour 1 €</th></tr></thead>
      <tbody>${d.rapports.map((x) => `<tr><td>${e(x.libelle)}</td><td>${e(x.combinaison)}</td><td class="n">${nombre(x.rapport, 2)}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
}

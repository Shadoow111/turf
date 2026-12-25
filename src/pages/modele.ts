import { chargerModele } from "../donnees";
import { e, heure, nomPari, nombre, pct, signe } from "../format";
import type { Jour } from "../types";
import { tapis } from "./aujourdhui";
import { courbe } from "./courbe";

type Trio = [number, number, number];
interface Resume { n: number; rendement?: number; bas?: number; haut?: number; sans_top3?: number | null; perte_max?: number; serie_perdante?: number; annonce?: number }
interface Backtest {
  periode: [string, string]; courses: number;
  logloss: Record<string, { valeur: number; brier: number; ecart_au_marche: Trio }>;
  disciplines: Record<string, { courses: number; ecart_au_marche: Trio; paris: Resume }>;
  benter: Record<string, { alpha: Trio; beta: Trio }>;
  calibration: Record<"modele" | "marche", { annonce: number; observe: number; n: number }[]>;
  meilleurs_tickets: Record<string, Resume>; paris: Resume; paris_par_type: Record<string, Resume>; reperes: Record<string, Resume>;
}
interface DocModele {
  direct: { etat: Jour["etat"]; courses: number; paris: number; paris_requis: number; logloss_modele: number | null; logloss_marche: number | null; ecart: Trio | null; rendement: Trio | null; courbe: number[] };
  fictifs: { course: string; fait_a: number; pari: string; chevaux: number[]; proba: number; rapport: number; gain: number | null }[];
  backtest: Backtest | null;
}

const entre = (r: Resume | Trio) => { const [b, h] = Array.isArray(r) ? [r[1], r[2]] : [r.bas!, r.haut!]; return `${signe(b)} à ${signe(h)}`; };
const NOMS: Record<string, string> = { marche: "Marché corrigé", marche_brut: "Marché brut, 30 min avant", final: "Modèle et marché combinés", logit: "Modèle seul, linéaire", arbres: "Modèle seul, arbres", marche_a_la_fin: "Marché au départ (inconnu au moment de jouer)" };

function ligneResume(nom: string, r: Resume): string {
  return r.n ? `<tr><td>${e(nom)}</td><td class="n">${nombre(r.n)}</td><td class="n">${signe(r.rendement!)}</td><td class="n">${entre(r)}</td><td class="n">${r.sans_top3 == null ? "" : signe(r.sans_top3)}</td><td class="n">${r.serie_perdante ?? ""}</td></tr>`
    : `<tr><td>${e(nom)}</td><td class="n">0</td><td colspan="4" class="discret">aucun pari retenu</td></tr>`;
}
const enteteResume = `<thead><tr><th></th><th class="n">Paris</th><th class="n">Rendement</th><th class="n">Entre</th><th class="n">Sans les 3 plus gros gains</th><th class="n">Pires pertes de suite</th></tr></thead>`;

function calibration(c: Backtest["calibration"]): string {
  const S = 300, m = Math.max(...c.modele.flatMap((x) => [x.annonce, x.observe]), 0.1) * 1.05;
  const X = (v: number) => 34 + (v / m) * (S - 44), Y = (v: number) => S - 30 - (v / m) * (S - 40);
  const pts = (l: typeof c.modele, col: string) => l.map((x) => `<circle cx="${X(x.annonce)}" cy="${Y(x.observe)}" r="4.5" fill="none" stroke="var(--${col})" stroke-width="2.2"/>`).join("");
  return `<svg class="graphe" style="max-width:26rem" viewBox="0 0 ${S} ${S}" role="img" aria-label="Fréquence observée selon la probabilité annoncée">
    <line x1="${X(0)}" y1="${Y(0)}" x2="${X(m)}" y2="${Y(m)}" stroke="var(--trait)" stroke-width="1.5"/>${pts(c.marche, "marche")}${pts(c.modele, "pelouse")}
    <text x="${X(0)}" y="${S - 8}">0</text><text x="${S - 8}" y="${S - 8}" text-anchor="end">annoncé ${pct(m, 0)}</text><text x="${X(0)}" y="12">observé</text></svg>
    <div class="legende"><span>Modèle</span><span style="--c:var(--marche)">Marché</span></div>
    <p class="discret">Sur la ligne, une chance annoncée de 20 % se réalise 20 fois sur 100.</p>`;
}

function verdict(b: Backtest): string {
  const [m, bas, haut] = b.logloss.final!.ecart_au_marche;
  if (haut < 0 && b.logloss.marche_a_la_fin!.valeur < b.logloss.final!.valeur) return "Sur le passé, le modèle prévoit un peu mieux que les cotes de 30 minutes avant, mais moins bien que les cotes au départ. Or on est payé à la cote de départ : ce n'est pas un avantage qui rapporte.";
  if (haut < 0) return "Sur le passé, le modèle prévoit mieux que le marché. Cela ne suffit pas forcément à couvrir le prélèvement du PMU.";
  if (bas > 0) return "Sur le passé, le modèle prévoit moins bien que le marché.";
  return `Sur le passé, on ne peut pas dire si le modèle prévoit mieux que le marché : l'écart (${m < 0 ? "légèrement favorable" : "légèrement défavorable"}) est trop petit pour ce nombre de courses.`;
}

export async function modele(el: HTMLElement) {
  const d = await chargerModele<DocModele>(), v = d.direct, b = d.backtest;
  const titre = { test: "Le modèle est en test", prometteur: "Le modèle est prometteur, pas prouvé", valide: "Le modèle est validé" }[v.etat];
  el.innerHTML = `<h1>${titre}</h1>
    <p>Un pari n'est conseillé pour de vrai qu'à trois conditions réunies : au moins ${v.paris_requis} paris fictifs enregistrés avant le départ, des probabilités meilleures que celles du marché, et un rendement positif même dans le bas de l'intervalle à 95 %.</p>
    <h2>En direct</h2>
    <dl class="faits"><div><dt>Paris fictifs réglés</dt><dd>${v.paris} sur ${v.paris_requis}</dd></div><div><dt>Rendement</dt><dd>${v.rendement ? signe(v.rendement[0], 1) : "pas encore"}</dd></div>
      <div><dt>Intervalle à 95 %</dt><dd>${v.rendement ? entre(v.rendement) : "pas encore"}</dd></div><div><dt>Courses suivies</dt><dd>${nombre(v.courses)}</dd></div>
      <div><dt>Erreur du modèle</dt><dd>${v.logloss_modele == null ? "pas encore" : nombre(v.logloss_modele, 4)}</dd></div><div><dt>Erreur du marché</dt><dd>${v.logloss_marche == null ? "pas encore" : nombre(v.logloss_marche, 4)}</dd></div></dl>
    <p class="discret">L'erreur est la log-loss sur le gagnant : plus elle est basse, meilleures sont les probabilités.</p>
    ${courbe(v.courbe, "mises", "Résultat cumulé des paris fictifs, à mise égale")}
    ${d.fictifs.length ? `<details><summary>Derniers paris fictifs</summary><div class="table"><table><thead><tr><th>Pris le</th><th>Course</th><th>Pari</th><th class="n">Chances</th><th class="n">Rapport attendu</th><th class="n">Payé</th></tr></thead><tbody>${d.fictifs.map((p) =>
      `<tr><td>${new Date(p.fait_a).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })} ${heure(p.fait_a)}</td><td>${e(p.course.slice(9).replace("-", " "))}</td><td>${e(nomPari(p.pari))} ${p.chevaux.map((n) => tapis(n)).join(" ")}</td><td class="n">${pct(p.proba)}</td><td class="n">${nombre(p.rapport, 1)}</td><td class="n">${p.gain == null ? "attente" : nombre(p.gain, 2)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}
    ${b ? `<h2>Sur le passé</h2><p><strong>${verdict(b)}</strong></p>
      <p>Backtest du ${new Date(b.periode[0]).toLocaleDateString("fr-FR")} au ${new Date(b.periode[1]).toLocaleDateString("fr-FR")}, ${nombre(b.courses)} courses. Le modèle n'a jamais vu le futur, et les paris sont décidés avec la cote relevée environ 30 minutes avant le départ.</p>
      <div class="table"><table><thead><tr><th>Probabilités</th><th class="n">Erreur</th><th class="n">Écart au marché</th></tr></thead><tbody>${Object.entries(b.logloss).map(([k, x]) => `<tr><td>${e(NOMS[k] ?? k)}</td><td class="n">${nombre(x.valeur, 4)}</td><td class="n">${k === "marche" ? "" : `${x.ecart_au_marche[0] > 0 ? "+" : "−"}${nombre(Math.abs(x.ecart_au_marche[0]), 4)}`}</td></tr>`).join("")}</tbody></table></div>
      <h2>Rendement des paris simulés</h2><div class="table"><table>${enteteResume}<tbody>${ligneResume("Tous les paris conseillés", b.paris)}${Object.entries(b.paris_par_type).map(([k, r]) => ligneResume(nomPari(k), r)).join("")}${Object.entries(b.disciplines).map(([k, r]) => ligneResume(`Conseillés, ${k}`, r.paris)).join("")}${ligneResume("Repère : toujours le favori", b.reperes.favori!)}${ligneResume("Repère : au hasard", b.reperes.hasard!)}</tbody></table></div>
      <details><summary>Meilleur ticket de chaque course, même perdant</summary><div class="table"><table>${enteteResume}<tbody>${Object.entries(b.meilleurs_tickets).map(([k, r]) => ligneResume(nomPari(k), r)).join("")}</tbody></table></div></details>
      <h2>Calibration</h2>${calibration(b.calibration)}` : `<h2>Sur le passé</h2><p>Le backtest n'a pas encore tourné : l'historique des courses est en cours de téléchargement.</p>`}
    <h2>Limites connues</h2>
    <p>Le PMU prélève de 14 % (Simple) à 37 % (Quarté+) des mises. Pour gagner, il ne suffit pas d'avoir raison plus souvent : il faut avoir raison là où les autres joueurs se trompent, et assez pour payer ce prélèvement.</p>
    <p>Le rapport n'est connu qu'après la course. Il est estimé, et la cote d'un cheval bien joué baisse souvent dans les dernières minutes.</p>
    <p>Le modèle ne voit ni la forme du matin, ni les consignes, ni les informations d'écurie. Les courses en masse internationale n'ont pas de conseil.</p>`;
}

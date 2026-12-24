import { chargerCourse } from "../donnees";
import { e, euros, heure, nomPari, pct, signe } from "../format";
import { bilan, exporter, garderParis, importer, paris, reglerEnAttente, type Pari } from "../jeu";
import type { Jour } from "../types";
import { tapis } from "./aujourdhui";
import { courbe } from "./courbe";

function bloc(titre: string, l: Pari[]): string {
  const b = bilan(l), attente = l.filter((p) => p.gain == null).length;
  return `<h2>${titre}</h2>${b.n ? `<dl class="faits"><div><dt>Résultat</dt><dd>${b.net > 0 ? "+" : ""}${euros(b.net)}</dd></div>
    <div><dt>Rendement réel</dt><dd>${signe(b.rendement, 1)}</dd></div><div><dt>Rendement attendu</dt><dd>${signe(b.attendu, 1)}</dd></div>
    <div><dt>Paris réglés</dt><dd>${b.n}</dd></div></dl>${courbe(b.courbe, "€", "Résultat cumulé")}
    ${b.n < 200 ? `<p class="discret">Avec ${b.n} paris, l'écart entre réel et attendu tient surtout à la chance.</p>` : ""}` : ""}
    ${attente ? `<p>${attente} en attente du résultat.</p>` : ""}
    <div class="table"><table><thead><tr><th>Date</th><th>Course</th><th>Pari</th><th class="n">Mise</th><th class="n">Gain</th><th></th></tr></thead><tbody>${[...l].sort((a, b) => b.depart - a.depart).map((p) =>
      `<tr><td>${new Date(p.depart).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })} ${heure(p.depart)}</td><td>${e(p.lieu)}</td><td>${e(nomPari(p.pari))} ${p.chevaux.map((n) => tapis(n)).join(" ")}<br><span class="discret">chances ${pct(p.proba)}, rapport ${e(p.rapportAttendu)}</span></td>
      <td class="n">${euros(p.mise)}</td><td class="n">${p.gain == null ? "attente" : p.gain > 0 ? `<strong>${euros(p.gain)}</strong>` : "0"}</td><td class="n"><button type="button" class="lien" data-modif="${e(p.id)}">Modifier</button></td></tr>`).join("")}</tbody></table></div>`;
}

function modifier(p: Pari, fini: () => void) {
  const d = document.createElement("dialog");
  d.innerHTML = `<form method="dialog"><h2 style="margin-top:0">${e(p.lieu)}, ${e(nomPari(p.pari))}</h2>
    <label>Mise en euros<input name="mise" type="number" min="0.5" step="0.5" value="${p.mise}" required></label><br>
    <label>Gain total en euros<small>Mise comprise. Vide : réglé automatiquement après l'arrivée. 0 : perdu.</small><input name="gain" type="number" min="0" step="0.01" value="${p.gain ?? ""}"></label>
    <div class="actions"><button class="bouton" value="ok">Enregistrer</button><button class="bouton second" value="non" formnovalidate>Annuler</button><button class="lien" value="supprimer" formnovalidate>Supprimer ce pari</button></div></form>`;
  document.body.append(d);
  d.addEventListener("close", () => {
    const f = new FormData(d.querySelector("form")!), g = String(f.get("gain") ?? "");
    if (d.returnValue === "ok") garderParis(paris().map((x) => (x.id === p.id ? { ...x, mise: Number(f.get("mise")), gain: g === "" ? null : Number(g), manuel: g !== "" } : x)));
    if (d.returnValue === "supprimer") garderParis(paris().filter((x) => x.id !== p.id));
    d.remove();
    fini();
  });
  d.showModal();
}

export async function mesParis(el: HTMLElement, _jour: Jour | null) {
  await reglerEnAttente(chargerCourse);
  const l = paris(), reels = l.filter((p) => !p.fictif), fictifs = l.filter((p) => p.fictif);
  const refaire = () => void mesParis(el, _jour);
  el.innerHTML = `<h1>${l.length ? "Mes paris" : "Aucun pari enregistré"}</h1>
    ${l.length ? "" : `<p>Quand un conseil apparaît dans <a href="#/">Aujourd'hui</a>, le bouton « Je l'ai joué » l'ajoute ici. Le résultat se remplit tout seul après l'arrivée.</p>`}
    ${reels.length ? bloc("Argent réel", reels) : ""}${fictifs.length ? bloc("Paris fictifs", fictifs) : ""}
    <h2>Sauvegarde</h2><p>Les paris sont gardés dans ce navigateur seulement. Exporte-les pour changer d'appareil.</p>
    <div class="actions"><button type="button" class="bouton second" id="export">Exporter</button>
      <label class="bouton second" style="display:inline-block">Importer<input type="file" id="import" accept="application/json,.json" hidden></label></div>
    <p id="message" role="status"></p>`;
  el.querySelectorAll<HTMLButtonElement>("[data-modif]").forEach((b) => b.addEventListener("click", () => modifier(l.find((p) => p.id === b.dataset.modif)!, refaire)));
  el.querySelector("#export")!.addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([exporter()], { type: "application/json" }));
    a.download = `turf-paris-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  el.querySelector("#import")!.addEventListener("change", async (ev) => {
    const f = (ev.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try {
      const n = importer(await f.text());
      await mesParis(el, _jour);
      el.querySelector("#message")!.textContent = n ? `${n} pari${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""}.` : "Tous ces paris étaient déjà là.";
    } catch {
      el.querySelector("#message")!.textContent = "Ce fichier n'est pas un export de ce site. Rien n'a été modifié.";
    }
  });
}

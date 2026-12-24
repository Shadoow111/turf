import { CLE_API } from "../donnees";
import { e } from "../format";
import type { Jour } from "../types";
import { budget } from "./budget";
import { mesParis } from "./mesparis";
import { modele } from "./modele";

type Page = (el: HTMLElement, jour: Jour | null) => void | Promise<void>;

function reglagesPage(el: HTMLElement) {
  el.innerHTML = `<h1>Réglages</h1><h2>Source directe</h2>
    <p>Les données publiques ont quelques minutes de retard. Si tu as accès au serveur par réseau privé, colle son adresse : le site l'utilisera quand elle répond, et la source publique sinon.</p>
    <form class="champs"><label>Adresse, en https<input name="api" type="url" placeholder="https://" pattern="https://.*" value="${e(localStorage.getItem(CLE_API) ?? "")}"></label>
    <div class="actions"><button class="bouton">Enregistrer</button></div></form><p id="message" role="status"></p>`;
  el.querySelector("form")!.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const v = String(new FormData(ev.target as HTMLFormElement).get("api") ?? "").trim(), m = el.querySelector("#message")!;
    if (!v) { localStorage.removeItem(CLE_API); m.textContent = "Source publique utilisée."; return; }
    localStorage.setItem(CLE_API, v);
    m.textContent = "Vérification…";
    m.textContent = await fetch(v.replace(/\/?$/, "/") + "jour.json", { signal: AbortSignal.timeout(5000) })
      .then((r) => (r.ok ? "Enregistré, la source répond." : "Enregistré, mais la source répond par une erreur."), () => "Enregistré, mais la source ne répond pas d'ici.");
  });
}

export const autresPages: Record<string, Page> = { budget, paris: mesParis, modele, reglages: reglagesPage };

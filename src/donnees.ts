import type { Detail, Jour } from "./types";

/** Source publique, puis, si l'utilisateur en a réglé une, son API privée plus fraîche. */
const PUBLIC = import.meta.env.VITE_DONNEES ?? "https://raw.githubusercontent.com/Shadoow111/turf/donnees/";
export const CLE_API = "turf.api";

async function lire<T>(base: string, chemin: string, delai: number): Promise<T> {
  const r = await fetch(base + chemin, { signal: AbortSignal.timeout(delai), cache: "no-cache" });
  if (!r.ok) throw new Error(`${chemin} : ${r.status}`);
  return (await r.json()) as T;
}

let apiMuette = 0;

async function charger<T>(chemin: string): Promise<T> {
  const api = localStorage.getItem(CLE_API);
  if (api && Date.now() > apiMuette) {
    try {
      return await lire<T>(api.replace(/\/?$/, "/"), chemin, 2500);
    } catch {
      apiMuette = Date.now() + 120_000; // on ne la réessaie que dans deux minutes
    }
  }
  return lire<T>(PUBLIC, chemin, 12_000);
}

export const chargerJour = () => charger<Jour>("jour.json");
export const chargerCourse = (id: string) => charger<Detail>(`courses/${encodeURIComponent(id)}.json`);
export const chargerModele = <T>() => charger<T>("modele.json");

/** Au-delà de ces âges, une donnée ne sert plus à décider. */
export const COTES_PERIMEES = 20 * 60_000;
export const JOUR_PERIME = 45 * 60_000;

export function conseilPerime(cotesA: number | null, depart: number, maintenant: number): boolean {
  if (maintenant >= depart || cotesA == null) return true;
  // Loin du départ les relevés sont espacés : la tolérance grandit avec le délai restant.
  return maintenant - cotesA > Math.max(COTES_PERIMEES, (depart - maintenant) * 1.2);
}

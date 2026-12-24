export const PARIS: Record<string, string> = {
  SIMPLE_GAGNANT: "Simple Gagnant", SIMPLE_PLACE: "Simple Placé", COUPLE_GAGNANT: "Couplé Gagnant",
  COUPLE_PLACE: "Couplé Placé", COUPLE_ORDRE: "Couplé Ordre", DEUX_SUR_QUATRE: "2sur4", TRIO: "Trio",
  TRIO_ORDRE: "Trio Ordre", TIERCE: "Tiercé", QUARTE_PLUS: "Quarté+", QUINTE_PLUS: "Quinté+", MULTI: "Multi",
  MINI_MULTI: "Mini Multi", SUPER_QUATRE: "Super4", PICK5: "Pick 5", SUPER_PICK5: "Super Pick 5", REPORT_PLUS: "Report+",
};
export const nomPari = (code: string) => PARIS[code.replace(/^E_/, "")] ?? code.replace(/^E_/, "").replaceAll("_", " ").toLowerCase();

export const DISCIPLINES: Record<string, string> = {
  TROT_ATTELE: "Trot attelé", TROT_MONTE: "Trot monté", PLAT: "Plat", OBSTACLE: "Obstacle",
  HAIE: "Haies", STEEPLECHASE: "Steeple-chase", CROSS: "Cross",
};

const fuseau = { timeZone: "Europe/Paris" } as const;
export const heure = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { ...fuseau, hour: "2-digit", minute: "2-digit" });
export const date = (jour: string) =>
  new Date(jour + "T12:00:00Z").toLocaleDateString("fr-FR", { ...fuseau, weekday: "long", day: "numeric", month: "long" });

const nf = (d: number) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
export const nombre = (x: number, d = 0) => nf(d).format(x);
export const euros = (x: number) => nf(Number.isInteger(x) ? 0 : 2).format(x) + "\u00a0€";
export const pct = (p: number, d = p < 0.1 ? 1 : 0) => nf(d).format(p * 100) + "\u00a0%";
export const signe = (x: number, d = 0) => (x > 0 ? "+" : x < 0 ? "−" : "") + nf(d).format(Math.abs(x) * 100) + "\u00a0%";
export const cote = (x: number | null) => (x == null ? "" : nf(x < 100 ? 1 : 0).format(x));

/** « dans 12 min », « dans 2 h 05 », « parti il y a 3 min » */
export function delai(depart: number, maintenant: number): string {
  const min = Math.round((depart - maintenant) / 60000);
  if (min < 0) return min > -90 ? `parti il y a ${-min} min` : "partie";
  if (min === 0) return "départ imminent";
  if (min < 60) return `dans ${min} min`;
  return `dans ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
}

const ECHAPPE: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const e = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ECHAPPE[c]!);

const PARTICULES = new Set(["de", "du", "des", "la", "le", "les", "et", "en", "au", "aux", "sur", "d", "l"]);
/** Les noms arrivent en capitales. */
export const nomPropre = (s: string) =>
  s.toLowerCase().replace(/\p{L}+/gu, (m, i: number) => (i > 0 && PARTICULES.has(m) && s[i + m.length] !== "." ? m : m[0]!.toUpperCase() + m.slice(1)));

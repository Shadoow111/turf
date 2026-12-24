/** Courbe simple : une valeur cumulée, avec la ligne zéro. */
import { nombre } from "../format";

export function courbe(v: number[], unite: string, titre: string): string {
  if (v.length < 2) return "";
  const L = 640, H = 200, dr = 130;
  const bas = Math.min(0, ...v), haut = Math.max(0, ...v), h = haut - bas || 1;
  const Y = (x: number) => 10 + ((haut - x) / h) * (H - 20);
  const pts = [0, ...v].map((x, i) => `${((i / v.length) * (L - dr)).toFixed(1)},${Y(x).toFixed(1)}`).join(" ");
  const fin = v.at(-1)!;
  return `<svg class="graphe courbe" viewBox="0 0 ${L} ${H}" role="img" aria-label="${titre}">
    <line x1="0" x2="${L - dr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--trait)" stroke-width="1.5"/>
    <polyline points="${pts}" fill="none" stroke="var(--${fin >= 0 ? "pelouse" : "recul"})" stroke-width="2.5" stroke-linejoin="round"/>
    <text x="${L - dr + 8}" y="${Y(fin) + 4}">${fin > 0 ? "+" : fin < 0 ? "−" : ""}${nombre(Math.abs(fin), 1)} ${unite}</text></svg>`;
}

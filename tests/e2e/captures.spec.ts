import { test } from "@playwright/test";
import { donneesDeTest } from "./donnees";

/** Captures à relire à l'œil : CAPTURES=dossier npx playwright test captures */
test("captures", async ({ page }, info) => {
  test.skip(!process.env.CAPTURES);
  const d = donneesDeTest();
  await page.route("https://raw.githubusercontent.com/**", (r) => r.fulfill({ json: d[r.request().url().split("/donnees/")[1]!] }));
  await page.addInitScript(() => {
    localStorage.setItem("turf.reglages", '{"capital":500,"perteMax":50,"budgetJour":null}');
    localStorage.setItem("turf.paris", JSON.stringify([1, 2, 3].map((i) => ({ id: `${i}`, course: "Z", lieu: `R1 C${i} Vincennes`, depart: Date.now() - i * 864e5, pari: "SIMPLE_GAGNANT", chevaux: [i], mise: 4, rapportAttendu: 5, proba: 0.24, fictif: true, joueA: Date.now() - i * 864e5, gain: i === 2 ? 21 : 0 }))));
  });
  for (const p of ["", "budget", "paris", "modele"]) {
    await page.goto(`./#/${p}`);
    await page.locator("h1").waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${process.env.CAPTURES}/${info.project.name}-${p || "accueil"}.png`, fullPage: true });
  }
});

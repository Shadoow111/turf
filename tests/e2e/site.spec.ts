import { expect, test, type Page } from "@playwright/test";
import { donneesDeTest } from "./donnees";

async function brancher(page: Page, options: Parameters<typeof donneesDeTest>[0] = {}) {
  const d = donneesDeTest(options);
  await page.route("https://raw.githubusercontent.com/**", (r) => {
    const f = r.request().url().split("/donnees/")[1]!;
    return f in d ? r.fulfill({ json: d[f] }) : r.fulfill({ status: 404, body: "" });
  });
}

test("affiche le pari à recopier, les courses à éviter et la mention fictif", async ({ page }) => {
  await brancher(page);
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Un conseil fictif");
  const conseil = page.locator(".conseil");
  await expect(conseil).toContainText("Simple Gagnant");
  await expect(conseil.locator(".tapis")).toHaveText("7");
  await expect(conseil).toContainText("Conseil fictif");
  await expect(page.getByText("Meilleur ticket : Simple Placé, −8 % en moyenne")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("grise un conseil aux cotes trop vieilles", async ({ page }) => {
  await brancher(page, { ageCotes: 50 });
  await page.goto("./");
  await expect(page.locator(".conseil.perime")).toContainText("Conseil périmé");
  await expect(page.getByRole("button", { name: "Je l'ai joué" })).toHaveCount(0);
});

test("le détail explique l'écart entre modèle et marché", async ({ page }) => {
  await brancher(page);
  await page.goto("./");
  await page.locator(".conseil .lieu").click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("R1 C2");
  await expect(page.getByText("est estimé à 24 %, le marché dit 17 %")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("source en panne : aucun conseil", async ({ page }) => {
  await page.route("https://raw.githubusercontent.com/**", (r) => r.abort());
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Programme indisponible");
  await expect(page.locator(".conseil")).toHaveCount(0);
});

const large = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test("capital, mise en euros, pari enregistré puis réglé", async ({ page }) => {
  await brancher(page);
  await page.goto("./#/budget");
  await page.getByLabel(/^Capital de jeu/).fill("500");
  await page.getByLabel(/^Perte maximale/).fill("50");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Budget du jour : 4");
  expect(await large(page)).toBe(true);
  await page.goto("./#/");
  await page.getByRole("button", { name: "Je l'ai joué" }).click();
  await expect(page.locator("dialog")).toContainText("Conseil fictif");
  await page.getByLabel(/^Mise/).fill("4");
  await page.locator("dialog").getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByRole("button", { name: "Je l'ai joué" })).toHaveCount(0);
  await page.goto("./#/paris");
  await expect(page.getByRole("heading", { name: "Paris fictifs" })).toBeVisible();
  await expect(page.locator("tbody tr")).toContainText("attente");
  expect(await large(page)).toBe(true);
  await page.unrouteAll();
  await brancher(page, { arrivee: [[7], [1], [3]] });
  await page.evaluate(() => {
    const l = JSON.parse(localStorage.getItem("turf.paris")!);
    l[0].depart = Date.now() - 20 * 60_000;
    localStorage.setItem("turf.paris", JSON.stringify(l));
  });
  await page.reload();
  await expect(page.locator("tbody tr")).toContainText("21,2");
});

test("page Modèle et Réglages lisibles", async ({ page }) => {
  await brancher(page);
  await page.goto("./#/modele");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Le modèle est en test");
  await expect(page.getByText("3 sur 500")).toBeVisible();
  await expect(page.getByText("Repère : toujours le favori")).toBeVisible();
  expect(await large(page)).toBe(true);
  await page.goto("./#/reglages");
  await expect(page.getByLabel(/^Adresse/)).toBeVisible();
});

test("plusieurs tickets sur une course : total et chance globale", async ({ page }) => {
  await brancher(page, { deux: true });
  await page.addInitScript(() => localStorage.setItem("turf.reglages", '{"capital":1000,"perteMax":100,"budgetJour":null}'));
  await page.goto("./");
  await expect(page.locator(".bilan")).toContainText("2 tickets à jouer ensemble, 16");
  await expect(page.locator(".bilan")).toContainText("41 % de chances qu'au moins un soit payé");
  await expect(page.locator(".ticket")).toHaveCount(2);
  expect(await large(page)).toBe(true);
});

test("filtre par hippodrome", async ({ page }) => {
  await brancher(page);
  await page.goto("./");
  await expect(page.locator(".journee li")).toHaveCount(2);
  await page.getByRole("button", { name: "R2 Cagnes/Mer" }).click();
  await expect(page.locator(".journee li")).toHaveCount(1);
  await expect(page.locator(".journee li")).toContainText("décision vers");
  await expect(page.locator(".conseil")).toHaveCount(1);
});

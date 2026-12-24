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
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Un pari à jouer");
  const conseil = page.locator(".conseil");
  await expect(conseil).toContainText("Simple Gagnant");
  await expect(conseil.locator(".tapis")).toHaveText("7");
  await expect(conseil).toContainText("Conseil fictif");
  await expect(page.getByText("Ne pas jouer : 1 course")).toBeVisible();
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

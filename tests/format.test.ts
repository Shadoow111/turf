import { describe, expect, it } from "vitest";
import { conseilPerime } from "../src/donnees";
import { delai, e, nomPropre, signe } from "../src/format";

const MIN = 60_000;

describe("affichage", () => {
  it("écrit les délais", () => {
    expect(delai(12 * MIN, 0)).toBe("dans 12 min");
    expect(delai(125 * MIN, 0)).toBe("dans 2 h 05");
    expect(delai(0, 3 * MIN)).toBe("parti il y a 3 min");
  });
  it("met les noms en forme", () => {
    expect(nomPropre("PRIX DE LA PLACE D'ARMES")).toBe("Prix de la Place d'Armes");
    expect(nomPropre("L.BOUDON")).toBe("L.Boudon");
  });
  it("échappe le HTML venu de la source", () => expect(e("<img src=x>")).toBe("&lt;img src=x&gt;"));
  it("signe les pourcentages", () => expect(signe(-0.141)).toBe("−14\u00a0%"));
});

describe("fraîcheur des cotes", () => {
  it("périme un conseil vieux de 25 minutes à 5 minutes du départ", () => {
    expect(conseilPerime(0, 30 * MIN, 25 * MIN)).toBe(true);
    expect(conseilPerime(20 * MIN, 30 * MIN, 25 * MIN)).toBe(false);
  });
  it("tolère un relevé d'une heure à trois heures du départ", () => expect(conseilPerime(0, 240 * MIN, 60 * MIN)).toBe(false));
  it("périme sans cote ou après le départ", () => {
    expect(conseilPerime(null, 30 * MIN, 0)).toBe(true);
    expect(conseilPerime(29 * MIN, 30 * MIN, 31 * MIN)).toBe(true);
  });
});

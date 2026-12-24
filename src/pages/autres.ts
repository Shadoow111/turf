import type { Jour } from "../types";

type Page = (el: HTMLElement, jour: Jour | null) => void | Promise<void>;
const attente = (titre: string, texte: string): Page => (el) => { el.innerHTML = `<h1>${titre}</h1><p>${texte}</p>`; };

export const autresPages: Record<string, Page> = {
  budget: attente("Budget", "Cette page arrive avec les premiers conseils."),
  paris: attente("Mes paris", "Cette page arrive avec les premiers conseils."),
  modele: attente("Modèle", "Le modèle est en cours de construction. Aucun conseil n'est donné avant sa première évaluation."),
  reglages: attente("Réglages", "Aucun réglage pour l'instant."),
};

/** Format des fichiers publiés par le moteur. Les heures sont en millisecondes UTC. */
export type Etat = "test" | "prometteur" | "valide";

export interface Ticket {
  pari: string; // code du pari, ex. SIMPLE_GAGNANT
  chevaux: { num: number; nom: string }[];
  mise_min: number; // euros
  fraction: number; // part du capital
  proba: number;
  rapport: number; // rapport attendu pour 1 €
  esperance: number; // gain moyen par euro, mise déduite
  esperance_basse: number;
  au_moins_un?: number; // chance qu'au moins un ticket de la course soit payé
}

export interface Conseil {
  jouer: boolean;
  raison: string;
  pris_a: number | null;
  tickets: Ticket[];
}

export interface CourseResume {
  id: string; r: number; c: number; hippodrome: string; pays: string; nom: string;
  depart: number; discipline: string; distance: number | null; partants: number; statut: string;
  arrivee: number[][] | null; cotes_a: number | null; conseil: Conseil;
  tete?: { num: number; nom: string; p: number }[];
  meilleur?: { pari: string; esperance: number } | null;
}

export interface Jour {
  jour: string; maj: number; etat: Etat; masse: "pdv" | "internet"; courses: CourseResume[];
}

export interface Partant {
  num: number; nom: string; non_partant: boolean; driver: string | null; entraineur: string | null;
  musique: string | null; age: number | null; sexe: string | null; poids: number | null; corde: number | null;
  recul: number | null; deferre: string | null; cote: number | null; place: number | null;
  p_marche: number | null; p_modele: number | null; p_bas: number | null; p_haut: number | null;
  raisons: { texte: string; effet: number }[];
}

export interface Comparaison {
  pari: string; chevaux: number[]; proba: number; rapport: number; esperance: number; esperance_basse: number;
}

export interface Detail extends CourseResume {
  allocation: number | null; terrain: string | null; parcours: string | null; conditions: string | null;
  liste: Partant[];
  evolution: { t: number; cotes: Record<string, number> }[];
  comparaison: Comparaison[];
  rapports: { pari: string; libelle: string; combinaison: string; rapport: number; rembourse: boolean }[];
}

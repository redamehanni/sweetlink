export const JOURS_SEMAINE = [
  { numero: 1, nom: "Lundi" },
  { numero: 2, nom: "Mardi" },
  { numero: 3, nom: "Mercredi" },
  { numero: 4, nom: "Jeudi" },
  { numero: 5, nom: "Vendredi" },
  { numero: 6, nom: "Samedi" },
  { numero: 7, nom: "Dimanche" },
] as const;

export const DUREES_CRENEAU = [5, 10, 15, 20, 30, 45, 60, 90, 120] as const;

export const DELAIS_PREPARATION = [
  { minutes: 0, libelle: "Aucun délai" },
  { minutes: 15, libelle: "15 minutes" },
  { minutes: 30, libelle: "30 minutes" },
  { minutes: 60, libelle: "1 heure" },
  { minutes: 120, libelle: "2 heures" },
  { minutes: 240, libelle: "4 heures" },
  { minutes: 720, libelle: "12 heures" },
  { minutes: 1440, libelle: "1 jour" },
  { minutes: 2880, libelle: "2 jours" },
] as const;

import { formaterHeure, formaterJour, jourLocal } from "@/lib/dates";

export type Creneau = { debut: string; fin: string; restant: number | null };

export type JourCreneaux = {
  jour: string;
  libelle: string;
  creneaux: (Creneau & { heure: string })[];
};

function lendemain(jour: string): string {
  const date = new Date(`${jour}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function grouperCreneaux(creneaux: Creneau[], fuseau: string, maintenant: Date): JourCreneaux[] {
  const aujourdhui = jourLocal(maintenant, fuseau);
  const demain = lendemain(aujourdhui);
  const jours = new Map<string, JourCreneaux>();

  for (const creneau of creneaux) {
    const jour = jourLocal(new Date(creneau.debut), fuseau);
    let groupe = jours.get(jour);
    if (!groupe) {
      const nom = formaterJour(creneau.debut, fuseau);
      groupe = {
        jour,
        libelle: jour === aujourdhui ? `Aujourd’hui, ${nom}` : jour === demain ? `Demain, ${nom}` : nom.charAt(0).toUpperCase() + nom.slice(1),
        creneaux: [],
      };
      jours.set(jour, groupe);
    }
    groupe.creneaux.push({ ...creneau, heure: formaterHeure(creneau.debut, fuseau) });
  }

  return [...jours.values()];
}

export function libelleRetrait(debut: string, fin: string, fuseau: string): string {
  const nom = formaterJour(debut, fuseau);
  return `${nom.charAt(0).toUpperCase() + nom.slice(1)}, entre ${formaterHeure(debut, fuseau)} et ${formaterHeure(fin, fuseau)}`;
}

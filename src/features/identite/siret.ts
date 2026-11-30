export const SIREN_LA_POSTE = "356000000";

export function nettoyerNumero(texte: string): string {
  return texte.replace(/[\s.\-]/g, "");
}

export function luhnValide(chiffres: string): boolean {
  if (!/^[0-9]+$/.test(chiffres)) return false;
  let somme = 0;
  for (let i = 0; i < chiffres.length; i++) {
    let chiffre = Number(chiffres[chiffres.length - 1 - i]);
    if (i % 2 === 1) {
      chiffre *= 2;
      if (chiffre > 9) chiffre -= 9;
    }
    somme += chiffre;
  }
  return somme % 10 === 0;
}

export function sirenValide(siren: string): boolean {
  return /^[0-9]{9}$/.test(siren) && luhnValide(siren);
}

// Les établissements de La Poste partagent un SIREN et ne respectent pas Luhn :
// la somme simple des chiffres du SIRET doit être un multiple de 5.
export function siretValide(siret: string): boolean {
  if (!/^[0-9]{14}$/.test(siret)) return false;
  if (siret.startsWith(SIREN_LA_POSTE)) {
    const somme = [...siret].reduce((total, chiffre) => total + Number(chiffre), 0);
    return somme % 5 === 0 || luhnValide(siret);
  }
  return luhnValide(siret);
}

export function sirenDuSiret(siret: string): string {
  return siret.slice(0, 9);
}

export function formaterSiret(siret: string): string {
  return siret.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, "$1 $2 $3 $4");
}

"use client";

import { useCallback, useSyncExternalStore } from "react";
import { lireStockage, type LignePanier } from "@/features/commande/panier";

const EVENEMENT = "sweetlink:panier";
const VIDE: LignePanier[] = [];
const memoire = new Map<string, { texte: string | null; lignes: LignePanier[] }>();

function cleStockage(businessId: string) {
  return `sweetlink:panier:${businessId}`;
}

function lire(businessId: string): LignePanier[] {
  const cle = cleStockage(businessId);
  let texte: string | null = null;
  try {
    texte = window.localStorage.getItem(cle);
  } catch {
    texte = null;
  }
  const connu = memoire.get(cle);
  if (connu && connu.texte === texte) return connu.lignes;
  const lignes = lireStockage(texte);
  memoire.set(cle, { texte, lignes });
  return lignes;
}

function ecrire(businessId: string, lignes: LignePanier[]) {
  const cle = cleStockage(businessId);
  try {
    if (lignes.length > 0) window.localStorage.setItem(cle, JSON.stringify(lignes));
    else window.localStorage.removeItem(cle);
  } catch {
    // Navigation privée stricte : le panier vit seulement le temps de la page.
    memoire.set(cle, { texte: null, lignes });
  }
  window.dispatchEvent(new Event(EVENEMENT));
}

function abonner(rappel: () => void) {
  window.addEventListener("storage", rappel);
  window.addEventListener(EVENEMENT, rappel);
  return () => {
    window.removeEventListener("storage", rappel);
    window.removeEventListener(EVENEMENT, rappel);
  };
}

function abonnementVide() {
  return () => {};
}

export function usePanier(businessId: string) {
  const lignes = useSyncExternalStore(
    abonner,
    () => lire(businessId),
    () => VIDE,
  );
  const charge = useSyncExternalStore(
    abonnementVide,
    () => true,
    () => false,
  );
  const modifier = useCallback(
    (transformer: (actuelles: LignePanier[]) => LignePanier[]) => ecrire(businessId, transformer(lire(businessId))),
    [businessId],
  );
  return { lignes, charge, modifier };
}

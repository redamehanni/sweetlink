"use client";

import { useEffect } from "react";
import { usePanier } from "@/features/commande/use-panier";

export function ViderPanier({ businessId }: { businessId: string }) {
  const { modifier } = usePanier(businessId);
  useEffect(() => {
    modifier(() => []);
  }, [modifier]);
  return null;
}

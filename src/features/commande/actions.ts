"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { lireBoutique } from "@/features/boutique/lecture";
import { messageCommande } from "@/features/commande/messages";
import { commandeSchema } from "@/features/commande/schemas";
import { lireContexteRequete, sousLaLimite } from "@/lib/securite/contexte";
import { expedierNotifications } from "@/features/notifications/envoyer";
import { creerClientAdmin } from "@/lib/supabase/admin";
import type { EtatFormulaire } from "@/lib/formulaire";
import { erreursDeChamps } from "@/lib/formulaire";

export type EtatCommande = EtatFormulaire & { code?: string };

const CHAMPS_REPRIS = ["prenom", "nom", "email", "telephone", "commentaire"] as const;

export async function passerCommande(_etat: EtatCommande, formData: FormData): Promise<EtatCommande> {
  const valeurs = Object.fromEntries(CHAMPS_REPRIS.map((champ) => [champ, String(formData.get(champ) ?? "")]));

  const saisie = commandeSchema.safeParse({
    slug: formData.get("slug"),
    cle: formData.get("cle"),
    creneau: formData.get("creneau") ?? "",
    conditions: formData.get("conditions") ?? "",
    panier: formData.get("panier") ?? "",
    prenom: formData.get("prenom") ?? "",
    nom: formData.get("nom") ?? "",
    email: formData.get("email") ?? "",
    telephone: formData.get("telephone") ?? "",
    commentaire: formData.get("commentaire") ?? "",
    campagne: formData.get("campagne") ?? "",
  });
  if (!saisie.success) {
    const erreurs = erreursDeChamps(saisie.error);
    const message = erreurs.panier ?? erreurs.creneau ?? erreurs.conditions ?? "Vérifiez le formulaire.";
    return { statut: "erreur", message, erreurs, valeurs };
  }
  const commande = saisie.data;

  const boutique = await lireBoutique(commande.slug);
  if (!boutique?.magasin) return { statut: "erreur", message: messageCommande("boutique_fermee"), valeurs };

  try {
    const contexte = await lireContexteRequete();
    const [parIp, parEmail] = await Promise.all([
      sousLaLimite("commande_ip", contexte.ip ?? "inconnue", 10, "10 minutes"),
      sousLaLimite("commande_email", commande.email, 5, "1 hour"),
    ]);
    if (!parIp || !parEmail) {
      return { statut: "erreur", message: messageCommande("trop_de_demandes"), valeurs };
    }
  } catch {
    return { statut: "erreur", message: messageCommande("inconnue"), valeurs };
  }

  const { data, error } = await creerClientAdmin().rpc("place_order", {
    p_commande: {
      business_id: boutique.id,
      store_id: boutique.magasin.id,
      cle: commande.cle,
      creneau: commande.creneau,
      conditions_acceptees: true,
      client: {
        prenom: commande.prenom,
        nom: commande.nom,
        email: commande.email,
        telephone: commande.telephone,
        commentaire: commande.commentaire,
      },
      lignes: commande.panier.map((ligne) => ({
        produit: ligne.produitId,
        quantite: ligne.quantite,
        options: ligne.options,
      })),
      ...(commande.campagne ? { campagne: commande.campagne } : {}),
    },
  });

  const resultat = data?.[0];
  if (error || !resultat) {
    const code = error?.message ?? "inconnue";
    return { statut: "erreur", code, message: messageCommande(code, error?.details), valeurs };
  }

  after(() => expedierNotifications(resultat.order_id));
  redirect(`/${boutique.slug}/commande/${resultat.public_token}`);
}

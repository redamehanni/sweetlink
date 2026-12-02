export function messageCommande(code: string, detail?: string | null): string {
  switch (code) {
    case "boutique_fermee":
      return "Cette boutique ne prend pas de commande pour le moment.";
    case "paiement_indisponible":
      return "Le paiement au retrait n’est pas proposé par cette boutique pour le moment.";
    case "limite_commandes":
      return "Cette boutique a atteint sa limite de commandes en ligne ce mois-ci. Contactez-la directement.";
    case "client_invalide":
      return "Vérifiez vos coordonnées.";
    case "conditions_requises":
      return "Acceptez les conditions pour commander.";
    case "creneau_invalide":
      return "Ce créneau n’est plus proposé. Choisissez-en un autre.";
    case "creneau_complet":
      return "Ce créneau vient d’être complet. Choisissez-en un autre.";
    case "produit_indisponible":
      return "Un produit de votre panier n’est plus disponible. Retirez-le pour continuer.";
    case "option_requise":
    case "option_invalide":
      return "Un choix d’un produit n’est plus valable. Retirez la ligne concernée et ajoutez-la de nouveau.";
    case "quantite_max":
      return detail ? `Quantité trop élevée pour « ${detail} ».` : "Une quantité dépasse le maximum autorisé.";
    case "quota_produit":
      return detail
        ? `« ${detail} » n’est plus disponible en quantité suffisante ce jour-là. Réduisez la quantité ou changez de jour.`
        : "Un produit n’est plus disponible en quantité suffisante ce jour-là.";
    case "offre_inactive":
    case "offre_indisponible":
      return "Cette offre est terminée. Vous pouvez commander au prix habituel.";
    case "offre_epuisee":
      return detail
        ? `L’offre sur « ${detail} » est épuisée. Vous pouvez commander au prix habituel.`
        : "Cette offre est épuisée. Vous pouvez commander au prix habituel.";
    case "offre_deja_utilisee":
      return "Une commande est déjà en cours avec cette offre pour ce numéro de téléphone.";
    case "creneau_hors_offre":
      return "Ce créneau n’est pas couvert par l’offre. Choisissez un créneau de l’offre.";
    case "panier_invalide":
      return "Votre panier n’est pas valable. Rechargez la page.";
    case "trop_de_demandes":
      return "Trop de commandes en peu de temps. Patientez quelques minutes.";
    default:
      return "La commande n’a pas abouti. Réessayez dans un instant.";
  }
}

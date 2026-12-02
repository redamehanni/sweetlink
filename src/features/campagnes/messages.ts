/** Messages des fonctions SQL de campagne, pour le commerçant. */
export function messageCampagne(code: string, detail?: string | null): string {
  const texte = detail ?? "";
  const separateur = texte.indexOf(":");
  const motif = separateur < 0 ? texte : texte.slice(0, separateur);
  const nom = separateur < 0 ? "" : texte.slice(separateur + 1);
  switch (code) {
    case "acces_refuse":
      return "Seuls le propriétaire et les gérants préparent les offres.";
    case "campagne_figee":
      return "Une offre publiée ne se modifie plus. Clôturez-la, puis créez-en une nouvelle.";
    case "campagne_en_cours":
      return "Clôturez l’offre avant de l’archiver.";
    case "offre_indisponible":
      return "Les offres sont comprises dans l’essai et les formules Solo et Multi, pas dans Starter.";
    case "stock_insuffisant":
      return `La quantité en offre${nom || detail ? ` de ${nom || detail}` : ""} dépasse la quantité maximale par jour du produit.`;
    case "campagne_invalide":
      switch (motif) {
        case "nom":
          return "Donnez un nom à l’offre (80 caractères au plus).";
        case "dates":
          return "Les dates de l’offre sont passées ou incohérentes. Choisissez une plage à venir.";
        case "limite":
          return "Indiquez combien de commandes profitent de l’offre.";
        case "articles":
          return "Choisissez au moins un produit.";
        case "quantite":
          return nom
            ? `Indiquez combien de ${nom} sont en offre.`
            : "Indiquez la quantité en offre pour chaque produit.";
        case "prix":
          return `Le prix de l’offre${nom ? ` de ${nom}` : ""} doit être inférieur au prix habituel.`;
        case "doublon":
          return `${nom || "Un produit"} apparaît deux fois dans l’offre.`;
        case "boutique":
          return "Mettez la boutique en ligne avant de publier une offre.";
        case "produit":
        case "introuvable":
          return "Un produit de l’offre n’est plus en vente. Retirez-le puis réessayez.";
        default:
          return "L’offre n’a pas pu être enregistrée. Vérifiez les champs.";
      }
    default:
      return "L’enregistrement n’a pas abouti. Réessayez.";
  }
}

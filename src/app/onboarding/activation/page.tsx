import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { lireCompteurs } from "@/features/catalogue/lecture";
import { FormulairePublier } from "@/features/horaires/formulaires";
import { lireHoraires } from "@/features/horaires/lecture";
import { BarreEtapes } from "@/features/onboarding/etapes";

export default function PageActivation() {
  return (
    <>
      <BarreEtapes actuelle={5} />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const donnees = await lireHoraires();
  if (!donnees) redirect("/onboarding");
  const { entreprise } = donnees;
  if (entreprise.onboarding_step < 5 || entreprise.status !== "onboarding") redirect("/onboarding");

  const compteurs = (await lireCompteurs(entreprise.id)) ?? { total: 0, aRevoir: 0, enLigne: 0 };
  const controles = [
    {
      titre: "Au moins un produit en ligne",
      ok: compteurs.enLigne > 0,
      detail:
        compteurs.enLigne > 0
          ? `${compteurs.enLigne} produit${compteurs.enLigne > 1 ? "s" : ""} en ligne.`
          : "Confirmez un prix et passez le produit « En ligne ».",
      lien: { href: "/app/catalogue", libelle: "Ouvrir le catalogue" },
    },
    {
      titre: "Des horaires de retrait",
      ok: donnees.plages.length > 0,
      detail: donnees.plages.length > 0 ? `${donnees.plages.length} plage${donnees.plages.length > 1 ? "s" : ""} par semaine.` : "Aucune plage.",
      lien: { href: "/app/horaires", libelle: "Modifier les horaires" },
    },
  ];
  const pret = controles.every((controle) => controle.ok);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-heading">Mise en ligne</h1>
        <p className="text-text-muted">
          Votre boutique sera visible à l’adresse <span className="font-medium text-heading">/{entreprise.slug}</span>. Les
          clients paieront au retrait.
        </p>
      </header>

      <ul className="flex flex-col gap-3">
        {controles.map((controle) => (
          <li key={controle.titre}>
            <Card className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg">{controle.titre}</CardTitle>
                <Badge ton={controle.ok ? "succes" : "avertissement"}>{controle.ok ? "Prêt" : "À faire"}</Badge>
              </div>
              <CardText>{controle.detail}</CardText>
              <Link href={controle.lien.href} className="text-sm text-text-muted underline underline-offset-4">
                {controle.lien.libelle}
              </Link>
            </Card>
          </li>
        ))}
      </ul>

      <Alert ton="information">
        L’apparence de la boutique (thème, couleurs, photos de couverture) se règlera plus tard. Le thème par défaut
        s’applique en attendant.
      </Alert>

      {donnees.estProprietaire ? (
        <FormulairePublier desactive={!pret} />
      ) : (
        <Alert ton="information">Seul le propriétaire peut mettre la boutique en ligne.</Alert>
      )}
    </div>
  );
}

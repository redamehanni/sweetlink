import { CalendarClock, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Recu, RecuSeparateur } from "@/components/ui/recu";
import { Skeleton } from "@/components/ui/skeleton";
import { lireBoutique } from "@/features/boutique/lecture";
import { CadreBoutique } from "@/features/boutique/ui/cadre";
import { ViderPanier } from "@/features/boutique/ui/vider-panier";
import { formaterPrix } from "@/features/catalogue/prix";
import { libelleRetrait } from "@/features/commande/creneaux";
import { creerClientPublic } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Votre commande",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Proprietes = PageProps<"/[slug]/commande/[jeton]">;

const recapitulatifSchema = z.object({
  numero: z.string(),
  statut: z.string(),
  prenom: z.string(),
  retrait_debut: z.string(),
  retrait_fin: z.string(),
  total_centimes: z.number(),
  boutique: z.object({
    nom: z.string(),
    slug: z.string(),
    telephone: z.string().nullable(),
    fuseau: z.string(),
  }),
  etablissement: z.object({
    nom: z.string(),
    adresse: z.string().nullable(),
    code_postal: z.string().nullable(),
    ville: z.string().nullable(),
  }),
  lignes: z.array(
    z.object({
      nom: z.string(),
      quantite: z.number(),
      total: z.number(),
      options: z.array(
        z.object({
          option: z.string(),
          texte: z.string().optional(),
          valeurs: z.array(z.object({ libelle: z.string() })).optional(),
        }),
      ),
    }),
  ),
});

const STATUTS: Record<
  string,
  {
    libelle: string;
    ton: "information" | "succes" | "erreur" | "neutre";
  }
> = {
  new: { libelle: "Reçue, en attente de confirmation", ton: "information" },
  confirmed: { libelle: "Confirmée", ton: "succes" },
  preparing: { libelle: "En préparation", ton: "succes" },
  ready: { libelle: "Prête à retirer", ton: "succes" },
  picked_up: { libelle: "Retirée", ton: "neutre" },
  cancelled: { libelle: "Annulée", ton: "erreur" },
  refunded: { libelle: "Remboursée", ton: "neutre" },
};

export default function PageCommande({ params }: Proprietes) {
  return (
    <Suspense fallback={<Skeleton className="m-4 h-96" />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: Proprietes["params"] }) {
  await connection();
  const { slug, jeton } = await params;
  if (!z.uuid().safeParse(jeton).success) notFound();

  const [boutique, reponse] = await Promise.all([
    lireBoutique(slug),
    creerClientPublic().rpc("commande_publique", { p_token: jeton }),
  ]);
  if (reponse.error) throw new Error("Lecture de la commande impossible");
  const lecture = recapitulatifSchema.safeParse(reponse.data);
  if (
    !boutique ||
    !lecture.success ||
    lecture.data.boutique.slug !== boutique.slug
  )
    notFound();

  const commande = lecture.data;
  const statut = STATUTS[commande.statut] ?? {
    libelle: commande.statut,
    ton: "neutre" as const,
  };
  const adresse = [
    commande.etablissement.adresse,
    [commande.etablissement.code_postal, commande.etablissement.ville]
      .filter(Boolean)
      .join(" "),
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <CadreBoutique
      boutique={boutique}
      retour={{ href: `/${boutique.slug}`, libelle: "La boutique" }}
    >
      <ViderPanier businessId={boutique.id} />
      <section className="flex flex-col items-start gap-3 pt-4">
        <Badge ton={statut.ton}>{statut.libelle}</Badge>
        <h1 className="text-[length:var(--text-h1)] leading-[1] text-on-bg">
          Merci {commande.prenom}.
        </h1>
        <p className="max-w-sm text-on-bg-muted">
          Gardez cette page : elle affiche l’état de votre commande.
        </p>
      </section>

      <div className="w-full max-w-md">
        <Recu>
          <div className="flex items-baseline justify-between gap-3">
            <p className="sl-surtitre">{commande.boutique.nom}</p>
            <p className="shrink-0 text-sm whitespace-nowrap text-text-muted tabular-nums">
              N° {commande.numero}
            </p>
          </div>
          <RecuSeparateur />
          <section
            aria-labelledby="titre-retrait"
            className="flex flex-col gap-1.5"
          >
            <h2
              id="titre-retrait"
              className="sl-surtitre flex items-center gap-1.5 font-sans"
            >
              <CalendarClock aria-hidden className="size-3.5" strokeWidth={1.75} />
              Retrait
            </h2>
            <p className="font-display text-2xl leading-snug">
              {libelleRetrait(
                commande.retrait_debut,
                commande.retrait_fin,
                commande.boutique.fuseau,
              )}
            </p>
            <p className="flex items-start gap-1.5 text-sm text-text-muted">
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
              <span>
                {commande.etablissement.nom}
                {adresse ? ` · ${adresse}` : ""}
              </span>
            </p>
          </section>
          <RecuSeparateur />
          <section aria-labelledby="titre-recapitulatif">
            <h2 id="titre-recapitulatif" className="sr-only">
              Récapitulatif
            </h2>
            <ul className="flex flex-col">
              {commande.lignes.map((ligne, rang) => (
                <li
                  key={`${ligne.nom}-${rang}`}
                  className="grid grid-cols-[1fr_2.5rem_4.5rem] items-start border-b border-border py-3 first:pt-0"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{ligne.nom}</span>
                    {ligne.options.map((option) => (
                      <span key={option.option} className="text-sm text-text-muted">
                        {option.option} :{" "}
                        {option.texte
                          ? `« ${option.texte} »`
                          : (option.valeurs ?? [])
                              .map((valeur) => valeur.libelle)
                              .join(", ")}
                      </span>
                    ))}
                  </span>
                  <span className="text-center text-text-muted tabular-nums">
                    <span className="sr-only">Quantité </span>×{ligne.quantite}
                  </span>
                  <span className="text-right tabular-nums">
                    {formaterPrix(ligne.total)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="flex items-baseline justify-between gap-3 pt-4">
              <span className="sl-surtitre text-heading">Total</span>
              <span className="font-display text-3xl tabular-nums">
                {formaterPrix(commande.total_centimes)}
              </span>
            </p>
            <p className="mt-1 text-sm text-text-muted">Paiement au retrait, en boutique.</p>
          </section>
        </Recu>
      </div>

      <div className="flex flex-col items-start gap-2">
        {commande.boutique.telephone ? (
          <Button asChild variante="secondaire">
            <a href={`tel:${commande.boutique.telephone}`}>
              <Phone aria-hidden className="size-4" strokeWidth={1.75} />
              Un imprévu ? Appeler la boutique
            </a>
          </Button>
        ) : null}
        <Button asChild variante="fantome" className="-ml-5 text-on-bg">
          <Link href={`/${boutique.slug}`}>Retour à la boutique</Link>
        </Button>
      </div>
    </CadreBoutique>
  );
}

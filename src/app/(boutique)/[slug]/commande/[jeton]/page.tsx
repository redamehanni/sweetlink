import { CalendarClock, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import {
  CoeurTrait,
  CroissantTrait,
  Tampon,
  Ticket,
  TicketSeparateur,
} from "@/components/brand/scrap";
import { Sticker } from "@/components/brand/sticker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

/** tampon : mention encrée sur le ticket, toujours fidèle au statut réel. */
const STATUTS: Record<
  string,
  {
    libelle: string;
    ton: "information" | "succes" | "erreur" | "neutre";
    tampon: string;
  }
> = {
  new: {
    libelle: "Reçue, en attente de confirmation",
    ton: "information",
    tampon: "Commande reçue",
  },
  confirmed: {
    libelle: "Confirmée",
    ton: "succes",
    tampon: "Commande confirmée",
  },
  preparing: {
    libelle: "En préparation",
    ton: "succes",
    tampon: "En préparation",
  },
  ready: { libelle: "Prête à retirer", ton: "succes", tampon: "Prête !" },
  picked_up: { libelle: "Retirée", ton: "neutre", tampon: "Retirée" },
  cancelled: { libelle: "Annulée", ton: "erreur", tampon: "Annulée" },
  refunded: { libelle: "Remboursée", ton: "neutre", tampon: "Remboursée" },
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
    tampon: commande.statut,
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
      <section className="relative flex flex-col items-center gap-2 pt-1 text-center">
        <Tampon className="mb-1 text-[1.15rem]">{statut.tampon}</Tampon>
        <h1 className="text-[length:var(--text-h1)] leading-[1.02] text-on-bg">
          Merci {commande.prenom}{" "}
          <CoeurTrait className="inline size-7 align-[-3px] text-[var(--sl-rose-ancien)]" />
        </h1>
        <p className="max-w-sm text-on-bg-muted">
          Gardez cette page : elle affiche l’état de votre commande.
        </p>
        <Badge ton={statut.ton} className="text-sm">
          {statut.libelle}
        </Badge>
      </section>

      <div className="relative mx-auto w-full max-w-md">
        <Ticket>
          <div className="flex flex-col items-center gap-0.5 text-center">
            <CroissantTrait className="mb-1 h-7 w-14 opacity-75" />
            <p className="text-[0.95rem] font-bold tracking-[0.06em] uppercase">
              {commande.boutique.nom}
            </p>
            <TicketSeparateur className="my-2 w-full" />
            <p className="text-sm font-bold tracking-[0.22em] uppercase">
              Commande
            </p>
            <p className="text-[1.65rem] leading-tight font-bold tracking-[0.06em] tabular-nums">
              N° {commande.numero}
            </p>
          </div>
          <TicketSeparateur />
          <section
            aria-labelledby="titre-retrait"
            className="flex flex-col gap-1.5"
          >
            <h2
              id="titre-retrait"
              className="flex items-center gap-1.5 font-[family-name:var(--font-courier)] text-sm font-bold tracking-[0.12em] text-[var(--sl-chocolat-profond)] uppercase"
            >
              <CalendarClock aria-hidden className="size-4" />
              Retrait
            </h2>
            <p className="font-sans text-[1.1rem] leading-snug font-extrabold">
              {libelleRetrait(
                commande.retrait_debut,
                commande.retrait_fin,
                commande.boutique.fuseau,
              )}
            </p>
            <p className="flex items-start gap-1.5 text-sm">
              <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                {commande.etablissement.nom}
                {adresse ? ` · ${adresse}` : ""}
              </span>
            </p>
          </section>
          <TicketSeparateur />
          <section aria-labelledby="titre-recapitulatif">
            <h2 id="titre-recapitulatif" className="sr-only">
              Récapitulatif
            </h2>
            <p
              aria-hidden
              className="grid grid-cols-[1fr_2.5rem_4.5rem] text-xs font-bold tracking-[0.1em] uppercase"
            >
              <span>Produit</span>
              <span className="text-center">Qté</span>
              <span className="text-right">Prix</span>
            </p>
            <ul className="mt-1 flex flex-col">
              {commande.lignes.map((ligne, rang) => (
                <li
                  key={`${ligne.nom}-${rang}`}
                  className="grid grid-cols-[1fr_2.5rem_4.5rem] items-start py-1.5"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="font-bold">{ligne.nom}</span>
                    {ligne.options.map((option) => (
                      <span key={option.option} className="text-sm">
                        {option.option} :{" "}
                        {option.texte
                          ? `« ${option.texte} »`
                          : (option.valeurs ?? [])
                              .map((valeur) => valeur.libelle)
                              .join(", ")}
                      </span>
                    ))}
                  </span>
                  <span className="text-center tabular-nums">
                    <span className="sr-only">Quantité </span>×{ligne.quantite}
                  </span>
                  <span className="text-right font-bold tabular-nums">
                    {formaterPrix(ligne.total)}
                  </span>
                </li>
              ))}
            </ul>
            <TicketSeparateur />
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-lg font-bold tracking-[0.12em] uppercase">
                Total
              </span>
              <span className="text-2xl font-bold tabular-nums">
                {formaterPrix(commande.total_centimes)}
              </span>
            </p>
            <p className="text-sm">Paiement : au retrait, en boutique.</p>
          </section>
          <div aria-hidden className="mt-4 flex items-end justify-between">
            <span className="sl-note -rotate-6 text-[1.45rem] text-[var(--sl-rose-encre)]">
              Merci et à bientôt !
            </span>
            <CroissantTrait className="h-9 w-16 opacity-60" />
          </div>
        </Ticket>
        <Sticker
          decoration="fraise"
          taille={46}
          inclinaison={12}
          className="absolute -top-4 -right-2"
        />
      </div>

      <div className="flex flex-col items-center gap-2">
        {commande.boutique.telephone ? (
          <Button asChild variante="secondaire">
            <a href={`tel:${commande.boutique.telephone}`}>
              <Phone aria-hidden className="size-4" />
              Un imprévu ? Appeler la boutique
            </a>
          </Button>
        ) : null}
        <Button asChild variante="fantome" className="text-on-bg">
          <Link href={`/${boutique.slug}`}>Retour à la boutique</Link>
        </Button>
      </div>
    </CadreBoutique>
  );
}

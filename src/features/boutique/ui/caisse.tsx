"use client";

import {
  CalendarDays,
  ChevronDown,
  CircleAlert,
  Plus,
  Tag,
  Trash2,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  CroissantTrait,
  Ticket,
  TicketSeparateur,
} from "@/components/brand/scrap";
import { Sticker } from "@/components/brand/sticker";
import { Champ } from "@/components/formulaires/champ";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/input";
import { Quantite } from "@/components/ui/quantite";
import { Skeleton } from "@/components/ui/skeleton";
import type { OffreVitrine } from "@/features/boutique/offres";
import type { ProduitVitrine } from "@/features/boutique/types";
import { libelleFenetre } from "@/features/campagnes/affichage";
import { formaterPrix } from "@/features/catalogue/prix";
import { passerCommande, type EtatCommande } from "@/features/commande/actions";
import {
  creneauxDansFenetre,
  type JourCreneaux,
} from "@/features/commande/creneaux";
import {
  calculerPanier,
  changerQuantite,
  MAX_QUANTITE,
} from "@/features/commande/panier";
import { useOffre } from "@/features/commande/use-offre";
import { usePanier } from "@/features/commande/use-panier";
import { cn } from "@/lib/cn";

const ETAT_INITIAL: EtatCommande = { statut: "inactif" };
const CODES_CRENEAU = new Set(["creneau_complet", "creneau_invalide"]);
const CODES_OFFRE = new Set([
  "offre_inactive",
  "offre_indisponible",
  "offre_epuisee",
  "offre_deja_utilisee",
]);

function TitreEtape({
  icone,
  id,
  children,
}: {
  icone: ReactNode;
  id: string;
  children: ReactNode;
}) {
  return (
    <h2
      id={id}
      className="flex items-center gap-2.5 text-[length:var(--text-h3)] text-heading"
    >
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-badge text-heading [&_svg]:size-[1.15rem]"
      >
        {icone}
      </span>
      {children}
    </h2>
  );
}

export function Caisse({
  businessId,
  slug,
  produits,
  jours,
  conditions,
  nomBoutique,
  offres,
  fuseau,
}: {
  businessId: string;
  slug: string;
  produits: ProduitVitrine[];
  jours: JourCreneaux[];
  conditions: string | null;
  nomBoutique: string;
  offres: OffreVitrine[];
  fuseau: string;
}) {
  const router = useRouter();
  const { lignes, charge, modifier } = usePanier(businessId);
  const { offreId, oublier } = useOffre(businessId);
  const offre = offres.find((candidate) => candidate.id === offreId) ?? null;
  const offreOuverte = offre && offre.placesRestantes !== 0 ? offre : null;
  const index = useMemo(
    () => new Map(produits.map((produit) => [produit.id, produit])),
    [produits],
  );
  const articlesOffre = offreOuverte
    ? new Map(offreOuverte.articles.map((article) => [article.produitId, article]))
    : null;
  const panier = calculerPanier(index, lignes, articlesOffre);
  const avecOffre = offreOuverte !== null && panier.lignes.some((ligne) => ligne.enOffre);
  const joursAffiches =
    avecOffre && offreOuverte
      ? creneauxDansFenetre(jours, offreOuverte.retraitDebut, offreOuverte.retraitFin)
      : jours;
  const [etat, envoyer, enCours] = useActionState(passerCommande, ETAT_INITIAL);
  const [cle] = useState(() => crypto.randomUUID());
  const [jourChoisi, setJourChoisi] = useState(jours[0]?.jour ?? "");
  const [creneau, setCreneau] = useState("");

  const jourActif =
    joursAffiches.find((jour) => jour.jour === jourChoisi) ?? joursAffiches[0];
  const creneauEncoreLa = joursAffiches.some((jour) =>
    jour.creneaux.some((candidat) => candidat.debut === creneau),
  );
  const erreurOffre = Boolean(etat.code && CODES_OFFRE.has(etat.code));

  useEffect(() => {
    if (etat.code && (CODES_CRENEAU.has(etat.code) || CODES_OFFRE.has(etat.code))) {
      router.refresh();
    }
  }, [etat, router]);

  // Offre retenue mais terminée ou clôturée depuis : on l’oublie sans bruit.
  useEffect(() => {
    if (charge && offreId && !offre) oublier();
  }, [charge, offreId, offre, oublier]);

  if (!charge) return <Skeleton className="h-96 w-full" />;

  if (panier.nombre === 0) {
    return (
      <div className="sl-carte flex flex-col items-center gap-3 px-5 py-8 text-center">
        <Sticker objet="sac_kraft" taille={96} inclinaison={-6} />
        <p className="font-display text-2xl font-bold text-heading">
          Votre panier est vide
        </p>
        <p className="text-text-muted">
          Choisissez vos douceurs, elles vous attendront ici.
        </p>
        <Button asChild className="mt-1">
          <Link href={`/${slug}`}>Voir les produits</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={envoyer} className="flex flex-col gap-6">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="cle" value={cle} />
      <input type="hidden" name="panier" value={JSON.stringify(lignes)} />
      <input type="hidden" name="campagne" value={avecOffre && offreOuverte ? offreOuverte.id : ""} />

      {offre ? (
        <section
          aria-label="Offre"
          className="sl-carte flex flex-col gap-2 border-[color-mix(in_srgb,var(--sl-butter-cream)_70%,var(--heading))] bg-[color-mix(in_srgb,var(--sl-butter-cream)_45%,var(--surface))] p-4"
        >
          <p className="flex items-center gap-2 font-bold text-heading">
            <Tag aria-hidden className="size-4 shrink-0" />
            {offre.nom}
          </p>
          {!offreOuverte ? (
            <p className="text-sm text-text">
              Toutes les places de l’offre sont prises. Vos produits sont au prix habituel.
            </p>
          ) : avecOffre ? (
            <p className="text-sm text-text">
              Prix de l’offre appliqué. {libelleFenetre({ intent: offre.intention, pickup_starts_at: offre.retraitDebut, pickup_ends_at: offre.retraitFin }, fuseau)}.
            </p>
          ) : (
            <p className="text-sm text-text">
              Aucun produit de votre panier n’est concerné.{" "}
              <Link href={`/${slug}/offre/${offre.slug}`} className="font-bold underline underline-offset-4">
                Voir l’offre
              </Link>
            </p>
          )}
          <Button variante="fantome" taille="sm" className="self-start px-2 text-heading" onClick={oublier}>
            {avecOffre ? "Retirer l’offre" : "Fermer"}
          </Button>
        </section>
      ) : null}

      <section aria-labelledby="titre-panier" className="flex flex-col gap-2">
        <Ticket className="relative">
          <div className="flex flex-col items-center gap-0.5 text-center">
            <CroissantTrait className="mb-1 h-7 w-14 opacity-75" />
            <p className="text-[0.95rem] font-bold tracking-[0.06em] uppercase">
              {nomBoutique}
            </p>
            <h2
              id="titre-panier"
              className="font-[family-name:var(--font-courier)] text-sm font-bold tracking-[0.22em] text-[var(--sl-chocolat-profond)] uppercase"
            >
              Votre panier
            </h2>
          </div>
          <TicketSeparateur />
          <p
            aria-hidden
            className="flex justify-between text-xs font-bold tracking-[0.1em] uppercase"
          >
            <span>Produit</span>
            <span>Prix</span>
          </p>
          <ul className="flex flex-col">
            {panier.lignes.map(
              ({ ligne, produit, unitaire, habituel, enOffre, total, resume, probleme }) => (
                <li
                  key={ligne.cle}
                  className="flex flex-col gap-1.5 border-b border-dotted border-[color-mix(in_srgb,var(--sl-chocolat)_35%,transparent)] py-3 last:border-b-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col">
                      <span className="font-bold">
                        <span className="tabular-nums">{ligne.quantite}</span> ×{" "}
                        {produit?.nom ?? "Produit retiré"}
                      </span>
                      {resume.map((texte) => (
                        <span key={texte} className="text-sm">
                          {texte}
                        </span>
                      ))}
                      {!probleme ? (
                        <span className="text-sm tabular-nums">
                          {formaterPrix(unitaire)} l’unité
                          {enOffre && unitaire < habituel ? (
                            <>
                              {" "}
                              au lieu de <s>{formaterPrix(habituel)}</s>
                            </>
                          ) : null}
                        </span>
                      ) : null}
                    </div>
                    <span className="font-bold tabular-nums">
                      {probleme ? "—" : formaterPrix(total)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-sans">
                    <Quantite
                      valeur={ligne.quantite}
                      max={MAX_QUANTITE}
                      nomArticle={produit?.nom ?? "article"}
                      onChange={(quantite) =>
                        modifier((actuelles) =>
                          changerQuantite(actuelles, ligne.cle, quantite),
                        )
                      }
                    />
                    <Button
                      variante="fantome"
                      taille="sm"
                      className="ml-auto"
                      aria-label={`Retirer ${produit?.nom ?? "cet article"} du panier`}
                      onClick={() =>
                        modifier((actuelles) =>
                          changerQuantite(actuelles, ligne.cle, 0),
                        )
                      }
                    >
                      <Trash2 aria-hidden className="size-4" />
                      Retirer
                    </Button>
                  </div>
                  {probleme ? (
                    <p className="flex items-start gap-1.5 font-sans text-sm font-bold text-danger-text">
                      <CircleAlert
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0"
                      />
                      {probleme}
                    </p>
                  ) : null}
                </li>
              ),
            )}
          </ul>
          <TicketSeparateur className="mt-1" />
          <p className="flex items-baseline justify-between gap-3">
            <span className="text-lg font-bold tracking-[0.12em] uppercase">
              Total
            </span>
            <span className="text-2xl font-bold tabular-nums">
              {formaterPrix(panier.total)}
            </span>
          </p>
          <p className="text-sm">À payer au retrait, en boutique.</p>
          <div aria-hidden className="mt-3 flex items-end justify-between">
            <span className="sl-note -rotate-6 text-[1.45rem] text-[var(--sl-rose-encre)]">
              Merci et à bientôt !
            </span>
            <CroissantTrait className="h-9 w-16 opacity-60" />
          </div>
        </Ticket>
        <Link
          href={`/${slug}`}
          className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-bold text-on-bg underline-offset-4 hover:underline"
        >
          <Plus aria-hidden className="size-4" />
          Ajouter d’autres produits
        </Link>
      </section>

      <section
        aria-labelledby="titre-creneau"
        className="sl-carte sl-coupe-main flex flex-col gap-3 p-4 sm:p-5"
      >
        <TitreEtape icone={<CalendarDays />} id="titre-creneau">
          Créneau de retrait
        </TitreEtape>
        {joursAffiches.length === 0 && avecOffre ? (
          <Alert ton="avertissement">
            <p>Aucun créneau n’est libre pendant l’offre.</p>
            <Button variante="secondaire" taille="sm" className="mt-2" onClick={oublier}>
              Commander sans l’offre
            </Button>
          </Alert>
        ) : joursAffiches.length === 0 ? (
          <Alert ton="avertissement">
            Aucun créneau n’est disponible pour le moment. Revenez plus tard ou
            appelez la boutique.
          </Alert>
        ) : (
          <>
            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-5 sm:px-5">
              <div
                className="flex w-max gap-2 py-0.5"
                role="group"
                aria-label="Jour de retrait"
              >
                {joursAffiches.map((jour) => {
                  const actif = jour.jour === jourActif?.jour;
                  return (
                    <button
                      key={jour.jour}
                      type="button"
                      aria-pressed={actif}
                      onClick={() => setJourChoisi(jour.jour)}
                      className={cn(
                        "inline-flex min-h-12 items-center rounded-[10px] border-[1.5px] px-4 text-[0.95rem] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                        actif
                          ? "border-[color-mix(in_srgb,var(--primary)_60%,var(--heading))] bg-primary text-primary-fg shadow-[0_2px_0_color-mix(in_srgb,var(--primary)_55%,var(--heading))]"
                          : "border-border-soft bg-surface-raised bg-[image:var(--sl-tex-ivoire)] bg-[length:480px] text-heading hover:border-border",
                      )}
                    >
                      {jour.libelle}
                    </button>
                  );
                })}
              </div>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-bold text-text-muted">
                Heure de retrait, {jourActif?.libelle}
              </legend>
              <div className="grid grid-cols-3 gap-2 min-[400px]:grid-cols-4 sm:grid-cols-5">
                {jourActif?.creneaux.map((candidat) => (
                  <label
                    key={candidat.debut}
                    className={cn(
                      "flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-[10px] border-[1.5px] px-2 py-1.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                      creneau === candidat.debut
                        ? "border-[color-mix(in_srgb,var(--primary)_60%,var(--heading))] bg-primary text-primary-fg shadow-[0_2px_0_color-mix(in_srgb,var(--primary)_55%,var(--heading))]"
                        : "border-border-soft bg-surface-raised bg-[image:var(--sl-tex-ivoire)] bg-[length:480px] text-heading hover:border-border",
                    )}
                  >
                    <input
                      type="radio"
                      name="creneau"
                      value={candidat.debut}
                      checked={creneau === candidat.debut}
                      onChange={() => setCreneau(candidat.debut)}
                      className="sr-only"
                    />
                    <span className="text-base font-extrabold tabular-nums">
                      {candidat.heure}
                    </span>
                    {candidat.restant !== null && candidat.restant <= 3 ? (
                      <span className="text-[0.78rem] font-bold">
                        {candidat.restant} place
                        {candidat.restant > 1 ? "s" : ""}
                      </span>
                    ) : null}
                  </label>
                ))}
              </div>
            </fieldset>
            {creneau &&
            !creneauEncoreLa &&
            !(etat.code && CODES_CRENEAU.has(etat.code)) ? (
              <Alert ton="avertissement">
                Ce créneau n’est plus disponible. Choisissez-en un autre.
              </Alert>
            ) : null}
          </>
        )}
      </section>

      <section
        aria-labelledby="titre-coordonnees"
        className="sl-carte sl-coupe-main flex flex-col gap-4 p-4 sm:p-5"
      >
        <TitreEtape icone={<UserRound />} id="titre-coordonnees">
          Vos coordonnées
        </TitreEtape>
        <p className="-mt-2 text-sm text-text-muted">
          Pas besoin de compte pour commander.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Champ
            id="client-prenom"
            nom="prenom"
            libelle="Prénom"
            autoComplete="given-name"
            defaultValue={etat.valeurs?.prenom}
            erreur={etat.erreurs?.prenom}
            required
            maxLength={60}
          />
          <Champ
            id="client-nom"
            nom="nom"
            libelle="Nom"
            autoComplete="family-name"
            defaultValue={etat.valeurs?.nom}
            erreur={etat.erreurs?.nom}
            required
            maxLength={60}
          />
          <Champ
            id="client-email"
            nom="email"
            libelle="E-mail"
            type="email"
            autoComplete="email"
            defaultValue={etat.valeurs?.email}
            erreur={etat.erreurs?.email}
            aide="Pour le récapitulatif de votre commande."
            required
          />
          <Champ
            id="client-telephone"
            nom="telephone"
            libelle="Téléphone"
            type="tel"
            autoComplete="tel"
            defaultValue={etat.valeurs?.telephone}
            erreur={etat.erreurs?.telephone}
            aide="La boutique vous appelle en cas d’imprévu."
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="client-commentaire">Commentaire (facultatif)</Label>
          <Textarea
            id="client-commentaire"
            name="commentaire"
            maxLength={500}
            defaultValue={etat.valeurs?.commentaire}
          />
          {etat.erreurs?.commentaire ? (
            <p className="flex items-start gap-1.5 text-sm font-bold text-danger-text">
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {etat.erreurs.commentaire}
            </p>
          ) : null}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        {conditions ? (
          <details className="group sl-carte p-0 text-sm">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 font-bold [&::-webkit-details-marker]:hidden">
              Conditions de la boutique
              <ChevronDown
                aria-hidden
                className="ml-auto size-4 transition-transform group-open:rotate-180"
              />
            </summary>
            <p className="border-t border-dashed border-border px-4 pt-3 pb-4 whitespace-pre-line text-text-muted">
              {conditions}
            </p>
          </details>
        ) : null}
        <label className="flex cursor-pointer items-start gap-3 text-[0.95rem] leading-snug text-on-bg">
          <input
            type="checkbox"
            name="conditions"
            required
            className="mt-0.5 size-5 shrink-0 accent-[var(--on-bg)]"
          />
          <span>
            Je commande pour un retrait sur place et je paierai{" "}
            {formaterPrix(panier.total)} à la boutique, au moment du retrait
            {conditions ? ", selon les conditions ci-dessus" : ""}.
          </span>
        </label>
      </section>

      {etat.statut === "erreur" && etat.message && erreurOffre ? (
        avecOffre ? (
          <Alert ton="erreur" aria-live="polite">
            <p>{etat.message}</p>
            <Button variante="secondaire" taille="sm" className="mt-2" onClick={oublier}>
              Commander sans l’offre
            </Button>
          </Alert>
        ) : null
      ) : etat.statut === "erreur" && etat.message ? (
        <Alert ton="erreur" aria-live="polite">
          {etat.message}
        </Alert>
      ) : null}

      <Button
        type="submit"
        taille="lg"
        className="min-h-14 w-full justify-between text-[1.05rem]"
        disabled={!panier.valide || !creneau || !creneauEncoreLa}
        enCours={enCours}
      >
        <span>{enCours ? "Envoi de la commande…" : "Commander"}</span>
        <span className="tabular-nums">{formaterPrix(panier.total)}</span>
      </Button>
      {!creneau && joursAffiches.length > 0 ? (
        <p className="-mt-3 text-center text-sm text-on-bg-muted">
          Choisissez un créneau pour commander.
        </p>
      ) : null}
    </form>
  );
}

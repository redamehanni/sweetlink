import { ImageResponse } from "next/og";
import { indexerProduits, lireBoutique } from "@/features/boutique/lecture";
import { lireOffre } from "@/features/boutique/offres";
import { GabaritStory } from "@/features/visuels/gabarit";
import { HAUTEUR_VISUEL, LARGEUR_VISUEL, modeleVisuel } from "@/features/visuels/modele";
import { fondPapier, POLICES_VISUEL, stickerPng } from "@/features/visuels/ressources";

function introuvable() {
  return new Response("Visuel indisponible : l’offre n’est pas publiée ou n’est plus ouverte.", {
    status: 404,
    headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
}

function origine(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Story Instagram d’une offre publiée et ouverte. La lecture passe par la clé
 * anonyme : brouillons, offres clôturées, terminées ou archivées n’existent pas ici.
 * `?donnees=1` renvoie les données affichées, pour les vérifier contre la base.
 */
export async function GET(request: Request, { params }: RouteContext<"/[slug]/offre/[offre]/visuel">) {
  const { slug, offre: slugOffre } = await params;
  const boutique = await lireBoutique(slug);
  if (!boutique) return introuvable();
  const offre = await lireOffre(boutique.id, slugOffre.toLowerCase());
  if (!offre || offre.placesRestantes === 0) return introuvable();

  const modele = modeleVisuel(
    {
      slug: offre.slug,
      nom: offre.nom,
      intention: offre.intention,
      retraitDebut: offre.retraitDebut,
      retraitFin: offre.retraitFin,
      placesLimite: offre.placesLimite,
      articles: offre.articles,
    },
    {
      slug: boutique.slug,
      nom: boutique.nom,
      fuseau: boutique.fuseau,
      ville: boutique.magasin?.ville ?? null,
      produits: indexerProduits(boutique),
    },
    origine(),
  );
  if (modele.articles.length === 0) return introuvable();

  if (new URL(request.url).searchParams.get("donnees") === "1") {
    return Response.json(modele, { headers: { "Cache-Control": "no-store" } });
  }

  const [fond, stickers] = await Promise.all([
    fondPapier(),
    Promise.all(modele.articles.map(async (article) => [article.sticker, await stickerPng(article.sticker)] as const)),
  ]);

  return new ImageResponse(<GabaritStory modele={modele} images={{ fond, stickers: new Map(stickers) }} />, {
    width: LARGEUR_VISUEL,
    height: HAUTEUR_VISUEL,
    fonts: [...POLICES_VISUEL],
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `inline; filename="${boutique.slug}-${offre.slug}.png"`,
    },
  });
}

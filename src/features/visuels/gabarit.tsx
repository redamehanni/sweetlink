import type { Intention } from "@/features/campagnes/intentions";
import { HAUTEUR_VISUEL, LARGEUR_VISUEL, type ModeleVisuel } from "./modele";

// Satori : flexbox et styles en ligne uniquement, chaque bloc à plusieurs enfants en `display: flex`.

const COULEURS = {
  creme: "#fff9f1",
  papierBlanc: "#fffcf7",
  kraft: "#d8b596",
  rosePoudre: "#e6a8b4",
  roseAncien: "#c97c6c",
  roseEncre: "#a85a4c",
  vanille: "#f2d7a6",
  sauge: "#c7d8c3",
  chocolat: "#654638",
  chocolatProfond: "#4a3229",
  encreDouce: "#735342",
};

const ACCENTS: Record<Intention, { ruban: string; pastille: string; texte: string }> = {
  unsold: { ruban: COULEURS.vanille, pastille: COULEURS.roseEncre, texte: COULEURS.papierBlanc },
  happy_hour: { ruban: COULEURS.rosePoudre, pastille: COULEURS.chocolat, texte: COULEURS.papierBlanc },
  first_buyers: { ruban: COULEURS.sauge, pastille: COULEURS.roseEncre, texte: COULEURS.papierBlanc },
};

export type ImagesVisuel = { fond: string; stickers: Map<string, string> };

function Ruban({ couleur, style }: { couleur: string; style: Record<string, string | number> }) {
  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        width: 260,
        height: 64,
        backgroundColor: couleur,
        opacity: 0.88,
        ...style,
      }}
    />
  );
}

const TAILLES = {
  grande: { largeur: 640, image: 380, nom: 58, prix: 84, habituel: 44, marge: "40px 36px 44px" },
  moyenne: { largeur: 430, image: 250, nom: 46, prix: 64, habituel: 36, marge: "28px 24px 32px" },
  petite: { largeur: 430, image: 150, nom: 38, prix: 52, habituel: 32, marge: "20px 22px 24px" },
};

type Taille = keyof typeof TAILLES;

function Carte({
  article,
  sticker,
  taille,
  inclinaison,
}: {
  article: ModeleVisuel["articles"][number];
  sticker: string | undefined;
  taille: Taille;
  inclinaison: number;
}) {
  const t = TAILLES[taille];
  const image = t.image;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: t.largeur,
        padding: t.marge,
        backgroundColor: COULEURS.papierBlanc,
        borderRadius: 36,
        boxShadow: "0 14px 0 rgba(101, 70, 56, 0.14)",
        transform: `rotate(${inclinaison}deg)`,
      }}
    >
      {sticker ? (
        // eslint-disable-next-line @next/next/no-img-element -- rendu Satori, pas de next/image.
        <img src={sticker} width={image} height={image} style={{ objectFit: "contain" }} alt="" />
      ) : (
        <div style={{ display: "flex", width: image, height: image }} />
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          textAlign: "center",
          marginTop: 12,
          fontFamily: "Playfair",
          fontSize: t.nom,
          lineHeight: 1.08,
          color: COULEURS.chocolatProfond,
          maxHeight: Math.ceil(t.nom * 1.08 * 2) + 4,
          overflow: "hidden",
        }}
      >
        {article.nom}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 18, marginTop: 8 }}>
        <span style={{ fontFamily: "Nunito", fontWeight: 900, fontSize: t.prix, color: COULEURS.roseEncre }}>
          {article.prix}
        </span>
        <span
          style={{
            fontFamily: "Nunito",
            fontWeight: 700,
            fontSize: t.habituel,
            color: COULEURS.encreDouce,
            textDecoration: "line-through",
          }}
        >
          {article.prixHabituel}
        </span>
      </div>
    </div>
  );
}

/** Story 1080×1920. Les 200 px du haut et du bas restent libres pour l’interface d’Instagram. */
export function GabaritStory({ modele, images }: { modele: ModeleVisuel; images: ImagesVisuel }) {
  const accent = ACCENTS[modele.intention];
  const taille: Taille =
    modele.articles.length === 1 ? "grande" : modele.articles.length === 2 ? "moyenne" : "petite";
  const sousTitre = modele.nom.trim().toLowerCase() === modele.titre.toLowerCase() ? modele.accroche : modele.nom;

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        width: LARGEUR_VISUEL,
        height: HAUTEUR_VISUEL,
        padding: "210px 72px 0",
        backgroundColor: COULEURS.creme,
        fontFamily: "Nunito",
        color: COULEURS.chocolat,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- rendu Satori, pas de next/image. */}
      <img
        src={images.fond}
        width={LARGEUR_VISUEL}
        height={HAUTEUR_VISUEL}
        style={{ position: "absolute", top: 0, left: 0 }}
        alt=""
      />

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <span
          style={{
            fontFamily: "Nunito",
            fontWeight: 900,
            fontSize: 34,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: COULEURS.chocolat,
          }}
        >
          {modele.boutique}
        </span>
        {modele.ville ? (
          <span style={{ fontFamily: "Nunito", fontWeight: 700, fontSize: 30, color: COULEURS.encreDouce }}>
            · {modele.ville}
          </span>
        ) : null}
      </div>

      <div style={{ position: "relative", display: "flex", flexDirection: "column", marginTop: 40 }}>
        <Ruban couleur={accent.ruban} style={{ top: -26, left: -30, transform: "rotate(-5deg)" }} />
        <div
          style={{
            display: "flex",
            fontFamily: "Playfair",
            fontStyle: "italic",
            fontSize: modele.titre.length > 16 ? 112 : 140,
            lineHeight: 1,
            color: COULEURS.chocolatProfond,
            maxWidth: modele.reduction ? 700 : 936,
          }}
        >
          {modele.titre}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 18,
            fontFamily: "Caveat",
            fontSize: 64,
            lineHeight: 1.05,
            color: COULEURS.roseEncre,
            maxWidth: 720,
            maxHeight: 140,
            overflow: "hidden",
          }}
        >
          {sousTitre}
        </div>
        {modele.reduction ? (
          <div
            style={{
              position: "absolute",
              top: -10,
              right: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: 230,
              height: 230,
              borderRadius: 115,
              backgroundColor: accent.pastille,
              color: accent.texte,
              fontFamily: "Nunito",
              fontWeight: 900,
              transform: "rotate(10deg)",
              border: `8px dashed ${COULEURS.papierBlanc}`,
            }}
          >
            {modele.reduction.jusqua ? <span style={{ fontSize: 32, fontWeight: 700 }}>jusqu’à</span> : null}
            <span style={{ fontSize: 66, lineHeight: 1, whiteSpace: "nowrap" }}>
              {`-${modele.reduction.pourcentage}\u00a0%`}
            </span>
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          justifyContent: "center",
          padding: "40px 0",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 36 }}>
          {modele.articles.map((article, rang) => (
            <Carte
              key={`${article.nom}-${rang}`}
              article={article}
              sticker={images.stickers.get(article.sticker)}
              taille={taille}
              inclinaison={rang % 2 === 0 ? -2 : 2}
            />
          ))}
        </div>
        {modele.autres > 0 ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: 26,
              fontFamily: "Caveat",
              fontSize: 54,
              color: COULEURS.roseEncre,
            }}
          >
            {`+ ${modele.autres} autre${modele.autres > 1 ? "s" : ""} produit${modele.autres > 1 ? "s" : ""} en offre`}
          </div>
        ) : null}
      </div>

      <div
        style={{
          position: "relative",
          marginBottom: 200,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
          padding: "34px 40px 38px",
          backgroundColor: COULEURS.papierBlanc,
          borderRadius: 28,
          borderTop: `6px dashed ${COULEURS.kraft}`,
          boxShadow: "0 10px 0 rgba(101, 70, 56, 0.12)",
        }}
      >
        <Ruban couleur={accent.ruban} style={{ top: -36, right: 80, width: 200, height: 56, transform: "rotate(4deg)" }} />
        <span style={{ fontFamily: "Nunito", fontWeight: 900, fontSize: 42, color: COULEURS.chocolat, textAlign: "center" }}>
          {modele.retrait}
        </span>
        <span style={{ fontFamily: "Playfair", fontSize: 54, color: COULEURS.chocolatProfond }}>
          Commandez via le lien en bio
        </span>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginTop: 4,
            fontFamily: "Nunito",
            fontWeight: 700,
            fontSize: 30,
            lineHeight: 1.25,
            color: COULEURS.encreDouce,
          }}
        >
          <span>{modele.lien.boutique}</span>
          <span>{modele.lien.offre}</span>
        </div>
      </div>
    </div>
  );
}

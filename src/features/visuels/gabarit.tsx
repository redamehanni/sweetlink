import { HAUTEUR_VISUEL, LARGEUR_VISUEL, type ModeleVisuel } from "./modele";

// Satori : flexbox et styles en ligne uniquement, chaque bloc à plusieurs enfants en `display: flex`.

const COULEURS = {
  ivoire: "#f6f1ea",
  blanc: "#fffdf9",
  pierre: "#ddd2c4",
  encre: "#2a1c16",
  encreDouce: "#6b5a4f",
  ivoireDoux: "#cfc3b6",
  bordeaux: "#6e2433",
};

export type ImagesVisuel = { stickers: Map<string, string> };

const TAILLES = {
  grande: { largeur: 680, image: 420, nom: 64, prix: 52, habituel: 38, marge: "36px 40px 40px" },
  moyenne: { largeur: 450, image: 270, nom: 50, prix: 44, habituel: 32, marge: "24px 26px 30px" },
  petite: { largeur: 450, image: 160, nom: 42, prix: 38, habituel: 28, marge: "18px 22px 24px" },
};

type Taille = keyof typeof TAILLES;

function Carte({
  article,
  sticker,
  taille,
}: {
  article: ModeleVisuel["articles"][number];
  sticker: string | undefined;
  taille: Taille;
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
        backgroundColor: COULEURS.blanc,
        border: `2px solid ${COULEURS.pierre}`,
        borderRadius: 8,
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
          marginTop: 14,
          fontFamily: "Serif",
          fontSize: t.nom,
          lineHeight: 1.02,
          color: COULEURS.encre,
          maxHeight: Math.ceil(t.nom * 1.02 * 2) + 4,
          overflow: "hidden",
        }}
      >
        {article.nom}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: 10 }}>
        <span style={{ fontFamily: "Sans", fontWeight: 600, fontSize: t.prix, color: COULEURS.encre }}>
          {article.prix}
        </span>
        <span
          style={{
            fontFamily: "Sans",
            fontWeight: 500,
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
  const taille: Taille =
    modele.articles.length === 1 ? "grande" : modele.articles.length === 2 ? "moyenne" : "petite";
  const sousTitre = modele.nom.trim().toLowerCase() === modele.titre.toLowerCase() ? modele.accroche : modele.nom;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: LARGEUR_VISUEL,
        height: HAUTEUR_VISUEL,
        padding: "210px 72px 0",
        backgroundColor: COULEURS.ivoire,
        fontFamily: "Sans",
        color: COULEURS.encre,
      }}
    >
      <div
        style={{
          display: "flex",
          paddingBottom: 26,
          borderBottom: `2px solid ${COULEURS.pierre}`,
          fontFamily: "Sans",
          fontWeight: 600,
          fontSize: 28,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: COULEURS.encreDouce,
        }}
      >
        {modele.ville ? `${modele.boutique} · ${modele.ville}` : modele.boutique}
      </div>

      <div style={{ display: "flex", flexDirection: "column", marginTop: 52 }}>
        <div
          style={{
            display: "flex",
            fontFamily: "Serif",
            fontSize: modele.titre.length > 16 ? 124 : 156,
            lineHeight: 0.96,
            letterSpacing: -2,
            color: COULEURS.encre,
          }}
        >
          {modele.titre}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 20,
            fontFamily: "Serif",
            fontStyle: "italic",
            fontSize: 58,
            lineHeight: 1.08,
            color: COULEURS.bordeaux,
            maxWidth: 900,
            maxHeight: 130,
            overflow: "hidden",
          }}
        >
          {sousTitre}
        </div>
        {modele.reduction ? (
          <div style={{ display: "flex", marginTop: 32 }}>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 14,
                padding: "14px 26px 16px",
                borderRadius: 6,
                backgroundColor: COULEURS.bordeaux,
                color: COULEURS.ivoire,
              }}
            >
              {modele.reduction.jusqua ? (
                <span style={{ fontFamily: "Sans", fontWeight: 500, fontSize: 32 }}>jusqu’à</span>
              ) : null}
              <span style={{ fontFamily: "Sans", fontWeight: 600, fontSize: 56, lineHeight: 1, whiteSpace: "nowrap" }}>
                {`-${modele.reduction.pourcentage}\u00a0%`}
              </span>
            </div>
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
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 32 }}>
          {modele.articles.map((article, rang) => (
            <Carte
              key={`${article.nom}-${rang}`}
              article={article}
              sticker={images.stickers.get(article.sticker)}
              taille={taille}
            />
          ))}
        </div>
        {modele.autres > 0 ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: 26,
              fontFamily: "Serif",
              fontStyle: "italic",
              fontSize: 48,
              color: COULEURS.encreDouce,
            }}
          >
            {`+ ${modele.autres} autre${modele.autres > 1 ? "s" : ""} produit${modele.autres > 1 ? "s" : ""} en offre`}
          </div>
        ) : null}
      </div>

      <div
        style={{
          marginBottom: 200,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          padding: "40px 44px 44px",
          backgroundColor: COULEURS.encre,
          borderRadius: 8,
          color: COULEURS.ivoire,
        }}
      >
        <span
          style={{
            fontFamily: "Sans",
            fontWeight: 600,
            fontSize: 30,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: COULEURS.ivoireDoux,
            textAlign: "center",
          }}
        >
          {modele.retrait}
        </span>
        <span style={{ fontFamily: "Serif", fontSize: 72, lineHeight: 1.05, color: COULEURS.ivoire }}>
          Commandez via le lien en bio
        </span>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginTop: 6,
            fontFamily: "Sans",
            fontWeight: 500,
            fontSize: 28,
            lineHeight: 1.3,
            color: COULEURS.ivoireDoux,
          }}
        >
          <span>{modele.lien.boutique}</span>
          <span>{modele.lien.offre}</span>
        </div>
      </div>
    </div>
  );
}

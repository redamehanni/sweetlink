"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useActionState } from "react";
import { BoutonEnvoi } from "@/components/formulaires/bouton-envoi";
import { Champ } from "@/components/formulaires/champ";
import { MessageFormulaire } from "@/components/formulaires/message";
import { Button } from "@/components/ui/button";
import { Label, Select, Textarea } from "@/components/ui/input";
import {
  CATEGORIES_ILLUSTRATION,
  listerIllustrations,
} from "@/illustrations/registry";
import {
  ajouterValeur,
  choisirPhotoPrincipale,
  creerCategorie,
  creerOption,
  creerProduit,
  deplacerElement,
  enregistrerProduit,
  importerCatalogue,
  supprimerCategorie,
  supprimerOption,
  supprimerPhoto,
  supprimerProduit,
  supprimerValeur,
  televerserLogo,
  televerserPhoto,
  terminerEtapeCatalogue,
} from "@/features/catalogue/actions";
import {
  ALLERGENES,
  LIBELLES_ALLERGENES,
  LIBELLES_MODE,
  LIBELLES_OPTION,
  LIBELLES_SORTE,
  LIBELLES_STATUT,
  MODES_IMAGE,
  SORTES,
  STATUTS,
  TYPES_OPTION,
  type ModeImage,
  type StatutProduit,
} from "@/features/catalogue/constantes";
import { saisirPrix } from "@/features/catalogue/prix";
import { ETAT_INITIAL, type EtatFormulaire } from "@/lib/formulaire";

function listeIllustrations() {
  return Object.entries(CATEGORIES_ILLUSTRATION).map(([cle, categorie]) => ({
    label: categorie.label,
    illustrations: listerIllustrations().filter(
      (illustration) => illustration.categorie === cle,
    ),
  }));
}

function OptionsIllustrations({ avecVide = false }: { avecVide?: boolean }) {
  return (
    <>
      {avecVide ? <option value="">Illustration de la catégorie</option> : null}
      {listeIllustrations().map((groupe) => (
        <optgroup key={groupe.label} label={groupe.label}>
          {groupe.illustrations.map((illustration) => (
            <option key={illustration.id} value={illustration.id}>
              {illustration.label}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

function valeur(etat: EtatFormulaire, champ: string, defaut: string) {
  return etat.valeurs?.[champ] ?? defaut;
}

export function FormulaireImport({ dejaImporte }: { dejaImporte: boolean }) {
  const [etat, envoyer, enCours] = useActionState(
    importerCatalogue,
    ETAT_INITIAL,
  );
  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <BoutonEnvoi enCours={enCours} libelleEnCours="Import…">
        {dejaImporte
          ? "Vérifier le catalogue d'exemple"
          : "Importer le catalogue d'exemple"}
      </BoutonEnvoi>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function FormulaireTerminerEtape() {
  const [etat, envoyer, enCours] = useActionState(
    terminerEtapeCatalogue,
    ETAT_INITIAL,
  );
  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <BoutonEnvoi enCours={enCours} libelleEnCours="Enregistrement…">
        Continuer : horaires de retrait
      </BoutonEnvoi>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function FormulaireCategorie() {
  const [etat, envoyer, enCours] = useActionState(creerCategorie, ETAT_INITIAL);
  return (
    <form action={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Champ
        id="categorie-nom"
        nom="nom"
        libelle="Nom de la catégorie"
        defaultValue={valeur(etat, "nom", "")}
        erreur={etat.erreurs?.nom}
        required
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="sorte-categorie">Type</Label>
        <Select
          id="sorte-categorie"
          name="sorte"
          defaultValue={valeur(etat, "sorte", "standard")}
        >
          {SORTES.map((sorte) => (
            <option key={sorte} value={sorte}>
              {LIBELLES_SORTE[sorte]}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor="illustration-categorie">Illustration</Label>
        <Select
          id="illustration-categorie"
          name="illustration"
          defaultValue={valeur(etat, "illustration", "")}
        >
          <OptionsIllustrations avecVide />
        </Select>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          name="visible"
          defaultChecked
          className="size-4"
        />
        Visible dans la boutique
      </label>
      <div className="sm:col-span-2">
        <BoutonEnvoi enCours={enCours}>Ajouter la catégorie</BoutonEnvoi>
      </div>
      <div className="sm:col-span-2">
        <MessageFormulaire etat={etat} />
      </div>
    </form>
  );
}

export function FormulaireNouveauProduit({
  categories,
}: {
  categories: { id: string; name: string }[];
}) {
  const [etat, envoyer, enCours] = useActionState(creerProduit, ETAT_INITIAL);
  return (
    <form action={envoyer} className="grid gap-4 sm:grid-cols-2">
      <Champ
        id="nouveau-produit-nom"
        nom="nom"
        libelle="Nom du produit"
        defaultValue={valeur(etat, "nom", "")}
        erreur={etat.erreurs?.nom}
        required
      />
      <Champ
        id="nouveau-produit-prix"
        nom="prix"
        libelle="Prix TTC (€)"
        inputMode="decimal"
        defaultValue={valeur(etat, "prix", "")}
        erreur={etat.erreurs?.prix}
        aide="Exemple : 1,30"
        required
      />
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor="categorie-produit">Catégorie</Label>
        <Select
          id="categorie-produit"
          name="categorieId"
          defaultValue={valeur(etat, "categorieId", categories[0]?.id)}
          required
        >
          {categories.map((categorie) => (
            <option key={categorie.id} value={categorie.id}>
              {categorie.name}
            </option>
          ))}
        </Select>
        {etat.erreurs?.categorieId ? (
          <p className="text-sm font-medium text-danger-text">
            {etat.erreurs.categorieId}
          </p>
        ) : null}
      </div>
      <div className="sm:col-span-2">
        <BoutonEnvoi enCours={enCours}>Créer le produit</BoutonEnvoi>
      </div>
      <div className="sm:col-span-2">
        <MessageFormulaire etat={etat} />
      </div>
    </form>
  );
}

export function FormulaireOrdre({
  id,
  cible,
  categorieId,
  nom,
}: {
  id: string;
  cible: "categorie" | "produit";
  categorieId?: string;
  nom: string;
}) {
  const [etat, envoyer, enCours] = useActionState(
    deplacerElement,
    ETAT_INITIAL,
  );
  return (
    <form action={envoyer} className="flex flex-wrap items-center gap-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="cible" value={cible} />
      {categorieId ? (
        <input type="hidden" name="categorieId" value={categorieId} />
      ) : null}
      <Button
        type="submit"
        name="sens"
        value="monter"
        variante="secondaire"
        taille="sm"
        disabled={enCours}
        aria-label={`Monter ${nom}`}
        title="Monter"
        className="w-11 px-0"
      >
        <ArrowUp aria-hidden className="size-4" />
      </Button>
      <Button
        type="submit"
        name="sens"
        value="descendre"
        variante="secondaire"
        taille="sm"
        disabled={enCours}
        aria-label={`Descendre ${nom}`}
        title="Descendre"
        className="w-11 px-0"
      >
        <ArrowDown aria-hidden className="size-4" />
      </Button>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function FormulaireSuppression({
  action,
  id,
  produitId,
  libelle,
  nomChamp = "id",
}: {
  action: typeof supprimerCategorie;
  id: string;
  produitId?: string;
  libelle: string;
  nomChamp?: string;
}) {
  const [etat, envoyer, enCours] = useActionState(action, ETAT_INITIAL);
  return (
    <form action={envoyer}>
      <input type="hidden" name={nomChamp} value={id} />
      {produitId ? (
        <input type="hidden" name="produitId" value={produitId} />
      ) : null}
      <Button type="submit" variante="fantome" taille="sm" disabled={enCours}>
        {enCours ? "Retrait…" : libelle}
      </Button>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function FormulaireProduit({
  produit,
  categories,
}: {
  produit: {
    id: string;
    name: string;
    description: string;
    base_price_cents: number;
    category_id: string;
    status: StatutProduit;
    needs_review: boolean;
    illustration_id: string | null;
    image_mode: ModeImage;
    allergens: string[];
    allergen_note: string | null;
    max_per_order: number | null;
    quota_jour: number | null;
    is_featured: boolean;
  };
  categories: { id: string; name: string }[];
}) {
  const [etat, envoyer, enCours] = useActionState(
    enregistrerProduit,
    ETAT_INITIAL,
  );
  const allergenes = new Set(produit.allergens);

  return (
    <form action={envoyer} className="grid gap-4">
      <input type="hidden" name="id" value={produit.id} />
      <Champ
        id="produit-nom"
        nom="nom"
        libelle="Nom"
        defaultValue={valeur(etat, "nom", produit.name)}
        erreur={etat.erreurs?.nom}
        required
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description-produit">Description</Label>
        <Textarea
          id="description-produit"
          name="description"
          defaultValue={valeur(etat, "description", produit.description)}
          maxLength={1000}
        />
        {etat.erreurs?.description ? (
          <p className="text-sm font-medium text-danger-text">
            {etat.erreurs.description}
          </p>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ
          id="produit-prix"
          nom="prix"
          libelle="Prix TTC (€)"
          inputMode="decimal"
          defaultValue={valeur(
            etat,
            "prix",
            saisirPrix(produit.base_price_cents),
          )}
          erreur={etat.erreurs?.prix}
          required
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="statut-produit">Statut</Label>
          <Select
            id="statut-produit"
            name="statut"
            defaultValue={valeur(etat, "statut", produit.status)}
          >
            {STATUTS.map((statut) => (
              <option key={statut} value={statut}>
                {LIBELLES_STATUT[statut]}
              </option>
            ))}
          </Select>
        </div>
      </div>
      {produit.needs_review ? (
        <label className="flex min-h-11 items-start gap-2 text-sm">
          <input type="checkbox" name="confirmerPrix" className="mt-1 size-4" />
          <span>
            Je confirme ce prix. Il remplace le prix d’exemple et peut être mis
            en ligne.
          </span>
        </label>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="categorie-edition">Catégorie</Label>
        <Select
          id="categorie-edition"
          name="categorieId"
          defaultValue={valeur(etat, "categorieId", produit.category_id)}
        >
          {categories.map((categorie) => (
            <option key={categorie.id} value={categorie.id}>
              {categorie.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="illustration-produit">Illustration</Label>
          <Select
            id="illustration-produit"
            name="illustration"
            defaultValue={valeur(
              etat,
              "illustration",
              produit.illustration_id ?? "",
            )}
          >
            <OptionsIllustrations avecVide />
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mode-produit">Affichage</Label>
          <Select
            id="mode-produit"
            name="modeImage"
            defaultValue={valeur(etat, "modeImage", produit.image_mode)}
          >
            {MODES_IMAGE.map((mode) => (
              <option key={mode} value={mode}>
                {LIBELLES_MODE[mode]}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-heading">Allergènes</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ALLERGENES.map((allergene) => (
            <label
              key={allergene}
              className="flex min-h-11 items-center gap-2 text-sm"
            >
              <input
                type="checkbox"
                name="allergenes"
                value={allergene}
                defaultChecked={allergenes.has(allergene)}
                className="size-4"
              />
              {LIBELLES_ALLERGENES[allergene]}
            </label>
          ))}
        </div>
      </fieldset>
      <Champ
        id="produit-note"
        nom="note"
        libelle="Note sur les allergènes"
        defaultValue={valeur(etat, "note", produit.allergen_note ?? "")}
        erreur={etat.erreurs?.note}
        aide="Précision libre, par exemple traces éventuelles."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ
          id="produit-max"
          nom="maxParCommande"
          libelle="Maximum par commande"
          inputMode="numeric"
          defaultValue={valeur(
            etat,
            "maxParCommande",
            produit.max_per_order ? String(produit.max_per_order) : "",
          )}
          erreur={etat.erreurs?.maxParCommande}
          aide="Laisser vide pour ne pas limiter."
        />
        <Champ
          id="produit-quota"
          nom="quotaJour"
          libelle="Quantité maximale par jour"
          inputMode="numeric"
          defaultValue={valeur(
            etat,
            "quotaJour",
            produit.quota_jour ? String(produit.quota_jour) : "",
          )}
          erreur={etat.erreurs?.quotaJour}
          aide="Laisser vide pour ne pas limiter. Les pièces vendues en offre comptent dans cette quantité."
        />
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="misEnAvant"
            defaultChecked={produit.is_featured}
            className="size-4"
          />
          Mettre en avant
        </label>
      </div>
      <BoutonEnvoi enCours={enCours}>Enregistrer</BoutonEnvoi>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function FormulairePhoto({ produitId }: { produitId: string }) {
  const [etat, envoyer, enCours] = useActionState(
    televerserPhoto,
    ETAT_INITIAL,
  );
  return (
    <form
      action={envoyer}
      encType="multipart/form-data"
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="produitId" value={produitId} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`photo-${produitId}`}>Ajouter une photo</Label>
        <input
          key={etat.essai ?? 0}
          id={`photo-${produitId}`}
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          className="text-sm"
        />
        <p className="text-sm text-text-muted">
          JPEG, PNG ou WebP, 5 Mo maximum.
        </p>
      </div>
      <BoutonEnvoi enCours={enCours} libelleEnCours="Envoi…">
        Envoyer la photo
      </BoutonEnvoi>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function FormulairePhotoActions({
  imageId,
  produitId,
  principale,
}: {
  imageId: string;
  produitId: string;
  principale: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {principale ? null : (
        <FormulaireSuppression
          action={choisirPhotoPrincipale}
          id={imageId}
          produitId={produitId}
          nomChamp="imageId"
          libelle="Principale"
        />
      )}
      <FormulaireSuppression
        action={supprimerPhoto}
        id={imageId}
        produitId={produitId}
        nomChamp="imageId"
        libelle="Retirer"
      />
    </div>
  );
}

export function FormulaireLogo() {
  const [etat, envoyer, enCours] = useActionState(televerserLogo, ETAT_INITIAL);
  return (
    <form
      action={envoyer}
      encType="multipart/form-data"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="logo-boutique">Logo</Label>
        <input
          key={etat.essai ?? 0}
          id="logo-boutique"
          name="logo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          className="text-sm"
        />
        <p className="text-sm text-text-muted">
          JPEG, PNG ou WebP, 5 Mo maximum.
        </p>
      </div>
      <BoutonEnvoi enCours={enCours} libelleEnCours="Envoi…">
        Enregistrer le logo
      </BoutonEnvoi>
      <MessageFormulaire etat={etat} />
    </form>
  );
}

export function FormulaireOption({ produitId }: { produitId: string }) {
  const [etat, envoyer, enCours] = useActionState(creerOption, ETAT_INITIAL);
  return (
    <form action={envoyer} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="produitId" value={produitId} />
      <Champ
        id={`option-nom-${produitId}`}
        nom="nom"
        libelle="Nom du choix"
        defaultValue={valeur(etat, "nom", "")}
        erreur={etat.erreurs?.nom}
        required
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`type-option-${produitId}`}>Type</Label>
        <Select
          id={`type-option-${produitId}`}
          name="type"
          defaultValue={valeur(etat, "type", "single")}
        >
          {TYPES_OPTION.map((type) => (
            <option key={type} value={type}>
              {LIBELLES_OPTION[type]}
            </option>
          ))}
        </Select>
      </div>
      <Champ
        id={`option-longueur-${produitId}`}
        nom="longueur"
        libelle="Longueur max. du texte"
        inputMode="numeric"
        defaultValue={valeur(etat, "longueur", "")}
        erreur={etat.erreurs?.longueur}
        aide="Uniquement pour un texte libre."
      />
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="obligatoire" className="size-4" />
        Obligatoire
      </label>
      <div className="sm:col-span-2">
        <BoutonEnvoi enCours={enCours}>Ajouter le choix</BoutonEnvoi>
      </div>
      <div className="sm:col-span-2">
        <MessageFormulaire etat={etat} />
      </div>
    </form>
  );
}

export function FormulaireValeur({
  optionId,
  produitId,
}: {
  optionId: string;
  produitId: string;
}) {
  const [etat, envoyer, enCours] = useActionState(ajouterValeur, ETAT_INITIAL);
  return (
    <form
      action={envoyer}
      className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end"
    >
      <input type="hidden" name="optionId" value={optionId} />
      <input type="hidden" name="produitId" value={produitId} />
      <Champ
        id={`valeur-libelle-${optionId}`}
        nom="libelle"
        libelle="Valeur"
        defaultValue={valeur(etat, "libelle", "")}
        erreur={etat.erreurs?.libelle}
        required
      />
      <Champ
        id={`valeur-supplement-${optionId}`}
        nom="supplement"
        libelle="Supplément (€)"
        inputMode="decimal"
        defaultValue={valeur(etat, "supplement", "")}
        erreur={etat.erreurs?.supplement}
      />
      <BoutonEnvoi enCours={enCours}>Ajouter</BoutonEnvoi>
      <div className="sm:col-span-3">
        <MessageFormulaire etat={etat} />
      </div>
    </form>
  );
}

export function FormulaireSupprimerOption({
  id,
  produitId,
}: {
  id: string;
  produitId: string;
}) {
  return (
    <FormulaireSuppression
      action={supprimerOption}
      id={id}
      produitId={produitId}
      libelle="Retirer ce choix"
    />
  );
}

export function FormulaireSupprimerValeur({
  id,
  produitId,
}: {
  id: string;
  produitId: string;
}) {
  return (
    <FormulaireSuppression
      action={supprimerValeur}
      id={id}
      produitId={produitId}
      libelle="Retirer"
    />
  );
}

export function FormulaireSupprimerProduit({ id }: { id: string }) {
  return (
    <FormulaireSuppression
      action={supprimerProduit}
      id={id}
      libelle="Supprimer le produit"
    />
  );
}

export function FormulaireSupprimerCategorie({ id }: { id: string }) {
  return (
    <FormulaireSuppression
      action={supprimerCategorie}
      id={id}
      libelle="Retirer"
    />
  );
}

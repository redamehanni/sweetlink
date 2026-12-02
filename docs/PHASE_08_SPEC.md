# Phase 8 — Fondations campagnes : spécification technique

> Statut : **validée le 30/11/2026** (décisions S1 à S10 au §11). Implémentation en cours.
> Références : `docs/VISION.md` (§2 modèle économique, §3 mesure, §4 feuille de route), `docs/ARCHITECTURE.md` (§6.1, §6.2, §6.8), migration `20261129100000_commandes.sql`.

## 1. Objectif et périmètre

Donner à `place_order` la capacité d'appliquer une offre de campagne de façon sûre, et préparer ce dont la phase 9 aura besoin.

| Inclus | Exclu (phase) |
|---|---|
| Évolution de `preorder_*` en tables de campagne | Écrans de création de campagne (9) |
| Fonctions SQL d'enregistrement, publication, clôture, archivage | Page publique de campagne (9) |
| Extension de `place_order` : prix d'offre, limites, fenêtres, attribution par ligne | Carte de suivi (9) |
| Libération des réservations de campagne | Visuels (10) |
| Absence client (`no_show`) dans le tableau de bord | Paiement en ligne, expiration `pending_payment` (11) |
| Quantité maximale par jour dans la fiche produit | Commission, `commission_lines`, toute facturation (13) |
| CI minimale | Acompte, multi-établissements (15, 14) |

Critère de fin : les commandes classiques se comportent exactement comme avant (tests de `05_commandes.sql` et `06_dashboard.sql` verts), et une commande avec campagne respecte prix, limites, stock et fenêtres sous concurrence.

## 2. Constat de départ (vérifié dans le code)

- `preorder_campaigns`, `preorder_campaign_stores`, `preorder_items` existent avec RLS, sans données ni code applicatif.
- `orders.preorder_campaign_id` et `order_items.preorder_item_id` existent, toujours nuls.
- `preorder_items.quantity_reserved` est modifiable par owner/manager (policy `preorder_items_write`).
- `release_order_reservations` libère créneau et quotas journaliers.
- `business_entitlements` expose `preorders` (faux pour Starter, vrai pour Solo, Multi et l'essai).
- Pas de motif d'annulation.
- `product_store_availability.daily_quota` est appliqué par `place_order`, sans écran de réglage.
- Aucune CI.

## 3. Modèle de données

Une migration : `supabase/migrations/20261201100000_campagnes.sql`.

### 3.1 Évolution de `preorder_*` (S1)

Les tables ne contiennent aucune donnée et aucune migration n'a été appliquée hors du poste local. On les renomme et on les adapte : un seul moteur, un seul vocabulaire.

### 3.2 Types

```sql
-- public.campaign_status existe et ne change pas : draft, published, archived
create type public.campaign_intent as enum ('unsold', 'first_buyers', 'happy_hour');
create type public.cancel_reason as enum ('merchant', 'no_show', 'customer', 'payment_expired', 'other');
```

L'état affiché (programmée, en cours, terminée) se **déduit** de `status`, `starts_at`, `ends_at` et `closed_at`. Aucun cron ne change d'état.

### 3.3 `campaigns` (ex-`preorder_campaigns`)

```sql
campaigns (
  id, business_id,
  store_id uuid not null,                 -- un établissement par campagne (S2)
  intent public.campaign_intent not null,
  name, slug, description, illustration_id, cover_path,
  starts_at timestamptz not null,         -- début de la prise de commande
  ends_at timestamptz not null,           -- fin de la prise de commande
  pickup_starts_at timestamptz not null,  -- fenêtre de retrait
  pickup_ends_at timestamptz not null,
  orders_limit integer,                   -- « X prochains acheteurs », null = sans limite
  orders_reserved integer not null default 0,
  deposit_type, deposit_value,            -- conservés pour la V2, 'none' imposé au MVP
  status public.campaign_status not null default 'draft',
  published_at timestamptz,
  closed_at timestamptz,
  created_at, updated_at,
  check (ends_at > starts_at),
  check (pickup_ends_at > pickup_starts_at and pickup_ends_at > starts_at),
  check (orders_limit is null or orders_limit > 0),
  check (orders_reserved >= 0 and (orders_limit is null or orders_reserved <= orders_limit))
)
```

`preorder_campaign_stores` est supprimée. Le contrôle « `first_buyers` exige `orders_limit` » est fait à la publication, pas par une contrainte, pour laisser le brouillon incomplet.

### 3.4 `campaign_items` (ex-`preorder_items`)

```sql
campaign_items (
  id, campaign_id, business_id, product_id,
  price_cents integer not null,           -- prix de l'offre (base, hors suppléments)
  reference_price_cents integer not null, -- prix habituel relu en base à l'enregistrement
  quantity_limit integer,                 -- pièces au prix de l'offre ; null = sans plafond propre
  quantity_reserved integer not null default 0,
  max_per_order smallint,
  unique (campaign_id, product_id),
  check (price_cents >= 0 and price_cents < reference_price_cents),
  check (quantity_limit is null or quantity_limit > 0),
  check (quantity_reserved >= 0 and (quantity_limit is null or quantity_reserved <= quantity_limit))
)
```

### 3.5 Commandes

```sql
alter table orders rename column preorder_campaign_id to campaign_id;
alter table orders add column cancel_reason public.cancel_reason;
alter table orders add constraint orders_cancel_reason
  check (cancel_reason is null or status in ('cancelled', 'refunded'));
create index orders_campaign_idx on orders (campaign_id) where campaign_id is not null;
create index orders_campaign_phone_idx on orders (campaign_id, customer_phone)
  where campaign_id is not null and status <> 'cancelled';

alter table order_items rename column preorder_item_id to campaign_item_id;
alter table order_items add column regular_unit_price_cents integer;  -- prix habituel, options comprises
update order_items set regular_unit_price_cents = unit_price_cents;
alter table order_items alter column regular_unit_price_cents set not null;
alter table order_items add constraint order_items_regular_price
  check (regular_unit_price_cents >= unit_price_cents);
```

La remise d'une ligne vaut `(regular_unit_price_cents − unit_price_cents) × quantity`. Elle est nulle sans campagne.

### 3.6 Droits et RLS

| Table | anon | membre | owner / manager |
|---|---|---|---|
| `campaigns` | lecture si `published`, `closed_at` nul, `ends_at` futur, boutique publique | lecture | écriture **uniquement par fonctions** |
| `campaign_items` | lecture si la campagne est lisible par anon | lecture | écriture **uniquement par fonctions** |

Les droits `insert, update, delete` de `authenticated` sur ces tables sont retirés ; les policies d'écriture sont supprimées. Les compteurs ne sont modifiés que par `place_order` et la libération.

### 3.7 Droit « campagnes » modulaire (S8)

- Nouvelle clé `campaigns` dans `subscription_plans.features` : `false` pour Starter, `true` pour Solo et Multi. L'essai donne les droits Solo.
- `private.droit_campagnes(business) returns boolean` lit la clé du plan effectif (celui renvoyé par `business_entitlements`). Faire évoluer la décision (ouvrir Starter, créer une offre dédiée) = changer une donnée, sans code.
- `business_entitlements` n'est pas modifiée (sa signature est utilisée par l'application).

### 3.8 Fonctions commerçant (`security definer`, owner ou manager, `authenticated`)

| Fonction | Contrat |
|---|---|
| `public.enregistrer_campagne(p jsonb) returns uuid` | Crée ou remplace un **brouillon** et ses articles. Établissement du commerçant ; produits du commerçant et actifs ; `reference_price_cents` relu en base (prix d'établissement inclus) ; prix d'offre inférieur ; fenêtres cohérentes. Refuse si la campagne n'est plus en brouillon (`campagne_figee`). |
| `public.publier_campagne(p_campaign uuid)` | `draft → published`. Exige : au moins un article, `ends_at > now()`, `quantity_limit` sur chaque article pour `unsold`, `orders_limit` pour `first_buyers`, droit campagnes, boutique publiée. Contrôle de stock (§4.5). Pose `published_at`. |
| `public.cloturer_campagne(p_campaign uuid)` | Pose `closed_at = now()`. Les commandes passées restent valables. |
| `public.archiver_campagne(p_campaign uuid)` | Brouillon : suppression. Publiée et terminée ou clôturée : `archived`. |

**Une campagne publiée est figée (S3)** : prix, limites, fenêtres et articles ne changent plus. Pour corriger, le commerçant clôture et crée une nouvelle campagne.

## 4. Contrat de `place_order`

### 4.1 Charge utile

Un champ nouveau, facultatif :

```json
{
  "business_id": "…", "store_id": "…", "cle": "…", "creneau": "…", "conditions_acceptees": true,
  "campagne": "uuid | absent",
  "client": { "prenom": "…", "nom": "…", "email": "…", "telephone": "…", "commentaire": "…" },
  "lignes": [ { "produit": "…", "quantite": 1, "options": [] } ]
}
```

- Le navigateur n'envoie **ni prix, ni article de campagne**. `place_order` retrouve l'article par `(campagne, produit)`.
- Sans `campagne`, le comportement est identique à aujourd'hui. Seule différence en base : `regular_unit_price_cents = unit_price_cents`.
- Le type de retour ne change pas.

### 4.2 Contrôles de campagne

Après les contrôles actuels (boutique, droits, client, créneau) :

1. Campagne de `business_id` et `store_id`, `published`, `closed_at` nul, `starts_at <= now() < ends_at`. Sinon `offre_inactive`.
2. Droit campagnes. Sinon `offre_indisponible`.
3. `deposit_type = 'none'`. Sinon `paiement_indisponible`.
4. Créneau dans la fenêtre de retrait (début ≥ `pickup_starts_at`, fin ≤ `pickup_ends_at`). Sinon `creneau_hors_offre`.
5. **Une commande active par téléphone et par campagne (S4)** : verrou consultatif sur `(campagne, téléphone)`, puis refus s'il existe une commande **non annulée** avec ce couple (`offre_deja_utilisee`). Une commande annulée (y compris une absence) ne bloque pas : le client peut commander de nouveau tant que la campagne est ouverte et qu'il reste des places.

### 4.3 Prix d'une ligne (S6, S7)

- `regular` = prix habituel, calculé comme aujourd'hui : `coalesce(price_override_cents, base_price_cents)` + suppléments des options.
- Produit présent dans la campagne : `applique = least(price_cents + suppléments, regular)`. Les suppléments d'options restent au prix normal. On ne facture jamais plus que le prix habituel.
- Produit absent de la campagne : `applique = regular`, `campaign_item_id` nul. Le panier mixte est autorisé ; la réduction ne touche que les lignes éligibles.
- Quand la campagne s'applique, **toutes** les lignes d'un produit en offre prennent le prix de l'offre, dans la limite de quantité. La campagne s'attache au panier, pas à une ligne.
- `max_per_order` de l'article s'ajoute à celui du produit : le plus strict s'applique (`quantite_max`).
- `orders.campaign_id` n'est renseigné que si au moins une ligne utilise l'offre ; sinon la commande ne consomme aucune place « X premiers ».

### 4.4 Réservations : ordre fixe et atomicité

Une transaction, même ordre pour toutes les commandes (pas d'interblocage) :

| # | Verrou ou écriture | Échec |
|---|---|---|
| 1 | Verrou consultatif d'idempotence (existant) | — |
| 2 | Verrou du quota mensuel (existant) | `limite_commandes` |
| 3 | Verrou consultatif `(campagne, téléphone)` + contrôle | `offre_deja_utilisee` |
| 4 | Créneau : `insert … on conflict … where booked < capacity` (existant) | `creneau_complet` |
| 5 | Campagne : `orders_reserved + 1` si `orders_limit` le permet | `offre_epuisee` |
| 6 | Articles, par `product_id` croissant : `quantity_reserved + q` si `quantity_limit` le permet | `offre_epuisee` (détail : produit) |
| 7 | Quotas journaliers, par `product_id` croissant (existant), **toutes les lignes, offre comprise** | `quota_produit` |

### 4.5 Stock physique : un seul compteur (S5)

Règle d'allocation retenue pour ne jamais vendre deux fois la même pièce :

- `product_daily_usage` est **le compteur physique** d'un produit, par établissement et par jour de retrait. Toute pièce réservée l'incrémente, au prix normal ou au prix de l'offre.
- `daily_quota` (s'il existe) plafonne ce total. Normal + offre ne peuvent donc jamais dépasser la quantité déclarée.
- `quantity_limit` de l'article est un **plafond propre aux pièces à prix réduit** : il limite la part de ce stock vendue en promotion, indépendamment des ventes normales.
- Sans `daily_quota`, le commerçant n'a pas déclaré de stock : seules les pièces en offre sont plafonnées, comme les ventes normales aujourd'hui.
- À la publication d'une campagne dont la fenêtre de retrait tient dans une journée : pour chaque article avec `quantity_limit` dont le produit a un `daily_quota`, refus si `quantity_limit > daily_quota − réservé ce jour` (`stock_insuffisant`). Le commerçant voit tout de suite qu'il promet plus que son stock déclaré. `place_order` reste la garantie finale.

### 4.6 Nouveaux codes d'erreur (`P0001`)

`offre_inactive`, `offre_indisponible`, `offre_epuisee`, `offre_deja_utilisee`, `creneau_hors_offre` (commande) ; `campagne_figee`, `campagne_invalide`, `stock_insuffisant` (commerçant).

## 5. Libération des réservations

`private.release_order_reservations(order)` est la seule fonction de libération, appelée par l'annulation aujourd'hui et par l'expiration des paiements en ligne en phase 11.

1. Créneau : inchangé.
2. Quotas journaliers : toutes les lignes (inchangé, puisque toutes les lignes les consomment).
3. Articles de campagne : `quantity_reserved − quantité` pour chaque ligne avec `campaign_item_id`, jamais sous zéro.
4. Campagne : `orders_reserved − 1` si `orders.campaign_id` est renseigné, jamais sous zéro.

La libération n'est appelée qu'à l'entrée dans `cancelled`, qui n'arrive qu'une fois.

## 6. Absence client et motif d'annulation

- La matrice des statuts ne change pas.
- `private.transition_order_status` reçoit un cinquième paramètre facultatif `reason public.cancel_reason default null`. À l'entrée dans `cancelled` : `cancel_reason = coalesce(reason, 'merchant')` pour un commerçant, `'other'` pour un autre acteur. L'enveloppe publique ne change pas.
- `public.marquer_absent(p_order uuid)` : membre de la boutique, depuis `confirmed`, `preparing` ou `ready`, **entre le début du créneau et 48 h après sa fin**. Elle appelle la transition avec `reason = 'no_show'` et la note « Client absent ». Erreur `absence_impossible` hors de cette fenêtre.
- Interface : bouton « Client absent » sur la fiche commande, visible pendant cette fenêtre.
- La fenêtre de 48 h rend la donnée vérifiable : une commande non clôturée 48 h après son créneau ne peut plus devenir une absence (`docs/VISION.md` §2.2).

## 7. Quantité maximale par jour dans l'interface

- Fiche produit du catalogue : champ « Quantité maximale par jour » (vide = illimité), écrit dans `product_store_availability.daily_quota` pour l'établissement actif.
- Rappel affiché : « Les pièces vendues en offre comptent dans cette quantité. »
- Écriture par la session du commerçant (RLS existante). Champ en 16 px, cible tactile de 44 px.

## 8. CI minimale

`.github/workflows/ci.yml`, à chaque push et pull request : `npm ci`, `lint`, `typecheck`, `npm test`, puis Supabase CLI, `supabase start`, `npm run test:db`. Les scripts de concurrence (`test:creneaux`, `test:campagnes`) restent obligatoires en local avant chaque changement de `place_order`, et sont lancés en CI après génération de `.env.local` depuis `supabase status`.

## 9. Tests

### 9.1 pgTAP — `supabase/tests/database/07_campagnes.sql`

- **Prix et attribution** : ligne d'offre (`unit_price_cents`, `regular_unit_price_cents`, `campaign_item_id`) ; suppléments au prix normal ; prix plafonné au prix habituel ; panier mixte ; commande sans ligne d'offre (`campaign_id` nul, compteur inchangé) ; prix envoyé ignoré.
- **Fenêtres et états** : avant `starts_at`, après `ends_at`, clôturée, brouillon : `offre_inactive` ; créneau hors retrait : `creneau_hors_offre` ; acompte : `paiement_indisponible` ; Starter : `offre_indisponible`.
- **Limites** : `orders_limit` ; `quantity_limit` ; `max_per_order` de l'article ; même téléphone refusé puis accepté après annulation.
- **Stock physique** : pièces en offre comptées dans `product_daily_usage` ; normal + offre ne dépassent jamais `daily_quota` ; publication refusée si `quantity_limit` dépasse le stock restant déclaré.
- **Libération** : annulation et absence libèrent créneau, quota, article et campagne ; une place « X premiers » redevient disponible ; absence refusée avant le créneau et après 48 h.
- **Isolation et droits** : campagne d'une autre boutique refusée par `place_order` ; A ne lit ni ne modifie les campagnes de B ; `authenticated` n'écrit plus directement dans les tables ; `staff` ne crée pas de campagne ; anon voit une campagne publiée en cours, jamais un brouillon, une campagne clôturée ou terminée ; `enregistrer_campagne` refuse une campagne publiée ; article d'un produit d'une autre boutique refusé.

### 9.2 Concurrence — `scripts/test-campagnes-paralleles.mts` (`npm run test:campagnes`)

1. 20 commandes simultanées, `orders_limit = 5` : exactement 5 succès.
2. 20 commandes d'une pièce, `quantity_limit = 7` : exactement 7 succès.
3. Offre de 10 pièces et quota journalier de 6, commandes normales et en offre mêlées : jamais plus de 6 pièces réservées.
4. Même téléphone, 5 envois parallèles avec 5 clés différentes : 1 commande.
5. Compteurs finaux égaux aux commandes actives.

### 9.3 Non-régression

`05_commandes.sql` et `06_dashboard.sql` sans modification ; `npm run test:creneaux` ; `npm run test:isolation` étendu aux campagnes.

## 10. Documentation livrée avec la phase

`docs/DATABASE.md`, `docs/ARCHITECTURE.md`, `PROGRESS.md`, `docs/PHASE_08_REPORT.md`, types régénérés.

## 11. Décisions validées

| # | Décision |
|---|---|
| S1 | `preorder_*` renommées en `campaigns` / `campaign_items` ; `preorder_campaign_stores` supprimée |
| S2 | Un établissement par campagne (`store_id`) |
| S3 | Campagne publiée figée ; correction = clôture puis nouvelle campagne |
| S4 | Une commande **active** par téléphone et par campagne ; une annulation libère et permet de recommander |
| S5 | Limite propre aux pièces en offre **et** compteur physique commun (`product_daily_usage`) plafonné par `daily_quota` (§4.5) |
| S6 | Panier mixte ; réduction sur les seules lignes éligibles ; prix recalculés en base |
| S7 | Suppléments d'options au prix normal ; jamais au-dessus du prix habituel |
| S8 | Campagnes pour l'essai et les offres payantes, pas pour Starter ; droit porté par la donnée `features.campaigns` |
| S9 | Absence déclarable du début du créneau à 48 h après sa fin |
| S10 | Happy hour = fenêtre unique datée au MVP ; récurrence en V2 |

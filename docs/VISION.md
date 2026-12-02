# Sweet Link — Vision, modèle économique et feuille de route

> Document de référence produit. Validé le 30/11/2026 après audit, contre-audit et arbitrage.
> Il remplace `docs/ROADMAP_VISION_ETUDE.md` et `docs/CONTRE_AUDIT_TROIS_RECOMMANDATIONS.md`, conservés comme documents de travail.
> L'architecture technique reste dans `docs/ARCHITECTURE.md`, le suivi dans `PROGRESS.md`.

## 1. Ce qu'est Sweet Link

Un boulanger ou un pâtissier vend depuis Instagram. Le client ouvre le lien en bio, commande, choisit un créneau et retire en boutique. Le commerçant lance en deux minutes une offre ponctuelle pour écouler ses invendus ou remplir un creux, avec un visuel prêt à publier.

Trois piliers, dans cet ordre de priorité :

| Pilier | Contenu | Statut |
|---|---|---|
| 1. Comptoir digital | Vitrine, panier, créneaux, commande, retrait, tableau de bord | Livré (phases 1 à 7) |
| 2. Marketing flash | Intention commerciale → offre → page dédiée → visuel Instagram → suivi | MVP (phases 8 à 10) |
| 3. Intelligence commerciale | Statistiques puis suggestions | V3 |

Principes :

- Simple avant complet. Trois mécaniques d'offre au MVP, pas un générateur de promotions.
- Un seul moteur de campagnes. Les offres flash du MVP et les précommandes saisonnières de la V2 sont des intentions sur le même socle.
- Les règles qui touchent l'argent (prix, limites, réservations) sont appliquées en base, dans une transaction. Ni le navigateur, ni une IA ne les appliquent.
- Le moteur graphique est déterministe : templates Scrap Cooking, données de la campagne, aucune dépendance à une IA.
- L'assistant IA de la V3 propose une configuration de campagne. Le commerçant la valide, le moteur l'applique. Jamais l'inverse.
- Chaque écran client se vérifie dans le navigateur intégré d'Instagram (règle `fenetre-instagram`).

## 2. Modèle économique de référence

**5,99 € HT par mois + 2 % sur les commandes réalisées via Sweet Link.**

Cette décision remplace l'hypothèse précédente (abonnement sans commission : Solo 9,90 € HT, Multi 19,90 € HT, décision D13). Les valeurs de l'ancienne hypothèse sont encore en base (`subscription_plans`, migration `20261126143000_reference.sql`) : elles seront alignées avec la phase Billing, pas avant. Aucun abonnement n'est facturé aujourd'hui.

### 2.1 Commande « réalisée via Sweet Link »

Une commande est attribuable à Sweet Link si elle a été créée par `place_order`, c'est-à-dire passée par un client sur la vitrine ou une page de campagne. Aujourd'hui, c'est le cas de toutes les commandes. Si un jour le commerçant peut saisir lui-même une commande (téléphone, comptoir), elle portera un canal distinct et sera exclue de la commission.

### 2.2 Assiette de la commission — **hypothèse commerciale à valider**, pas une règle comptable

La commission porte sur toutes les commandes attribuables à Sweet Link, pas seulement sur les commandes en offre. Le paiement au retrait ne permet pas à Sweet Link de constater l'encaissement : `payment_status` reste `unpaid`. L'assiette doit reposer sur des faits que la plateforme observe.

**Quatre situations distinctes, toutes lisibles en base à partir de la phase 8 :**

| Situation | Données | Ce que Sweet Link sait |
|---|---|---|
| Commande annulée | `status = 'cancelled'`, `cancel_reason` ≠ `no_show` | La vente n'a pas eu lieu (refus, annulation avant le retrait) |
| Absence déclarée | `status = 'cancelled'`, `cancel_reason = 'no_show'` | Le commerçant affirme que le client n'est pas venu |
| Commande retirée | `status = 'picked_up'` | Le commerçant affirme avoir remis la commande |
| Créneau passé, commande non clôturée | statut `new`, `confirmed`, `preparing` ou `ready` et `pickup_ends_at < now()` | Rien de plus : le commerçant n'a pas mis à jour la commande |

| Option | Assiette | Avantage | Défaut |
|---|---|---|---|
| A | Commandes retirées | Proche de l'argent encaissé | Le commerçant a intérêt à ne jamais marquer « retirée » |
| **B (hypothèse de travail)** | Commandes retirées **+** créneau passé non clôturé | Ne dépend pas d'une action volontaire du commerçant | Une absence non déclarée est facturée |
| C | Toutes les commandes passées | Simple | Facture des annulations et des absences |

Règles associées à l'option B (à faire valider par l'expert-comptable et dans les CGV commerçant) :

- Montant de référence : `total_cents` (prix TTC payé par le client, remises déduites). La commission ne porte jamais sur la remise.
- Exclus : annulations et absences déclarées.
- Une annulation ou un remboursement constaté après facturation donne un avoir sur la période suivante.
- Paiement en ligne (après Connect) : montant encaissé moins les remboursements.
- Arrondi une seule fois, sur le total mensuel, au centime. Commission HT, TVA en sus.

**Risque : absences fausses ou non déclarées.** Un commerçant peut déclarer « absent » un client venu, pour réduire sa commission. À l'inverse, un commerçant négligent paie sur des absences qu'il n'a pas déclarées. Règle simple et vérifiable :

1. **Fenêtre de déclaration** (appliquée dès la phase 8) : une absence se déclare entre le début du créneau et 48 h après sa fin. Passé ce délai, la commande reste dans l'assiette. La donnée est figée et contrôlable.
2. **Information du client** (phase 13) : à chaque absence déclarée, le client reçoit un e-mail « Votre commande n'a pas été retirée ». Un client venu le signale ; la déclaration devient vérifiable par un tiers.
3. **Seuil de contrôle** (phase 16) : au-delà de 10 % d'absences sur un mois glissant, pour au moins 20 commandes, la boutique est examinée dans l'administration.

### 2.3 Mécanisme de facturation

Stripe Connect **n'est pas nécessaire** pour facturer la commission.

| Mécanisme | Fonctionne au retrait ? | Retenu |
|---|---|---|
| **Stripe Billing** : abonnement 5,99 € + ligne de commission calculée par Sweet Link sur la facture mensuelle (usage mesuré ou ligne de facture) | Oui | **Oui** |
| Connect `application_fee_amount` sur chaque paiement en ligne | Non (aucun paiement en ligne au retrait) | Non au MVP |
| Les deux à la fois | — | Non : risque de double facturation |

Conséquences :

- La commission passe par **une seule voie**, la facture Billing, quel que soit le mode de paiement de la commande. Quand Connect arrivera, il restera sans `application_fee_amount` et les commandes payées en ligne seront facturées par la même voie.
- Il faudra un moyen de paiement enregistré par le commerçant (carte ou prélèvement SEPA) pour encaisser la commission.
- Un registre `commission_lines` (une ligne par commande, clé unique sur `order_id`) sera ajouté avec la phase Billing. Il garantit qu'une commande n'est facturée qu'une fois et porte les avoirs. Aucune table de commission en phase 8 : les données nécessaires (montant, statut, motif d'annulation, créneau) existent déjà sur `orders`.

### 2.4 Questions commerciales : valeurs par défaut retenues

Aucune ne bloque les phases 8 à 10 : le pilote se déroule pendant l'essai et aucune facturation n'est développée avant la phase 13.

| # | Question | Valeur par défaut retenue | À trancher avant |
|---|---|---|---|
| Q1 | Starter gratuit conservé ? | Oui, inchangé (20 commandes/mois, retrait, sans campagnes) | Phase 13 |
| Q2 | Offre plusieurs établissements, tarif annuel ? | Les données actuelles restent (`multi`, prix annuels) ; aucun écran ne les affiche | Phase 13 |
| Q3 | Commission pendant l'essai ? | Non : aucune facturation pendant l'essai | Phase 13 |
| Q4 | Plafond ou minimum mensuel ? | Aucun | Phase 13 |
| Q5 | Campagnes réservées aux offres payantes ? | **Décidé** : essai et offres payantes, pas Starter (donnée `features.campaigns`) | — |
| Q6 | Assiette de la commission ? | Option B comme hypothèse de travail (§2.2) | Phase 13, avec l'expert-comptable |

Seule décision qui demandera réellement ton intervention : **Q6, avec l'expert-comptable**, avant la phase 13.

## 3. Mesure de la valeur des campagnes

Trois notions distinctes, jamais confondues dans l'interface :

| Notion | Définition | Quand |
|---|---|---|
| Attribution technique | Une **ligne** de commande est attribuée à une campagne si `place_order` lui a appliqué le prix de l'offre | MVP (phase 8) |
| Montant commercial | Calculé sur les lignes attribuées, pas sur le panier entier | MVP (phase 9) |
| Efficacité marketing réelle | Ce qui n'aurait pas été vendu sans l'offre (cannibalisation, période témoin) | V3 (phase 18) |

Indicateurs du MVP, par campagne :

- **Statut** : brouillon, programmée, en cours, terminée.
- **Pièces écoulées / mises en offre.**
- **Montant commandé via l'offre** : lignes attribuées des commandes non annulées.
- **Montant retiré via l'offre** : mêmes lignes, commandes `picked_up`.
- **Remise accordée** : (prix habituel − prix appliqué) × quantité.
- **Annulations**, dont absences.

Vocabulaire : « commandes via l'offre », jamais « commandes générées ». Aucun indicateur ne s'appuie sur `payment_status` tant que le paiement se fait au retrait.

## 4. Feuille de route validée

Les phases 1 à 7 sont terminées. La numérotation à partir de 8 suit la nouvelle vision.

### MVP — pilote commerçants (paiement au retrait)

| Phase | Contenu | Tests obligatoires dans la phase |
|---|---|---|
| **8 — Fondations campagnes** | Moteur unique (évolution de `preorder_*`), extension de `place_order`, attribution par ligne, libération des réservations, absence client, quotas journaliers dans l'interface, CI minimale. Aucune campagne visible du client. Spécification : `docs/PHASE_08_SPEC.md` | pgTAP prix / limites / fenêtres / isolation / libération ; concurrence sur la limite d'offre ; non-régression des commandes classiques ; CI |
| **9 — Marketing flash MVP** | Trois intentions : invendus du jour, X prochains acheteurs, happy hour. Création en moins de 2 minutes, page de campagne, carte de suivi (§3) | Vitest des règles d'intention (fuseau, bornes) ; un cas pgTAP par intention ; vérification à 360 px dans Instagram |
| **10 — Moteur graphique Scrap Cooking** | Templates déterministes 1080×1920, export PNG, partage du lien | Données du visuel = données en base ; visuel refusé pour une campagne non publiée |
| **Jalon pilote** | Recette sur staging, un parcours E2E complet (vitrine → offre → panier → commande → suivi) dans le navigateur intégré d'Instagram | Parcours E2E vert avant le premier commerçant réel |

### Post-pilote

| Phase | Contenu | Remarque |
|---|---|---|
| **11 — Stripe Connect (paiement en ligne)** | Paiement en ligne optionnel, webhooks, remboursements, expiration des commandes en attente de paiement | Déclenché par un taux d'absences élevé ou la demande des commerçants. Sans `application_fee_amount` |

### V2

| Phase | Contenu |
|---|---|
| **12 — Branding boutique léger** | Logo, couverture, quelques réglages Scrap Cooking |
| **13 — Stripe Billing : abonnement et commission** | 5,99 € HT/mois + 2 %, registre `commission_lines`, avoirs, droits pilotés par les données, rappels d'essai |
| **14 — Multi-établissements** | Interface magasins, campagnes et équipe par établissement |
| **15 — Intentions étendues et saisonnier** | Nouvelles intentions et précommandes saisonnières (avec acompte) sur le même moteur |
| **16 — Administration plateforme** | Antifraude, tarifs, suivi des absences et des commissions |
| **17 — Site vitrine Sweet Link et pages légales** | Présentation, tarifs, CGU, CGV commerçant (dont commission) |

La phase 13 est le prérequis de la commercialisation payante. Si la sortie de l'essai des pilotes arrive avant la phase 11, la phase 13 passe avant la phase 11. Cet ordre se décide à la fin du pilote.

### V3

| Phase | Contenu |
|---|---|
| **18 — Statistiques et insights** | Comparaisons, tendances, période témoin, cannibalisation |
| **19 — Assistant commercial** | Suggestions d'intention et de paramètres ; jamais d'application directe |
| **20 — Enrichissement graphique optionnel** | IA générative en option, les templates restent le défaut |
| **21 — Charge, performance, audit externe, production** | Tests de charge, profilage, audit de sécurité externe, passage à l'échelle |

Les tests fonctionnels et de sécurité ne sont pas reportés en phase 21 : chaque phase livre les siens.

### Correspondance avec l'ancienne feuille de route

| Ancienne phase | Devient |
|---|---|
| 8 Éditeur « Personnaliser ma boutique » | 12, allégée |
| 9 Stripe Connect | 11, post-pilote |
| 10 Multi-établissements | 14 |
| 11 Stripe Billing | 13, avec la commission |
| 12 Précommandes saisonnières, QR et visuels | 8, 9, 10 et 15 |
| 13 Administration | 16 |
| 14 Site vitrine | 17 |
| 15 E2E, performance, sécurité, production | Tests répartis dans chaque phase ; jalon pilote ; 21 |

## 5. Ce que Sweet Link ne fait pas

- Pas de cumul de promotions : une seule campagne par commande.
- Pas de générateur de promotions générique ni de codes promo au MVP.
- Pas de programme de fidélité avant la V2.
- Pas de marketplace, de livraison, de caisse ni de gestion de stock complète.
- Pas d'IA avant d'avoir des campagnes et des ventes réelles.

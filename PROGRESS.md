# Sweet Link — Suivi du projet

Dernière mise à jour : 30/11/2026 — Phase 10 terminée (`docs/PHASE_10_REPORT.md`). Prochaine étape : jalon pilote.

## Feuille de route

Validée le 30/11/2026. Détail, tests attendus par phase et correspondance avec l'ancienne numérotation : `docs/VISION.md` §4.

| Phase | Contenu | Statut |
|---|---|---|
| 1 | Audit, architecture, schéma, routes, design system, essais et antifraude (documents) | ✅ Terminée |
| 2 | Socle : Next.js, garde-fous d'environnement, migrations SQL (dont schéma `private` antifraude) + RLS + tests pgTAP, design tokens, composants de base | ✅ Terminée |
| 3 | Illustrations SVG (47 stickers + 10 décorations), 6 thèmes, moteur de thèmes, page interne de recette visuelle | ✅ Terminée |
| 4 | Authentification + onboarding (étapes 1 et 2 ; 3 à 5 avec les phases 5, 6, 8) : SIRET vérifié par Sirene (pré-remplissage), email confirmé, mobile vérifié par SMS, attribution de l'essai et scoring | ✅ Terminée |
| 5 | Gestion du catalogue : produits, catégories, photos, options, allergènes, mode d'image par produit | ✅ Terminée |
| 6 | Storefront + panier + checkout (paiement au retrait) + moteur de créneaux atomique | ✅ Terminée |
| 7 | Tableau de bord commandes (temps réel, son) + emails transactionnels Brevo | ✅ Terminée |
| **MVP** | **Pilote commerçants, paiement au retrait** | |
| 8 | Fondations campagnes : moteur unique (évolution de `preorder_*`), extension de `place_order`, attribution par ligne, libération, absence client, quotas journaliers dans l'interface, CI minimale | ✅ Terminée |
| 9 | Marketing flash MVP : invendus du jour, X prochains acheteurs, happy hour ; page de campagne ; suivi honnête | ✅ Terminée |
| 10 | Moteur graphique Scrap Cooking : templates déterministes 1080×1920, export PNG | ✅ Terminée |
| Jalon | Pilote : recette staging + parcours E2E complet dans le navigateur Instagram | À faire |
| **Post-pilote** | | |
| 11 | Stripe Connect : paiement en ligne optionnel, webhooks, remboursements, expiration (sans `application_fee_amount`) | À faire |
| **V2** | | |
| 12 | Branding boutique léger (ex-éditeur « Personnaliser ma boutique », allégé) | À faire |
| 13 | Stripe Billing : 5,99 € HT/mois + commission 2 %, registre des commissions, droits, rappels d'essai | À faire |
| 14 | Multi-établissements | À faire |
| 15 | Intentions étendues et précommandes saisonnières sur le même moteur | À faire |
| 16 | Administration Sweet Link (antifraude, tarifs, absences, commissions) | À faire |
| 17 | Site vitrine et pages légales (CGU, CGV commerçant) | À faire |
| **V3** | | |
| 18 | Statistiques et insights | À faire |
| 19 | Assistant commercial (suggestions seulement) | À faire |
| 20 | Enrichissement graphique optionnel par IA | À faire |
| 21 | Charge, performance, audit externe, production à l'échelle | À faire |

Les tests fonctionnels et de sécurité sont livrés dans chaque phase, pas en phase 21. La phase 13 passera avant la phase 11 si la fin de l'essai des pilotes l'exige.

## Fonctionnalités terminées

- Phase 1 : `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/DESIGN_SYSTEM.md`, `docs/TRIALS_AND_ANTIFRAUD.md`.
- Phase 2 : application Next.js, cinq migrations, RLS testée (42 tests SQL + isolation API), jetons et primitives, `docs/SECURITY.md`, `docs/ENVIRONMENTS.md`, `docs/DEVELOPMENT_PROTOCOL.md`, `docs/PHASE_02_REPORT.md`.
- Phase 3 : six thèmes et moteur de thèmes (`src/themes/`), schéma Zod des préférences, 47 stickers (`npm run illustrations`), 10 décorations, page `/fondations`, 215 tests Vitest dont le contraste AA de chaque thème, `docs/PHASE_03_REPORT.md`.
- Phase 4 : inscription, confirmation d'email, connexion, mot de passe oublié, vérification du mobile par SMS, création de la boutique par SIRET vérifié par Sirene, demande d'essai avec scoring, contestation, espace `/app` minimal. Migration `20261127100000_onboarding.sql`, 88 tests pgTAP, 249 tests Vitest, test de 10 demandes d'essai simultanées (`npm run test:essais`), `docs/PHASE_04_REPORT.md`.
- Phase 5 : bibliothèque de 24 produits fictifs, import en brouillon avec prix à confirmer, catégories, options, allergènes INCO, photos, logo, étape d'onboarding catalogue. Migration `20261128120000_catalogue.sql`, 108 tests pgTAP, 254 tests Vitest, `docs/PHASE_05_REPORT.md`.
- Phase 6 : horaires de retrait et fermetures, étapes 4 et 5 de l'onboarding (l'activation minimale est avancée de la phase 8), mise en ligne, vitrine publique, fiche produit avec choix, panier, choix du créneau, commande payée au retrait, page de suivi par jeton. Migration `20261129100000_commandes.sql` (`place_order`, grille de créneaux, libération à l'annulation), 163 tests pgTAP, 268 tests Vitest, test de 20 commandes simultanées (`npm run test:creneaux`), `docs/PHASE_06_REPORT.md`. Direction Scrap Cooking livrée sur la boutique et l'espace commerçant (`docs/DESIGN_SYSTEM.md` §12).
- Phase 7 : accueil du jour, file de commandes, fiche, historique paginé, transitions autorisées, temps réel avec secours de 30 s, son facultatif, e-mails de la file existante. Migration `20261130120000_temps_reel_commandes.sql`, 177 tests pgTAP, 297 tests Vitest (l'envoi Mailpit est un test séparé, passé en local), `docs/PHASE_07_REPORT.md`.
- Phase 8 : moteur de campagnes en base (`campaigns`, `campaign_items`), `place_order` avec offre (prix, limites, fenêtres, stock physique partagé), attribution par ligne, motif d'annulation et absence client, quantité maximale par jour dans le catalogue, CI. Migration `20261201100000_campagnes.sql`, 238 tests pgTAP, 302 tests Vitest, `npm run test:campagnes` (5 scénarios de concurrence), isolation API étendue, `docs/PHASE_08_REPORT.md`.
- Phase 9 : onglet « Offres » (création par intention, publication, clôture, archivage, lien à partager), carte de suivi via l'offre, page publique de l'offre, panier et commande au prix de l'offre avec repli « Commander sans l'offre ». Migration `20261202100000_suivi_campagnes.sql`, 263 tests pgTAP, 332 tests Vitest, parcours commerçant → offre → client → commande → absence vérifié à 360 px, `docs/PHASE_09_REPORT.md`.
- Phase 10 : story Instagram 1080×1920 de chaque offre publiée (trois gabarits Scrap Cooking, un par intention), rendue par `next/og` à partir des seules données en base, identique d'un rendu à l'autre, refusée pour un brouillon ou une offre close. Aperçu, téléchargement et partage sur la page de l'offre. Aucune migration, 338 tests Vitest, `npm run test:visuels` (données du visuel = base, refus, déterminisme), visuels dans `docs/visuels/`, `docs/PHASE_10_REPORT.md`.

## En cours

Aucune phase en cours. Le jalon pilote suit : recette en staging et parcours complet dans la WebView Instagram.

## Décisions produit validées (30/11/2026)

- Vision en trois piliers (comptoir, marketing flash, intelligence commerciale) et moteur de campagnes unique : `docs/VISION.md`.
- Trois intentions au MVP : invendus du jour, X prochains acheteurs, happy hour. Moteur graphique déterministe, sans IA.
- Pilote avec paiement au retrait. Stripe Connect après le pilote. Absences et libération des quotas gérées dès le MVP.
- Suivi des campagnes : montant commandé via l'offre, montant retiré via l'offre, remise accordée, annulations. Aucune mesure d'efficacité marketing réelle avant la V3.
- **Modèle économique : 5,99 € HT/mois + 2 % sur les commandes réalisées via Sweet Link.** Remplace l'abonnement sans commission (Solo 9,90 €, Multi 19,90 €). La commission est facturée par Stripe Billing, pas par Connect. Assiette, offre gratuite, essai et tarif multi-établissements : questions ouvertes Q1 à Q6 (`docs/VISION.md` §2.4).

## Décisions produit validées (26/11/2026)

- Environnements : dev local (OrbStack), staging hébergé, production hébergée, strictement séparés.
- Essai : 30 jours de Solo sans carte, un seul par SIREN, retour automatique à Starter sans aucune perte de données. Maintien de Starter à confirmer (Q1).
- Starter : gratuit, 20 commandes/mois, paiement au retrait uniquement, QR code, catalogue préconfiguré, créneaux. À confirmer (Q1).
- ~~Aucune commission sur les ventes~~ et ~~Solo 9,90 € / Multi 19,90 €~~ : remplacés le 30/11/2026. Ces anciennes valeurs restent en base (`subscription_plans`) jusqu'à la phase 13.
- Frais Stripe des paiements en ligne à la charge du commerçant.
- Emails et SMS : Brevo.

## Problèmes identifiés / prérequis

- OrbStack 2.2.5 est installé. Supabase local tourne (Postgres 17).
- CI écrite (`.github/workflows/ci.yml`, phase 8, étape visuels en phase 10) mais jamais exécutée : rien n'a encore été poussé.
- Données de démonstration dans la base locale : l'offre « Happy hour du mardi », les commandes BOU-0003 (absence) et BOU-0004, et un quota de 40 sur la Baguette.
- **Validation comptable et juridique de la commission** : assiette, TVA, mentions des CGV commerçant, traitement des absences et des avoirs.
- Comptes à créer : 2 projets Supabase (staging, production), Stripe (Billing, puis Connect après le pilote), Brevo (emails + SMS, expéditeur « SWEETLINK »), clé API Sirene INSEE, Cloudflare Turnstile, Vercel Pro, domaine `sweetlink.fr`.
- Coût variable : SMS de vérification (quelques centimes par inscription), plafonné par `SMS_DAILY_CAP`.
- **Validation juridique nécessaire** : CGU, CGV commerçants, politique de confidentialité, durées de conservation antifraude, statut du cookie d'appareil.
- Le SIRET devient obligatoire pour l'essai. Une entreprise en cours d'immatriculation peut utiliser Starter et demander l'essai plus tard.
- Illustrations codées en SVG : qualité inférieure à celle d'un illustrateur, remplacement prévu par identifiant.
- API Sirene réelle et SMS Brevo réels non testés, faute de clés : à vérifier en recette.
- À faire hors phase 4 : nouvelle tentative automatique des demandes d'essai en attente de Sirene, liste blanche SMS en recette, interface d'examen et de contestation (phase 13).
- Brevo n'est pas branché en local : pas de `BREVO_API_KEY`, pas d'`EMAIL_FROM`, pas de `CRON_SECRET`. Les e-mails partent dans Mailpit. En recette et en production, l'absence de clé laisse la notification en échec, sans l'annoncer comme envoyée. Aucun planificateur n'appelle encore `/api/cron/notifications`.
- Pas de CAPTCHA sur la commande tant que Turnstile n'est pas configuré. Pas d'interface pour les horaires exceptionnels. Le droit `slot_capacity` de Starter n'est pas appliqué. Une boutique inconnue répond 200 avec la page « introuvable ».

## Décisions architecturales

Voir le journal `docs/ARCHITECTURE.md` §10 (D1 à D35 ; D13 remplacée par D29).

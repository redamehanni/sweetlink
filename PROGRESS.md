# Sweet Link — Suivi du projet

Dernière mise à jour : 27/11/2026 — Phase 7 terminée. Le commerçant suit ses commandes, change les statuts autorisés et reçoit les e-mails de commande dans Mailpit en local. La phase 8 n'est pas commencée.

## Feuille de route

| Phase | Contenu | Statut |
|---|---|---|
| 1 | Audit, architecture, schéma, routes, design system, essais et antifraude (documents) | ✅ Terminée |
| 2 | Socle : Next.js, garde-fous d'environnement, migrations SQL (dont schéma `private` antifraude) + RLS + tests pgTAP, design tokens, composants de base | ✅ Terminée |
| 3 | Illustrations SVG (47 stickers + 10 décorations), 6 thèmes, moteur de thèmes, page interne de recette visuelle | ✅ Terminée |
| 4 | Authentification + onboarding (étapes 1 et 2 ; 3 à 5 avec les phases 5, 6, 8) : SIRET vérifié par Sirene (pré-remplissage), email confirmé, mobile vérifié par SMS, attribution de l'essai et scoring | ✅ Terminée |
| 5 | Gestion du catalogue : produits, catégories, photos, options, allergènes, mode d'image par produit | ✅ Terminée |
| 6 | Storefront + panier + checkout (paiement au retrait) + moteur de créneaux atomique | ✅ Terminée |
| 7 | Tableau de bord commandes (temps réel, son) + emails transactionnels Brevo | ✅ Terminée |
| 8 | Éditeur « Personnaliser ma boutique » (brouillon / publication, aperçu) | À faire |
| 9 | Paiements Stripe Connect (mode test, sans commission) + remboursements + webhooks | À faire |
| 10 | Multi-établissements (UI ; SIRET d'établissement rattaché au même SIREN) | À faire |
| 11 | Abonnements Stripe Billing, droits pilotés par les données, rappels J-15 / J-5 / J-1, migrations entre offres | À faire |
| 12 | Précommandes saisonnières + QR codes et visuels imprimables | À faire |
| 13 | Administration Sweet Link, dont « Antifraude / Essais gratuits » et édition des tarifs | À faire |
| 14 | Site vitrine, galerie de thèmes interactive, pages légales | À faire |
| 15 | Tests E2E mobiles, performance, sécurité, déploiement staging puis production | À faire |

## Fonctionnalités terminées

- Phase 1 : `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/DESIGN_SYSTEM.md`, `docs/TRIALS_AND_ANTIFRAUD.md`.
- Phase 2 : application Next.js, cinq migrations, RLS testée (42 tests SQL + isolation API), jetons et primitives, `docs/SECURITY.md`, `docs/ENVIRONMENTS.md`, `docs/DEVELOPMENT_PROTOCOL.md`, `docs/PHASE_02_REPORT.md`.
- Phase 3 : six thèmes et moteur de thèmes (`src/themes/`), schéma Zod des préférences, 47 stickers (`npm run illustrations`), 10 décorations, page `/fondations`, 215 tests Vitest dont le contraste AA de chaque thème, `docs/PHASE_03_REPORT.md`.
- Phase 4 : inscription, confirmation d'email, connexion, mot de passe oublié, vérification du mobile par SMS, création de la boutique par SIRET vérifié par Sirene, demande d'essai avec scoring, contestation, espace `/app` minimal. Migration `20261127100000_onboarding.sql`, 88 tests pgTAP, 249 tests Vitest, test de 10 demandes d'essai simultanées (`npm run test:essais`), `docs/PHASE_04_REPORT.md`.
- Phase 5 : bibliothèque de 24 produits fictifs, import en brouillon avec prix à confirmer, catégories, options, allergènes INCO, photos, logo, étape d'onboarding catalogue. Migration `20261128120000_catalogue.sql`, 108 tests pgTAP, 254 tests Vitest, `docs/PHASE_05_REPORT.md`.
- Phase 6 : horaires de retrait et fermetures, étapes 4 et 5 de l'onboarding (l'activation minimale est avancée de la phase 8), mise en ligne, vitrine publique, fiche produit avec choix, panier, choix du créneau, commande payée au retrait, page de suivi par jeton. Migration `20261129100000_commandes.sql` (`place_order`, grille de créneaux, libération à l'annulation), 163 tests pgTAP, 268 tests Vitest, test de 20 commandes simultanées (`npm run test:creneaux`), `docs/PHASE_06_REPORT.md`. Direction Scrap Cooking livrée sur la boutique et l'espace commerçant (`docs/DESIGN_SYSTEM.md` §12).
- Phase 7 : accueil du jour, file de commandes, fiche, historique paginé, transitions autorisées, temps réel avec secours de 30 s, son facultatif, e-mails de la file existante. Migration `20261130120000_temps_reel_commandes.sql`, 177 tests pgTAP, 297 tests Vitest (l'envoi Mailpit est un test séparé, passé en local), `docs/PHASE_07_REPORT.md`.

## En cours

Rien. La phase 8 n'est pas commencée.

## Décisions produit validées (26/11/2026)

- Environnements : dev local (OrbStack), staging hébergé, production hébergée, strictement séparés.
- Essai : 30 jours de Solo sans carte, un seul par SIREN, retour automatique à Starter sans aucune perte de données.
- Starter : gratuit, 20 commandes/mois, paiement au retrait uniquement, QR code, catalogue préconfiguré, créneaux.
- Aucune commission sur les ventes ; frais Stripe à la charge du commerçant.
- Tarifs : Solo 9,90 € HT/mois ou 99 € HT/an ; Multi 19,90 € HT/mois ou 199 € HT/an ; modifiables depuis l'admin.
- Emails et SMS : Brevo.

## Problèmes identifiés / prérequis

- OrbStack 2.2.5 est installé. Supabase local tourne (Postgres 17).
- Comptes à créer : 2 projets Supabase (staging, production), Stripe (Connect + Billing), Brevo (emails + SMS, expéditeur « SWEETLINK »), clé API Sirene INSEE, Cloudflare Turnstile, Vercel Pro, domaine `sweetlink.fr`.
- Coût variable : SMS de vérification (quelques centimes par inscription), plafonné par `SMS_DAILY_CAP`.
- **Validation juridique nécessaire** : CGU, CGV commerçants, politique de confidentialité, durées de conservation antifraude, statut du cookie d'appareil.
- Le SIRET devient obligatoire pour l'essai. Une entreprise en cours d'immatriculation peut utiliser Starter et demander l'essai plus tard.
- Illustrations codées en SVG : qualité inférieure à celle d'un illustrateur, remplacement prévu par identifiant.
- API Sirene réelle et SMS Brevo réels non testés, faute de clés : à vérifier en recette.
- À faire hors phase 4 : nouvelle tentative automatique des demandes d'essai en attente de Sirene, liste blanche SMS en recette, interface d'examen et de contestation (phase 13).
- Brevo n'est pas branché en local : pas de `BREVO_API_KEY`, pas d'`EMAIL_FROM`, pas de `CRON_SECRET`. Les e-mails partent dans Mailpit. En recette et en production, l'absence de clé laisse la notification en échec, sans l'annoncer comme envoyée. Aucun planificateur n'appelle encore `/api/cron/notifications`.
- Pas de CAPTCHA sur la commande tant que Turnstile n'est pas configuré. Pas d'interface pour les horaires exceptionnels. Le droit `slot_capacity` de Starter n'est pas appliqué. Une boutique inconnue répond 200 avec la page « introuvable ».

## Décisions architecturales

Voir le journal `docs/ARCHITECTURE.md` §10 (D1 à D28).

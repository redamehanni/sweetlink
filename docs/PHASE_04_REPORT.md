# Sweet Link — Rapport de la phase 4

Date : 26/11/2026.

Un boulanger peut créer son compte, confirmer son email, vérifier son mobile par SMS, déclarer sa boulangerie par son SIRET (vérifié et pré-rempli par Sirene) et obtenir, ou non, son essai Solo de 30 jours. Toutes les vérifications sont faites par le serveur et par Postgres. La phase 5 n'est pas commencée.

## Périmètre réel de l'onboarding

La feuille de route parle d'un onboarding « en 5 étapes ». Cette phase livre les étapes 1 (compte et mobile) et 2 (boulangerie), puis la demande d'essai. Les étapes 3 à 5 (catalogue, horaires et retraits, activation) dépendent des phases 5, 6 et 8 : elles apparaissent dans la barre d'étapes avec la mention « bientôt ». Le téléversement du logo attend le stockage d'images de la phase 5.

## Critères vérifiés

Parcours complets dans le navigateur, avec Supabase local, Mailpit et le canal SMS `dev-outbox` :

- [x] **Compte 1** (mobile 06) : inscription avec Turnstile, email de confirmation reçu dans Mailpit, lien `/auth/confirm` qui connecte et mène à l'étape mobile. Un code SMS faux est refusé, le bon est accepté. Le SIRET fictif `00000001800010` pré-remplit nom, raison sociale et adresse. Boutique créée, **essai accordé** jusqu'au 26/12/2026, visible dans `/app`. Déconnexion, puis `/app` sans session renvoie vers la connexion.
- [x] Base après le compte 1 : SIREN `000000018` déduit de la réponse Sirene, `siret_verified_at` renseigné, APE `10.71C`, mobile vérifié, cinq empreintes HMAC (email, mobile, appareil, préfixe IP, adresse). Le mobile en attente est stocké chiffré (`v1.…`) et le code est consommé. L'événement `signup` porte les HMAC d'IP et d'appareil.
- [x] **Compte 2** (mobile 07, même SIRET) : un numéro fixe est refusé par le serveur pour le SMS. Boutique « Le Fournil Bis » créée, **essai refusé** avec un message neutre (motif `siren_deja_essaye`). La contestation crée un ticket de support « haute » priorité. Connecté, `/inscription` renvoie vers l'onboarding.
- [x] **Compte 3** (mobile Guadeloupe +590) : mauvais mot de passe refusé avec un message générique, puis connexion réussie. SMS envoyé et vérifié. Le SIRET `00000005900014` simule une panne Sirene : message clair, saisie manuelle de l'adresse. Formulaire vide refusé champ par champ, URL invalide refusée. Boutique « Pain des Îles » créée, **essai en attente** (motif `sirene_indisponible`), jamais approuvé par défaut. « Relancer la vérification » laisse la demande en attente tant que Sirene ne répond pas.
- [x] **Mot de passe oublié** (compte 1) : email reçu, lien qui ouvre `/nouveau-mot-de-passe`, nouveau mot de passe enregistré. Vérifié par l'API : l'ancien est refusé (`invalid_credentials`), le nouveau fonctionne.
- [x] Les signaux du compte 2 (`SIREN_ALREADY_TRIALED`, `ADDRESS_MATCH`, `DEVICE_SEEN`, `SIGNUP_VELOCITY`) ne sont visibles que dans `private` ; la page commerçant n'affiche ni score ni signal.
- [x] `npx tsc --noEmit`, `npm run lint` : aucune erreur.
- [x] `npx vitest run` : 249 tests passés (SIRET et Luhn dont La Poste, mobiles FR et DROM, normalisations, emails jetables, chiffrement, OTP, signature du cookie d'appareil, interprétation Sirene, garde-fous d'environnement).
- [x] `npm run test:db` : 88 tests pgTAP passés, dont 46 nouveaux pour l'onboarding (droits par colonne, création d'entreprise, codes SMS, demande d'essai, statut et contestation).
- [x] `npm run test:isolation` : isolation par l'API toujours réussie.
- [x] `npm run test:essais` : 10 demandes d'essai simultanées sur le même SIREN, **1 essai accordé**, 9 refus. Ce test reporté en phase 2 est maintenant exécuté.
- [x] `npx next build` : compilation réussie ; pages d'authentification statiques, onboarding et `/app` en rendu partiel.

## Faille corrigée pendant la phase

La policy de mise à jour de `businesses` (phase 2) autorisait le propriétaire à modifier toute la ligne : il aurait pu changer lui-même son SIREN, son statut, son slug ou la date de vérification du SIRET, et ainsi contourner le registre des essais. La migration de la phase 4 retire le droit `UPDATE` global et n'accorde que des colonnes précises (nom commercial, description, images, coordonnées, réseaux, réglages de retrait). Même chose pour `profiles` : le mobile vérifié ne passe plus que par le serveur. Des tests pgTAP le prouvent.

## Incidents rencontrés pendant la vérification

- `Date.now()` interdit pendant le pré-rendu partiel (Cache Components) : la lecture de session appelle maintenant `connection()`, comme le prévoit la documentation locale de Next.js 16.
- Les types générés refusaient `null` pour les paramètres facultatifs des fonctions SQL : valeurs par défaut ajoutées côté SQL.
- Barre d'étapes illisible sur petit écran : refaite (« Étape X sur 5 » sur mobile).
- Mobile masqué mal formaté : affiché au format national (« 06 •• •• •• 78 »).
- Les messages Sirene « fermé », « introuvable », « indisponible » s'affichaient en rouge alors que le commerçant peut continuer : passés en ton « avertissement ».
- Les avertissements d'hydratation du navigateur intégré viennent des attributs `data-cursor-ref` ajoutés par l'outil d'automatisation, pas de l'application.

## Ce qui n'a pas été fait, volontairement

- **API Sirene réelle et SMS Brevo réels** : le code existe mais n'a pas été testé, faute de clés. En local, Sirene répond par des réponses enregistrées (`SIRENE_CHANNEL=fixtures`, refusé hors développement) et les SMS arrivent dans Mailpit. À vérifier en recette dès que les comptes existent.
- Liste blanche de numéros de l'équipe pour les SMS en recette : non implémentée.
- Nouvelle tentative automatique (cron) des demandes en attente de Sirene, et examen manuel après 24 h : à faire. Aujourd'hui, seul le bouton « Relancer la vérification » refait l'appel.
- Téléversement d'un justificatif pour `extra_verification` : avec le stockage, phase 5 ou 13.
- Interface d'examen des dossiers et de traitement des contestations : phase 13. Les dossiers et tickets existent en base.
- Emails de rappel de fin d'essai : phase 11.
- Logo de la boutique : phase 5. Étapes 3 à 5 de l'onboarding : phases 5, 6 et 8.
- Tests E2E automatisés (Playwright) : phase 15. Les parcours de cette phase ont été déroulés à la main dans le navigateur.
- SMTP Brevo pour les emails d'authentification : en local, Mailpit. À configurer sur les projets hébergés.

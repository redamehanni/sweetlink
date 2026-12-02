# Sweet Link — Essais gratuits, offres et antifraude

> Conception validée le 26/11/2026. Elle complète `ARCHITECTURE.md` §6.5 (abonnements) sans le remplacer.

## 1. Règles produit (décisions définitives)

| Règle | Détail |
|---|---|
| Essai | 30 jours d'offre **Solo**, sans carte bancaire, **un seul par SIREN** |
| Fin d'essai | Retour automatique à **Starter**. Boutique, catalogue, commandes, statistiques, lien public et QR code sont conservés. Seules les fonctionnalités payantes sont désactivées. |
| Starter | Gratuit, 20 commandes/mois, paiement au retrait uniquement, QR code, catalogue préconfiguré, gestion des créneaux |
| Solo | Ancienne hypothèse : 9,90 € HT/mois ou 99 € HT/an. **Remplacée** par 5,99 € HT/mois + 2 % sur les commandes via Sweet Link (`docs/VISION.md` §2) |
| Multi | 19,90 € HT/mois ou 199 € HT/an, jusqu'à 5 établissements |
| Commission | 2 % sur les commandes réalisées via Sweet Link, facturée par Stripe Billing (pas d'`application_fee_amount`). Assiette et traitement pendant l'essai à valider (`docs/VISION.md` §2.2 et §2.4). Les frais Stripe des paiements en ligne restent à la charge du commerçant. |
| Données | Jamais de suppression liée à l'essai ou à un changement d'offre |

## 2. Offres pilotées par les données

Aucune limite ni aucun prix n'est écrit dans le code métier. Tout vient de `subscription_plans`, modifiable depuis l'admin :

```jsonc
// subscription_plans.limits / features (exemple Starter)
{ "max_stores": 1, "monthly_order_limit": 20 }
{ "online_payments": false, "pickup_payments": true, "slot_capacity": true,
  "qr_code": true, "preorders": false, "statistics": false, "per_store_catalog": false }
```

Le code métier ne connaît qu'une fonction : `private.business_entitlements(business_id)`. Elle renvoie les droits effectifs en combinant l'abonnement Stripe actif, l'essai en cours et, à défaut, Starter. Chaque contrôle serveur (création d'établissement, commande, paiement en ligne, précommande, statistiques) l'interroge.

Un nouveau droit se crée en ajoutant une clé dans `features` (avec une valeur par défaut `false`) et un contrôle à l'endroit concerné. Modifier une limite ou un prix ne demande aucun déploiement.

**Choix structurant : l'expiration d'un essai est calculée, pas déclenchée.**
Les droits « Solo » ne s'appliquent que si `now() < trial_ends_at`. Un cron en panne ne peut donc pas prolonger un essai, et le retour à Starter est instantané à l'heure exacte. Le cron ne sert qu'aux emails de rappel et à l'horodatage du statut `expired` dans le registre.

### Migrations entre offres

| Transition | Comportement |
|---|---|
| Essai → Solo/Multi payant | Stripe Checkout pendant l'essai avec `subscription_data.trial_end = trial_ends_at` : les jours restants ne sont pas perdus et la carte est débitée à la fin de l'essai. |
| Essai → Starter (expiration) | Automatique. Les commandes déjà passées (y compris payées en ligne) sont honorées ; les campagnes de précommande se ferment aux nouvelles commandes. |
| Starter → payant | Effet immédiat après le webhook Stripe |
| Solo ↔ Multi | Montée immédiate avec prorata, descente en fin de période (Customer Portal) |
| Multi → Solo/Starter avec plusieurs établissements | Le commerçant choisit l'établissement qui reste actif ; les autres sont désactivés, jamais supprimés. |
| Quota Starter atteint | Les nouvelles commandes sont refusées avec un message clair côté client ; le commerçant est prévenu à 15/20 puis à 20/20. |
| Statistiques en Starter | Les données restent conservées ; la vue détaillée est verrouillée puis rendue à la souscription. |

## 3. Identification de l'entreprise

### Données demandées à l'inscription

Nom commercial, **SIRET**, adresse professionnelle, email, **numéro de mobile** (vérifié par SMS).

Le téléphone de la boutique, éventuellement fixe, reste un champ distinct : un fixe ne reçoit pas de SMS.

### Vérification du SIRET (côté serveur uniquement)

1. **Format** : 14 chiffres, clé de Luhn valide (exception officielle La Poste, SIREN `356000000`, où la somme des chiffres doit être un multiple de 5). Le SIREN correspond aux 9 premiers chiffres.
2. **Source officielle** : API Sirene de l'INSEE (`GET /siret/{siret}`, gratuite, clé d'intégration, environ 30 requêtes/min).
   - L'établissement doit exister et être actif (`etatAdministratifEtablissement = 'A'`).
   - Le SIREN est récupéré depuis la réponse, jamais depuis le formulaire.
   - Nom et adresse sont **pré-remplis** depuis Sirene : la vérification simplifie l'inscription au lieu de l'alourdir.
   - Unités en diffusion partielle (souvent des entrepreneurs individuels) : l'existence est vérifiable mais l'adresse peut être masquée, auquel cas le commerçant la saisit.
   - Le code APE (10.71x, 47.24Z…) est conservé comme indice, **jamais** comme motif de refus.
3. **Cache** : réponses stockées 30 jours (`private.sirene_lookups`) pour respecter le quota.
4. **API indisponible** : l'inscription n'est pas bloquée. Le compte démarre en Starter, la demande d'essai reste en attente, un cron réessaie et un examen manuel est ouvert après 24 h d'échec. Aucune vérification n'est jamais considérée comme réussie par défaut.

Le commerçant peut configurer sa boutique en Starter pendant toutes les vérifications : elles conditionnent l'essai, pas l'accès au produit.

### Plusieurs établissements, un seul SIREN

- Chaque établissement (`stores`) peut porter son propre SIRET, qui doit appartenir au **même SIREN** que l'entreprise (contrôle serveur et contrainte).
- Ajouter des établissements dépend de l'offre (`max_stores`), jamais d'un nouvel essai.
- Créer un **second compte** avec un SIREN déjà enregistré reste possible (par exemple pour une autre enseigne), mais uniquement en Starter.

## 4. Registre des essais

```sql
create table private.trial_registry (
  id                       uuid primary key default gen_random_uuid(),
  siren                    char(9) not null unique,          -- verrou « un essai par SIREN »
  first_trial_business_id  uuid,                             -- AUCUNE clé étrangère : survit à la suppression du compte
  business_name_snapshot   text not null,
  trial_started_at         timestamptz not null,
  trial_ends_at            timestamptz not null,
  trial_ended_at           timestamptz,
  trial_status             trial_status not null,            -- 'active','expired','converted','revoked'
  granted_by               text not null,                    -- 'automatic' | 'admin:<user_id>'
  created_at               timestamptz not null default now(),
  check (siren ~ '^[0-9]{9}$'),
  check (trial_ends_at > trial_started_at)
);
```

- Le registre est indépendant de `businesses` : aucune cascade ne peut l'atteindre. La purge d'un compte supprimé ne touche pas `private.*`.
- **Attribution atomique** : `private.grant_trial(business_id)` exécute, dans une transaction,
  `insert into private.trial_registry (...) on conflict (siren) do nothing returning id`.
  Sans ligne retournée, l'essai est refusé. Deux inscriptions simultanées pour le même SIREN donnent exactement un essai, garanti par l'index unique et non par du code applicatif.
  La même transaction crée la ligne `subscriptions` (`source = 'trial'`, plan Solo, `trial_ends_at`).
- Les demandes en cours d'examen vivent dans `private.trial_applications`. Elles ne consomment le SIREN qu'au moment de l'acceptation.

## 5. Vérifications

### Email (Supabase Auth, SMTP Brevo)

- Confirmation obligatoire avant toute demande d'essai (flux PKCE `token_hash` → `/auth/confirm`).
- Lien valable 1 heure, à usage unique ; renvoi limité à 1 par minute et 5 par heure.
- CAPTCHA Cloudflare Turnstile activé **dans la configuration de Supabase Auth** (inscription, connexion, mot de passe oublié). Le jeton est donc vérifié par le serveur d'authentification lui-même.

### Mobile par SMS (Brevo SMS transactionnel)

Supabase Auth ne prend pas Brevo en charge pour les OTP téléphone : la vérification est implémentée par Sweet Link.

| Paramètre | Valeur |
|---|---|
| Code | 6 chiffres, généré par `crypto.randomInt` |
| Stockage | Uniquement un HMAC-SHA256 du code (secret serveur), jamais le code en clair |
| Validité | 10 minutes, usage unique |
| Tentatives | 5 par code, puis code invalidé |
| Renvois | 60 s entre deux envois ; 3 par heure et 5 par jour par numéro ; 10 par jour par compte |
| Pays | Numéros mobiles France et DROM uniquement (`libphonenumber-js`, type `MOBILE`) |
| Anti-SMS-pumping | Turnstile requis avant l'envoi ; plafond global quotidien d'envois (`SMS_DAILY_CAP`) avec alerte admin à 80 % puis coupure à 100 % |
| Comparaison | En temps constant |

Un numéro déjà associé à un essai n'est pas refusé d'office. Il ajoute un signal fort au score (voir §6) et déclenche un contrôle supplémentaire.

En développement local, l'envoi passe par un canal `dev-outbox` (code visible dans Mailpit). Ce canal **refuse de démarrer** si `APP_ENV=production`. En staging, le vrai fournisseur est utilisé, restreint à une liste blanche de numéros de l'équipe.

## 6. Scoring antifraude

### Principes

- Règles déterministes, explicables et **configurables en base** (`private.fraud_rules` : code, poids, actif). On ajuste sans redéployer.
- Aucun signal faible ne peut à lui seul refuser un essai. Les signaux IP sont **plafonnés à 15 points** au total : une IP partagée (boulangerie, opérateur mobile, NAT) ne bloque jamais seule.
- Toute décision défavorable automatique reste **contestable** et donne lieu à un examen humain (RGPD art. 22).
- Les signaux et le score ne sont visibles que de l'équipe Sweet Link.

### Signaux

| Code | Signal | Poids initial |
|---|---|---|
| `SIREN_ALREADY_TRIALED` | SIREN présent dans le registre | **Règle absolue** : essai refusé |
| `SIRET_INACTIVE` | Établissement fermé selon Sirene | Règle : examen manuel |
| `SIRET_NOT_FOUND` | SIRET valide en format mais inconnu de Sirene | Règle : examen manuel |
| `PHONE_SEEN_ON_TRIAL` | Mobile déjà vérifié sur un essai d'un autre SIREN | +40 |
| `EMAIL_SEEN_ON_TRIAL` | Email normalisé déjà utilisé pour un essai (minuscules, alias `+…` retirés, points Gmail ignorés) | +40 |
| `CARD_SEEN` | Empreinte de carte Stripe déjà liée à un autre business (si disponible) | +40 |
| `ADDRESS_MATCH` | Adresse normalisée très proche d'un essai passé (`pg_trgm` ≥ 0,85) | +30 |
| `DEVICE_SEEN` | Identifiant d'appareil déjà vu sur un autre essai | +25 |
| `DISPOSABLE_EMAIL` | Domaine d'email jetable (liste maintenue) | +20 |
| `SIGNUP_VELOCITY` | Plusieurs inscriptions rapprochées depuis le même appareil | +15 |
| `IP_VELOCITY` | Plus de 3 inscriptions depuis le même préfixe IP en 7 jours | +10 (plafond IP : 15) |
| `APE_NOT_FOOD` | Code APE hors alimentaire | +5 (indicatif) |

### Décision

| Score | Décision | Expérience commerçant |
|---|---|---|
| 0–29 | `approved` : essai accordé automatiquement | « Votre essai Solo de 30 jours est activé » |
| 30–59 | `extra_verification` : justificatif demandé (avis de situation Sirene ou Kbis de moins de 3 mois), puis examen | La boutique fonctionne en Starter en attendant |
| 60–89 | `manual_review` | Idem, réponse sous 48 h ouvrées |
| ≥ 90 ou règle absolue | `refused` | Message neutre et lien « Contester cette décision » |

Les seuils sont eux aussi stockés en base.

### Empreinte limitée et non invasive

- Pas de canvas, WebGL, polices ni audio fingerprinting.
- Un identifiant d'appareil aléatoire dans un cookie `httpOnly` signé, posé uniquement sur les pages d'inscription et utilisé uniquement pour la sécurité (finalité à confirmer par le juriste comme exemptée de consentement).
- Agent utilisateur réduit à la famille de navigateur et d'OS.
- IP stockée tronquée (/24 en IPv4, /48 en IPv6) et hachée.

## 7. Données, RGPD et suppression de compte

- Les tables antifraude sont dans le schéma `private`, **non exposé** par l'API Supabase : inaccessibles à tout client navigateur, quelle que soit la RLS. La RLS est tout de même activée, sans aucune policy, en défense en profondeur.
- Email, mobile, IP, appareil et empreinte de carte ne sont stockés que sous forme de **HMAC-SHA256** avec un secret serveur (`FRAUD_HMAC_SECRET`). On peut détecter une réutilisation sans conserver la donnée en clair après suppression du compte.
- Suppression de compte : boutique désactivée, données personnelles purgées après 30 jours. Le registre (SIREN, nom, dates) et les HMAC sont conservés pour la prévention de la fraude (intérêt légitime).
- Durées proposées, **à valider par un juriste** : registre des essais 5 ans après la fin de l'essai ; signaux IP et appareil 12 mois ; journal de sécurité 12 mois ; dossiers d'examen 3 ans.
- Information des utilisateurs : mention courte sous le formulaire d'inscription (« Nous vérifions votre SIRET auprès de l'INSEE et votre numéro par SMS afin de limiter l'essai gratuit à une entreprise ») et section dédiée de la politique de confidentialité.

## 8. Rappels de fin d'essai

Emails Brevo à **J-15, J-5 et J-1**, plus un email le jour du retour à Starter. Ils sont planifiés par `pg_cron` dans l'outbox `notifications`, dédupliqués par la clé unique `(business_id, template, trial_id)`, et non envoyés si le commerçant est déjà passé à une offre payante. Chaque email précise ce qui est conservé (boutique, lien, QR code, données) et ce qui sera désactivé.

## 9. Limitation des abus

| Action | Limite |
|---|---|
| Inscriptions | 5 par heure et 20 par jour par préfixe IP (au-delà : CAPTCHA renforcé et signal, pas de blocage) ; 3 par jour par appareil |
| Envoi SMS | voir §5 |
| Vérification de code | 5 essais par code, 15 par heure par compte |
| Recherche SIRET | 10 par heure par compte |
| Demande de renvoi d'email | 1 par minute, 5 par heure |

Implémentation : `private.check_rate_limit(key, max, window)`. Les clés sont des HMAC, jamais des valeurs en clair.

Journal `private.security_events` : inscription, envois et échecs OTP, recherches Sirene, scores calculés, décisions, dépassements de limites, contestations.

## 10. Administration : « Antifraude / Essais gratuits »

Route `/admin/antifraude`, rôles `superadmin` ou `fraud_reviewer`, MFA obligatoire.

- **Indicateurs (calculés en base, jamais fictifs)** : essais accordés au total, en cours, expirés, convertis en payant, refusés, en attente d'examen, entreprises ayant déjà bénéficié d'un essai.
- **File d'examen** : dossiers `extra_verification` / `manual_review` triés par ancienneté.
- **Dossier** : données Sirene, signaux déclenchés avec leurs poids, historique des vérifications (email, SMS, Sirene), justificatif téléversé (bucket privé, lien signé de 5 minutes), autres comptes liés par signal.
- **Décisions** : accorder l'essai (passe par `private.grant_trial`, donc soumis à l'unicité du SIREN), refuser, demander un justificatif, révoquer un essai frauduleux en cours. Un **motif est obligatoire** et chaque décision est écrite dans `audit_logs` et `security_events`.
- **Registre** : recherche par SIREN et historique complet.

## 11. Tables ajoutées (schéma `private`)

```
trial_registry        (§4)
trial_applications    (id, business_id, siren, siret, status, score, decision, decided_by, decided_at, reason, document_path)
fraud_rules           (code pk, weight, is_enabled, params jsonb)
fraud_thresholds      (decision pk, min_score)
fraud_signals         (id, application_id, code, weight, evidence jsonb, created_at)
identity_fingerprints (id, business_id, kind ('email','phone','device','ip_prefix','card','address'), value_hmac, created_at)
                      -- index (kind, value_hmac) ; conservé après suppression du compte, sans FK
phone_verifications   (id, user_id, phone_hmac, phone_e164_encrypted, code_hmac, expires_at, attempts, consumed_at, created_at)
sirene_lookups        (siret pk, payload jsonb, fetched_at)
security_events       (id, type, business_id, user_id, ip_hmac, device_hmac, metadata jsonb, created_at)
```

## 12. Tests automatisés prévus

| Type | Scénario |
|---|---|
| Unitaire | Luhn SIRET/SIREN (dont La Poste), normalisation email et adresse, mobiles FR/DROM, calcul du score, seuils, plafond des signaux IP |
| Unitaire | Génération et vérification OTP : expiration, 5 tentatives, comparaison en temps constant, cadence de renvoi |
| SQL (pgTAP) | Unicité du SIREN ; un compte supprimé **puis recréé** avec le même SIREN n'obtient pas d'essai ; registre intact après purge |
| SQL (pgTAP) | Aucun rôle `anon` ou `authenticated` ne lit `private.*` ; un commerçant ne voit que le statut de son propre essai |
| SQL (pgTAP) | Droits : Solo avant `trial_ends_at`, Starter juste après, sans exécuter de cron |
| Intégration (connexions parallèles) | 10 `grant_trial` simultanés sur le même SIREN donnent 1 succès et 9 refus |
| Intégration | Deux établissements d'un même SIREN : le second ne déclenche aucun essai ; un SIRET d'un autre SIREN est refusé pour un établissement |
| Intégration | API Sirene indisponible : compte en Starter, demande en attente, aucune approbation implicite |
| E2E (Playwright) | Inscription → email (Mailpit) → SMS (dev-outbox) → essai activé ; fin d'essai simulée par l'horloge de test → Starter, boutique toujours en ligne |

En CI, l'API Sirene est remplacée par des réponses enregistrées. Le staging utilise l'API réelle.

## 13. Mise en œuvre de la phase 4 et écarts

Ce qui est en place : vérification SIRET côté serveur avec pré-remplissage, confirmation d'email, code SMS (HMAC du code, 10 minutes, 5 tentatives, comparaison en temps constant, cadences et plafond global), demande d'essai avec signaux et seuils lus en base, attribution atomique, statut sans score pour le commerçant, contestation qui ouvre un ticket de support. Les limites du §9 sont appliquées.

Écarts assumés :

- **`ADDRESS_MATCH`** compare un HMAC de l'adresse normalisée (égalité exacte), pas une similarité `pg_trgm` : une similarité exigerait de conserver l'adresse en clair dans `private`. La normalisation (minuscules, accents, abréviations de voie) absorbe les variantes courantes. À rediscuter si les contournements par variante d'adresse apparaissent.
- **Mobile en attente** : stocké chiffré (AES-256-GCM) avec une clé dérivée de `FRAUD_HMAC_SECRET` par HKDF, au lieu d'une clé distincte. Il est effacé de l'attente une fois vérifié ; seul le HMAC sert à l'antifraude.
- **Sirene en développement** : `SIRENE_CHANNEL=fixtures` renvoie des réponses enregistrées pour des SIRET fictifs (SIREN commençant par `000`). Le garde-fou de démarrage refuse ce canal hors développement.
- **Empreintes** : elles ne sont enregistrées dans `identity_fingerprints` qu'à l'attribution d'un essai. Une demande refusée ou en attente ne « pollue » pas le registre d'un tiers.
- **Inscriptions par IP** : au-delà de 5 par heure ou 20 par jour, l'événement est journalisé (`signup_ip_limit`) et l'IP alimente `IP_VELOCITY`, sans blocage. Seule la limite par appareil (3 par jour) bloque.
- **Sirene indisponible** : la demande reste `pending` avec le motif `sirene_indisponible`. Le commerçant peut relancer. La nouvelle tentative automatique et l'examen manuel après 24 h ne sont pas encore faits.

Non testé faute de comptes : API Sirene réelle, SMS Brevo réels, SMTP Brevo.

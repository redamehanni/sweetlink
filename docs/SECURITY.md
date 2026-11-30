# Sweet Link — Sécurité multi-tenant

> Décisions de la phase 1, mises en œuvre en phase 2.
> Le filtrage dans le navigateur n'est jamais une protection. Chaque lecture et chaque écriture est contrôlée par Postgres.

## 1. Principe

Toutes les boulangeries partagent la même base. Chaque ligne métier porte `business_id`. Un utilisateur n'accède qu'aux entreprises dont il est membre dans `business_members`.

Le navigateur n'envoie jamais un `business_id` auquel le serveur ferait confiance seul. Les politiques comparent ce champ à `private.is_member(business_id)`, qui lit `auth.uid()`.

La clé `service_role` contourne la RLS. Elle n'existe que dans `SUPABASE_SERVICE_ROLE_KEY`, lue par `src/lib/supabase/admin.ts`, marqué `server-only`. Elle n'a pas le préfixe `NEXT_PUBLIC_`.

## 2. Ce qu'un commerçant ne peut pas faire

Un membre de l'entreprise A ne peut pas :

- lire les commandes, paiements, factures ou abonnements de B ;
- modifier une commande par une écriture directe (le rôle authentifié n'a pas `UPDATE` sur `orders`) ni changer le statut d'une commande de B (`transition_order_status` répond `acces_refuse`) ;
- modifier ou supprimer les produits, établissements ou horaires de B ;
- changer le `business_id` d'une de ses lignes pour la rattacher à B (déclencheur `reject_business_id_change`, code `42501`) ;
- créer une disponibilité qui mélange un produit de A et un établissement de B (clé étrangère composite) ;
- poser un SIRET d'établissement dont le SIREN n'est pas celui de l'entreprise (déclencheur `enforce_store_siren`) ;
- s'ajouter lui-même à l'entreprise B, ni se promouvoir administrateur plateforme ;
- appeler `grant_trial`, `evaluate_trial_application` ou `check_rate_limit`.

Le rôle `staff` lit le catalogue et peut faire avancer une commande. Il ne modifie ni les prix ni les horaires. Seuls `owner` et `manager` écrivent le catalogue et les établissements. Seul `owner` modifie la fiche entreprise et les membres.

## 3. Public et privé

| Donnée | Anonyme | Membre | Serveur (`service_role`) |
|---|---|---|---|
| `business_public` | boutiques publiées | oui | oui |
| `businesses` | aucun droit | sa ou ses entreprises | oui |
| Produits, catégories, thèmes | uniquement le publié d'une boutique publiée | tout le sien | oui |
| Commandes, paiements, créneaux réservés | aucun droit | les siens | oui |
| Abonnements, factures | aucun droit | le propriétaire | oui |
| Schéma `private` (essais, signaux, compteurs, limites) | non exposé par l'API | non exposé | oui |

Les politiques destinées au rôle `anon` n'appellent que `private.is_public_business`. Elles n'appellent pas `is_member` : le rôle anonyme n'a pas le droit d'exécuter cette fonction.

Les tables `notifications`, `audit_logs`, `incidents`, `stripe_events`, `stripe_accounts` et `billing_customers` ont la RLS forcée et aucun droit pour `anon` ni `authenticated`.

Le schéma `private` n'est pas dans `api.schemas`. L'API répond 404 sur `trial_registry`.

## 4. Commandes et droits

Il n'y a pas de politique d'insertion ni de mise à jour directe sur `orders`. Le changement de statut passe par `public.transition_order_status`.

Matrice commerçant : `new → confirmed|cancelled`, `confirmed → preparing|cancelled`, `preparing → ready|cancelled`, `ready → picked_up|cancelled`. Les statuts `pending_payment` et `refunded` sont réservés au système.

Un appel authentifié est forcé à l'acteur `merchant`. La fonction vérifie l'appartenance avant d'écrire.

**Commande client (phase 6).** `private.place_order` est `security definer`. Son enveloppe `public.place_order` exige le rôle service et n'a aucun droit d'exécution pour `anon` ni `authenticated`. Elle est appelée par la Server Action `passerCommande` :

- Le formulaire n'envoie que l'adresse de la boutique, une clé d'idempotence, le créneau, les coordonnées et des identifiants de produits, de choix et des quantités. Aucun prix ni identifiant de boutique n'est accepté du navigateur.
- Avant l'appel : validation Zod, au plus 10 commandes par adresse IP en 10 minutes et 5 par email en une heure.
- Postgres revérifie tout : boutique publiée, établissement actif, droits de l'offre, produit en ligne de cette boutique, choix disponibles, créneau dans la grille, capacité, quotas, quantité maximale.

**Suivi de commande.** La page `/[slug]/commande/[jeton]` est accessible par un jeton UUID aléatoire. `public.commande_publique` ne renvoie ni email, ni téléphone, ni nom de famille. Le proxy pose `X-Robots-Tag: noindex` et `Referrer-Policy: no-referrer` sur ces chemins, pour que le jeton ne fuie pas vers un site tiers.

**Publication.** `publier_boutique` et `terminer_etape_horaires` vérifient que l'appelant est propriétaire (`42501` sinon). Les créneaux d'une boutique non publiée ne sont pas listés pour un visiteur.

**Limite.** Pas encore de CAPTCHA sur la commande : Turnstile n'est pas configuré.

## 5. Administrateurs Sweet Link

`platform_admins` distingue `superadmin`, `support` et `fraud_reviewer`. Un utilisateur ne peut pas s'y inscrire : aucun droit d'insertion n'est accordé au rôle `authenticated`.

Les actions d'administration passeront par le serveur, avec le rôle de service, après vérification de `private.is_platform_admin()` et, plus tard, du second facteur (AAL2). L'interface d'administration est la phase 13.

## 6. Création d'entreprise et inscription (phase 4)

Aucune politique n'autorise un client à insérer dans `businesses`. L'entreprise, le membre propriétaire et le premier établissement sont créés dans une seule transaction par `private.create_business_for_owner`, appelée uniquement par le serveur avec le rôle service, après une nouvelle consultation de Sirene. Le SIREN, l'état Sirene et le code APE ne viennent jamais du formulaire. La fonction exige un email confirmé et un mobile vérifié.

**Droits par colonne.** La policy de mise à jour de `businesses` laisse le propriétaire modifier sa ligne. Depuis la phase 4, le rôle `authenticated` n'a plus le droit `UPDATE` global : seules les colonnes de présentation et de contact lui sont accordées. SIREN, SIRET, `siret_verified_at`, statut, slug et code APE ne changent que par le serveur. Sur `profiles`, seul `full_name` est modifiable ; le mobile vérifié est écrit par `confirm_phone_code`.

**Fonctions.** Les fonctions de la phase 4 (`create_business_for_owner`, `issue_phone_code`, `phone_code_attempt`, `confirm_phone_code`, `request_trial`, `log_security_event`, cache Sirene) vérifient elles-mêmes le rôle service (`private.exiger_role_service`) et n'ont pas de droit d'exécution pour `anon` ni `authenticated`. Seules `my_trial_status` (statut sans score ni signal) et `contest_trial_decision` sont appelables par le propriétaire.

**Proxy** (`src/proxy.ts`). Il rafraîchit la session avec `getUser`, renvoie vers `/connexion` toute visite de `/app` ou `/onboarding` sans session, et pose `X-Robots-Tag: noindex` sur les chemins privés. Ce n'est qu'un confort de navigation : chaque page et chaque action relit l'utilisateur côté serveur.

**Redirections.** `cheminInterne` n'accepte qu'un chemin interne commençant par une seule barre : pas de redirection ouverte après connexion ou confirmation.

**CAPTCHA.** Turnstile est vérifié par Supabase Auth pour l'inscription, la connexion, le renvoi d'email et le mot de passe oublié, et par le serveur Sweet Link avant chaque envoi de SMS.

**Cookie d'appareil.** Identifiant aléatoire signé par HMAC, `httpOnly`, `SameSite=Lax`, un an, posé seulement sur `/inscription` et `/onboarding`. Il ne sert qu'à la sécurité et n'est stocké en base que sous forme de HMAC.

**Messages.** Connexion, renvoi d'email et mot de passe oublié répondent de façon neutre : on ne révèle pas si un compte existe. Un refus d'essai affiche un message neutre ; le score et les signaux ne quittent jamais le schéma `private`.

## 7. Preuves

- `npm run test:db` — 163 tests pgTAP : isolation A/B, visiteur, boutique publiée, essai, score, limite de débit, droits par colonne, onboarding, catalogue, commandes et créneaux.
- `npm run test:isolation` — les mêmes garanties par l'API PostgREST, avec deux utilisateurs réels et la clé anonyme, dont l'appel direct refusé de `place_order` et le suivi sans données personnelles.
- `npm run test:essais` — 10 demandes d'essai simultanées sur un même SIREN donnent un seul essai.
- `npm run test:creneaux` — 20 commandes simultanées sur 5 places donnent 5 commandes ; 5 envois de la même clé donnent une seule commande.

Ces commandes doivent rester vertes après chaque migration. On ne retire pas une politique pour faire passer un test.

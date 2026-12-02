# Sweet Link — Audit & roadmap (nouvelle vision)

> Document de travail, arbitré le 30/11/2026. Référence : `docs/VISION.md`.

Document de travail pour arbitrage. **Aucun développement engagé.**  
Date : 30 novembre 2026. Phases 1 à 7 : livrées et vérifiées.

---

## Les trois piliers

1. **Comptoir digital** — Instagram → catalogue → panier → commande → retrait → dashboard commerçant.  
2. **Marketing flash** — intention commerciale → paramètres → campagne → page dédiée → visuel Instagram → suivi.  
3. **Intelligence commerciale (V3)** — suggestions et analyse ; **ne calcule jamais** prix, stocks, paiements ni sécurité.

**Principe directeur :** simplicité, modulaire, une seule expérience cohérente Scrap Cooking. Pas d’usine à fonctionnalités.

---

## Synthèse de l’audit

### Déjà solide (ne pas reconstruire)

| Bloc | État |
|------|------|
| Auth, onboarding, essai, RLS multi-tenant | OK |
| Catalogue, options, import modèle | OK |
| Vitrine, panier, créneaux, `place_order` | OK — paiement au retrait uniquement |
| Dashboard commandes (phase 7) | OK |
| Direction Scrap Cooking | OK |

Points forts conservés : prix **recalculés en SQL**, réservation créneaux / quotas **atomique**, snapshot des lignes, isolation par `business_id` et clés composites.

### Schéma sans produit

- Tables `preorder_campaigns` / `preorder_items` : **non branchées** au code ni à `place_order`.
- Stripe, Billing, `payments` : tables + env, **pas d’intégration**.
- Flag `preorders` dans les plans : sans UI ni garde métier.

### Absent aujourd’hui

Moteur promo, page campagne, attribution commande ↔ offre, templates Instagram 1080×1920, stats campagnes, assistant IA, fidélité.

### Verdict compatibilité

Le **pilier 1** est réutilisable. Les piliers 2 et 3 exigent d’**étendre `place_order`** et un **moteur campagnes unifié**. Garder `preorder_*` en parallèle d’un nouveau système flash créerait de la dette.

---

## Choix proposés (à valider)

- **Un seul moteur « campagnes »** (flash + saisonnier = intentions / presets sur le même socle).
- **MVP** : marketing flash + retrait ; **Stripe Connect juste après**.
- **Moteur graphique** : templates Scrap Cooking **déterministes** (pas d’IA obligatoire). IA graphique = V3 optionnelle.
- **IA commerciale** = V3 uniquement ; elle **propose**, les moteurs applicatifs **appliquent**.

---

## Fondations à adapter (ciblées)

1. Étendre **`place_order`** : offre active, prix serveur, réservation limite offre, snapshot, lien commande ↔ campagne.  
2. **Unifier le schéma** campagnes (évolution de `preorder_*`, pas deux systèmes).  
3. **UI quotas journaliers** (déjà en SQL, pas d’écran aujourd’hui).  
4. Expiration des campagnes + libération des réservations.  
5. Rendu visuel 1080×1920 (ex. `next/og` ou canvas serveur).  

**Ne pas toucher** : matrice des statuts, RLS, panier (ids seulement), Scrap Cooking, règles multi-tenant.

---

## Risques clés & garde-fous

| Risque | Mitigation MVP |
|--------|----------------|
| Cumul de promos | Une seule offre par ligne / commande |
| « X premiers acheteurs » | Compteur SQL atomique (comme les créneaux) |
| Expiration | Contrôle dans `place_order` + cron |
| Prix manipulé | Jamais faire confiance au navigateur |
| Concurrence | Une transaction, annulation libère créneau + quota offre |
| Multi-tenant | RLS, jamais de `business_id` client |

---

## Ce qu’on ne fait pas (volontairement)

- 7 types d’offres le jour 1 → **3 intents MVP** seulement.  
- Fidélité complète, marketplace, POS, stocks avancés, IA avant données réelles.  
- Éditeur de thèmes lourd avant le flash (branding léger plus tard).

**3 intents MVP proposés :** invendus du jour · promo limitée aux X prochains · happy hour (plage horaire).

---

## Roadmap révisée

### MVP — lancement commerçants

| Phase | Contenu | Validation courte |
|-------|---------|-------------------|
| **1–7** | Comptoir actuel | Déjà fait |
| **8** | Fondations campagnes + extension `place_order` + quotas UI | Pas de régression retrait ; tests concurrence / isolation |
| **9** | Flash MVP (3 intents, page campagne, suivi) | Lancement &lt; 2 min ; prix et limites corrects |
| **10** | Visuels Instagram (templates Scrap Cooking, PNG) | Visuel sans IA, infos exactes |
| **11** | Stripe Connect (test) | Webhooks, pas de double commande |

### V2 — après premiers retours terrain

| Phase | Contenu |
|-------|---------|
| **12** | Branding boutique léger (ex-éditeur allégé) |
| **13** | Abonnements Stripe Billing + entitlements |
| **14** | Multi-établissements (UI) |
| **15** | Plus d’intents + saisonnier sur **même moteur** |
| **16** | Admin plateforme |
| **17** | Site vitrine Sweet Link + légal |

### V3 — intelligence

| Phase | Contenu |
|-------|---------|
| **18** | Stats campagnes (sans LLM) |
| **19** | Assistant commercial (suggestions seulement) |
| **20** | IA graphique optionnelle |
| **21** | E2E, perf, sécurité, production |

### Correspondance ancienne roadmap

- Ancienne phase 8 (éditeur) → **12** allégée  
- Ancienne 9 Stripe → **11**  
- Ancienne 10 multi → **14**  
- Ancienne 11 Billing → **13**  
- Ancienne 12 précommandes + QR → **8, 9, 10, 15**  
- Ancienne 13–15 → **16, 17, 21**

---

## MVP / V2 / V3 en une phrase

- **MVP :** comptoir fiable + 3 flash + page + visuel partageable + Stripe test.  
- **V2 :** plus d’offres, saisonnier, multi-magasins, abonnements, admin.  
- **V3 :** analytics, assistant IA, enrichissement graphique optionnel.

---

## Décisions à trancher (checklist)

- [ ] Séquence : flash + retrait **avant** Stripe ?  
- [ ] Moteur campagnes **unique** ?  
- [ ] Trio MVP : invendus / flash X / happy hour — ou autre ?  
- [ ] Campagnes sur **Starter gratuit** ou **Solo payant** seulement ?  
- [ ] Visuels MVP : Stories 1080×1920 seulement, ou aussi carré + PDF A5 ?  
- [ ] Migration : faire évoluer `preorder_*` ou nouvelles tables ?  
- [ ] Libellé dashboard : « Campagnes », « Offres flash » ou « Marketing » ?  

---

## Après ton feu vert

Mise à jour de `docs/VISION.md`, `PROGRESS.md`, `docs/ARCHITECTURE.md` — puis spécification SQL / contrats `place_order` avant la moindre implémentation flash.

---

*Sweet Link — document interne. Ne pas confondre avec une promesse produit tant que les arbitrages ne sont pas validés.*
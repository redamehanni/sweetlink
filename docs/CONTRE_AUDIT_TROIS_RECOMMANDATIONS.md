# Sweet Link — Contre-audit des trois recommandations

Document indépendant, fondé sur le code du dépôt (novembre 2026).  
**Aucune modification de code.** Destiné à partage avec un tiers pour arbitrage.

> Document de travail, arbitré le 30/11/2026. Référence : `docs/VISION.md`. Le modèle économique a changé depuis (5,99 € HT/mois + 2 %) : la mention « pas de commission » ci-dessous est caduque.

---

## Méthode

Confrontation aux éléments réels : `private.place_order`, schéma `orders` / `order_items`, tables `preorder_*`, RLS, tests pgTAP (~1 689 lignes), scripts `test-creneaux-paralleles` et `test-isolation-api`, Vitest.  
**Constat :** pas de CI GitHub (`.github` absent) — les tests sont lancés manuellement.

### État technique (rappel)

- Prix recalculés en SQL ; idempotence ; réservation créneau + quotas produit atomiques.
- Paiement pilote : `at_pickup` + `payment_status = unpaid` ; **aucun passage à `paid` au retrait** (vérifié dans le code).
- `preorder_*` : FK sur commandes/lignes, RLS OK, **non branchées à `place_order`**.
- `preorder_items.quantity_reserved` : modifiable directement par owner/manager (RLS) — risque si réutilisé sans fonctions SQL.
- Stripe / `payments` : schéma + transitions `stripe` préparés, **zéro intégration** dans `src/`.

---

## Point 1 — Avancer sécurité et tests (phases 8–11)

### Verdict : **pertinent** (formulation roadmap ambiguë ; pratique déjà partielle)

L’autre assistant a raison : mettre « Sécurité » en phase 21 laisse croire qu’on développe les campagnes sans garde-fous. **Faux en intention** : les phases 1–7 ont déjà pgTAP + concurrence. **Vrai en risque** : pas de CI, et les campagnes ajoutent une **deuxième réservation** dans `place_order` — la libération à l’annulation doit aussi toucher l’offre, sinon les « X premiers » se vident mal.

### Recommandation

| Phase | Obligatoire | Peut attendre |
|-------|-------------|----------------|
| **8** | pgTAP : prix offre en base, offre expirée/autre tenant refusée, une offre/commande, annulation libère créneau + quota + offre, non-régression panier classique ; script concurrence type `test-creneaux` sur limite d’offre ; isolation campagnes dans `01_isolation.sql` ; **CI minimale** (`npm test`, `typecheck`, `supabase test db`) | — |
| **9** | Vitest règles des 3 intents (fuseau, happy hour) ; 1 cas pgTAP par intent | E2E lourd |
| **10** | Vitest données visuel = DB ; refus visuel si campagne non publiée | Tests visuels pixel-perfect |
| **Avant pilote** | **1** parcours navigateur vitrine → offre → commande (360 px WebView) | — |
| **21** | Charge, perf, audit externe, prod | Pas « sécurité fondamentale » reportée ici |

**Risque à éviter :** transformer chaque phase en usine QA — tester **les règles qui protègent argent et données** là où elles vivent (SQL + concurrence), pas tout le reste.

### Roadmap

- Phase 21 : retirer « sécurité fondamentale » → « charge, perf, audit externe ».
- Phases 8–9 : liste explicite de tests obligatoires (voir tableau).

---

## Point 2 — Stripe Connect hors MVP initial

### Verdict : **pertinent** (nuance : absents / no-shows)

**Technique :** pas de nécessité d’intégrer Connect pour le pilote — retrait déjà bout en bout.  
**Commercial :** le revenu Sweet Link = **abonnements** (ARCHITECTURE D13, pas de commission ventes) → Connect = confort client, pas monétisation pilote.

**Contre-argument sérieux (souvent oublié) :** sur flash / invendus, paiement au retrait = **réservation sans encaissement** → stocks bloqués, invendus jetés. Mitigations MVP sans Stripe : `max_per_order`, fenêtre courte, annulation « absent » (`ready` → `cancelled` déjà dans la matrice).

**Dette technique si report :** faible **si** phase 8 prévoit : libération unique (annulation + future expiration), statut initial selon `payment_mode`, lignes avec prix catalogue + prix appliqué + remise ; stats **sans** `payment_status` pour le CA au retrait.

### Recommandation

- **Pilote MVP :** phases 1–10, retrait uniquement.
- **Connect :** après pilote — déclencheur = taux d’absence élevé **ou** demande explicite commerçants.
- **Billing (abonnements)** peut précéder Connect pour conversion essai → payant.
- Phase 11 documentée comme « post-pilote », pas bloquante au lancement terrain.

---

## Point 3 — Suivi campagnes au MVP

### Verdict : **partiellement pertinent** (suivi oui ; « CA généré » mal défini = mensonge)

Trois notions **distinctes** :

| Notion | MVP honnête ? | Comment |
|--------|----------------|---------|
| **Attribution technique** | Oui | Ligne liée à la campagne si **prix offre appliqué par `place_order`** ; `orders.campaign_id` + ligne : id article campagne, prix catalogue, prix appliqué, remise. **Par ligne**, pas panier entier. |
| **Mesure CA** | Oui, avec libellés | « Montant commandé via l’offre » (non annulées) ; **« Montant retiré »** (`picked_up` uniquement) = proxy encaissement au retrait ; **« Remise accordée »** = coût promo (souvent absent des reco tiers). Ne pas utiliser `payment_status` (reste `unpaid`). |
| **Efficacité marketing réelle** | Non | Cannibalisation / « aurait acheté quand même » → V2/V3, période témoin. Vocabulaire : **« commandes via l’offre »**, jamais « générées ». |

**Annulations :** exclues des totaux CA, compteur séparé ; libération offre.  
**Remboursements :** N/A au retrait aujourd’hui.  
**Retrait partiel :** modèle inexistant — ne pas complexifier le MVP.

### Suivi minimal proposé (1 carte / campagne)

Statut · Pièces écoulées / offertes · Montant retiré · Remise accordée · Annulations — agrégat SQL sur données phase 8.

---

## Tableau décisions

| Décision | Avis tiers | Verdict contre-audit | Décision recommandée |
|----------|------------|----------------------|----------------------|
| Tests & sécurité en 8–11 | Oui | Pertinent ; CI manquante | Garde-fous par phase + CI phase 8 + 1 E2E avant pilote |
| Connect hors MVP | Oui | Pertinent ; gérer no-shows | Pilote retrait ; Connect post-pilote ; Billing avant Connect si besoin |
| Suivi campagnes MVP | Commandes, CA, qtés, statut | Partiel | Carte honnête par ligne ; « via l’offre » ; efficacité réelle en V3 |

---

## Synthèse sur la qualité des trois recommandations

**Bonnes recommandations, classiques et utiles** — à intégrer avec précisions issues du code :

1. Tests déjà culture projet, mais **pas de CI** → le vrai trou.  
2. **`payment_status`** incohérent au retrait → toute métrique « CA » doit être explicitée.  
3. **No-shows** = argument fort *contre* le report de Connect sur offres limitées, pas *pour* Connect systématique en MVP.  
4. Connect ≠ revenu plateforme (abonnements d’abord).

---

*Sweet Link — document de travail. Ne engage pas le produit tant que les arbitrages propriétaire ne sont pas validés.*
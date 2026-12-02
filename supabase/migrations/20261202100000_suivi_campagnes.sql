-- Phase 9 : droit « campagnes » lisible par l'interface et carte de suivi
-- (docs/VISION.md §3). Aucune écriture : les campagnes restent écrites par les
-- fonctions de la phase 8.

create function public.droit_campagnes(p_business uuid)
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_catalog
as $$
  select private.is_member(p_business) and private.droit_campagnes(p_business);
$$;

-- Indicateurs par campagne, calculés sur les seules lignes au prix de l'offre.
-- security invoker : la RLS de l'appelant s'applique aux campagnes et commandes.
create function public.bilans_campagnes(p_business uuid)
returns table (
  campaign_id uuid,
  commandes integer,
  pieces integer,
  montant_commande_cents integer,
  montant_retire_cents integer,
  remise_cents integer,
  annulations integer,
  absences integer
)
language sql
stable
security invoker
set search_path = public, pg_catalog
as $$
  select
    c.id,
    (count(distinct o.id) filter (where o.status not in ('cancelled', 'refunded')))::integer,
    coalesce(sum(oi.quantity) filter (where o.status not in ('cancelled', 'refunded')), 0)::integer,
    coalesce(sum(oi.line_total_cents) filter (where o.status not in ('cancelled', 'refunded')), 0)::integer,
    coalesce(sum(oi.line_total_cents) filter (where o.status = 'picked_up'), 0)::integer,
    coalesce(sum((oi.regular_unit_price_cents - oi.unit_price_cents) * oi.quantity)
      filter (where o.status not in ('cancelled', 'refunded')), 0)::integer,
    (count(distinct o.id) filter (where o.status = 'cancelled'))::integer,
    (count(distinct o.id) filter (where o.cancel_reason = 'no_show'))::integer
  from public.campaigns c
  left join public.orders o on o.campaign_id = c.id and o.business_id = c.business_id
  left join public.order_items oi on oi.order_id = o.id and oi.campaign_item_id is not null
  where c.business_id = p_business
  group by c.id;
$$;

revoke all on function public.droit_campagnes(uuid) from public, anon, authenticated;
revoke all on function public.bilans_campagnes(uuid) from public, anon, authenticated;

grant execute on function public.droit_campagnes(uuid) to authenticated, service_role;
grant execute on function public.bilans_campagnes(uuid) to authenticated, service_role;

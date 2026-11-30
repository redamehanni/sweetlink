-- Isolation multi-tenant. Le filtrage se fait dans Postgres, pas dans l'application.
-- anon n'a pas le droit de lire public.businesses : les colonnes sensibles
-- (SIRET, SIREN, courriel) passeraient sinon au travers de la RLS.

create function private.is_public_business(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (
    select 1
    from public.businesses
    where id = target
      and status = 'published'
      and deleted_at is null
  );
$$;

create or replace function private.enforce_reserved_slug()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
begin
  if exists (select 1 from public.reserved_slugs where slug = new.slug) then
    raise exception 'slug_reserve' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

do $$
declare
  nom text;
begin
  for nom in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', nom);
    execute format('alter table public.%I force row level security', nom);
  end loop;
  for nom in select tablename from pg_tables where schemaname = 'private'
  loop
    execute format('alter table private.%I enable row level security', nom);
    execute format('alter table private.%I force row level security', nom);
  end loop;
end;
$$;

-- Profils et entreprises ----------------------------------------------------

create policy profiles_select_soi on public.profiles
  for select to authenticated
  using (id = auth.uid());

create policy profiles_update_soi on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy businesses_select_membre on public.businesses
  for select to authenticated
  using (private.is_member(id));

create policy businesses_update_proprietaire on public.businesses
  for update to authenticated
  using (private.has_role(id, array['owner']::public.member_role[]))
  with check (private.has_role(id, array['owner']::public.member_role[]));

create policy members_select on public.business_members
  for select to authenticated
  using (private.is_member(business_id));

create policy members_insert_proprietaire on public.business_members
  for insert to authenticated
  with check (private.has_role(business_id, array['owner']::public.member_role[]));

create policy members_update_proprietaire on public.business_members
  for update to authenticated
  using (private.has_role(business_id, array['owner']::public.member_role[]))
  with check (private.has_role(business_id, array['owner']::public.member_role[]));

create policy members_delete_proprietaire on public.business_members
  for delete to authenticated
  using (private.has_role(business_id, array['owner']::public.member_role[]));

create policy admins_select_soi on public.platform_admins
  for select to authenticated
  using (user_id = auth.uid());

-- Établissements ------------------------------------------------------------

create policy stores_select_membre on public.stores
  for select to authenticated
  using (private.is_member(business_id));

create policy stores_select_public on public.stores
  for select to anon
  using (is_active and private.is_public_business(business_id));

create policy stores_write on public.stores
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy hours_select_membre on public.store_hours
  for select to authenticated
  using (private.is_member(business_id));

create policy hours_select_public on public.store_hours
  for select to anon
  using (
    exists (
      select 1 from public.stores s
      where s.id = store_hours.store_id
        and s.is_active
        and private.is_public_business(s.business_id)
    )
  );

create policy hours_write on public.store_hours
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy exceptions_select_membre on public.pickup_exceptions
  for select to authenticated
  using (private.is_member(business_id));

create policy exceptions_select_public on public.pickup_exceptions
  for select to anon
  using (
    private.is_public_business(business_id)
    and exists (
      select 1 from public.stores s
      where s.id = pickup_exceptions.store_id and s.is_active
    )
  );

create policy exceptions_write on public.pickup_exceptions
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy slots_select_membre on public.pickup_slots
  for select to authenticated
  using (private.is_member(business_id));

-- Catalogue -----------------------------------------------------------------

create policy templates_categories_select on public.catalog_template_categories
  for select to anon, authenticated
  using (true);

create policy templates_products_select on public.catalog_template_products
  for select to anon, authenticated
  using (true);

create policy categories_select_membre on public.product_categories
  for select to authenticated
  using (private.is_member(business_id));

create policy categories_select_public on public.product_categories
  for select to anon
  using (is_visible and private.is_public_business(business_id));

create policy categories_write on public.product_categories
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy products_select_membre on public.products
  for select to authenticated
  using (
    private.is_member(business_id)
    or (status = 'active' and private.is_public_business(business_id))
  );

create policy products_select_public on public.products
  for select to anon
  using (status = 'active' and private.is_public_business(business_id));

create policy products_write on public.products
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy images_select on public.product_images
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
    )
  );

create policy images_write on public.product_images
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy options_select on public.product_options
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_options.product_id
    )
  );

create policy options_write on public.product_options
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy option_values_select on public.product_option_values
  for select to anon, authenticated
  using (
    exists (
      select 1
      from public.product_options o
      join public.products p on p.id = o.product_id
      where o.id = product_option_values.option_id
    )
  );

create policy option_values_write on public.product_option_values
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy availability_select_membre on public.product_store_availability
  for select to authenticated
  using (private.is_member(business_id));

create policy availability_select_public on public.product_store_availability
  for select to anon
  using (
    is_available
    and exists (
      select 1 from public.products p
      where p.id = product_store_availability.product_id
        and p.status = 'active'
        and private.is_public_business(p.business_id)
    )
  );

create policy availability_write on public.product_store_availability
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy usage_select on public.product_daily_usage
  for select to authenticated
  using (private.is_member(business_id));

-- Commandes : aucune écriture directe. Les statuts passent par la fonction. --

create policy orders_select on public.orders
  for select to authenticated
  using (private.is_member(business_id));

create policy order_items_select on public.order_items
  for select to authenticated
  using (private.is_member(business_id));

create policy order_history_select on public.order_status_history
  for select to authenticated
  using (private.is_member(business_id));

create policy payments_select on public.payments
  for select to authenticated
  using (private.is_member(business_id));

-- Abonnements : lecture réservée au propriétaire. -----------------------

create policy plans_select on public.subscription_plans
  for select to anon, authenticated
  using (is_public and is_active);

create policy subscriptions_select_proprietaire on public.subscriptions
  for select to authenticated
  using (private.has_role(business_id, array['owner']::public.member_role[]));

create policy invoices_select_proprietaire on public.invoices
  for select to authenticated
  using (private.has_role(business_id, array['owner']::public.member_role[]));

-- Précommandes et thème -----------------------------------------------------

create policy campaigns_select_membre on public.preorder_campaigns
  for select to authenticated
  using (private.is_member(business_id));

create policy campaigns_select_public on public.preorder_campaigns
  for select to anon
  using (status = 'published' and private.is_public_business(business_id));

create policy campaigns_write on public.preorder_campaigns
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy campaign_stores_select_membre on public.preorder_campaign_stores
  for select to authenticated
  using (private.is_member(business_id));

create policy campaign_stores_select_public on public.preorder_campaign_stores
  for select to anon
  using (
    exists (
      select 1 from public.preorder_campaigns c
      where c.id = preorder_campaign_stores.campaign_id
        and c.status = 'published'
        and private.is_public_business(c.business_id)
    )
  );

create policy campaign_stores_write on public.preorder_campaign_stores
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy preorder_items_select_membre on public.preorder_items
  for select to authenticated
  using (private.is_member(business_id));

create policy preorder_items_select_public on public.preorder_items
  for select to anon
  using (
    exists (
      select 1 from public.preorder_campaigns c
      where c.id = preorder_items.campaign_id
        and c.status = 'published'
        and private.is_public_business(c.business_id)
    )
  );

create policy preorder_items_write on public.preorder_items
  for all to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy themes_select_membre on public.storefront_themes
  for select to authenticated
  using (private.is_member(business_id));

create policy themes_select_public on public.storefront_themes
  for select to anon
  using (kind = 'published' and private.is_public_business(business_id));

create policy themes_write_brouillon on public.storefront_themes
  for all to authenticated
  using (
    kind = 'draft'
    and private.has_role(business_id, array['owner', 'manager']::public.member_role[])
  )
  with check (
    kind = 'draft'
    and private.has_role(business_id, array['owner', 'manager']::public.member_role[])
  );

-- Support -------------------------------------------------------------------

create policy tickets_select on public.support_tickets
  for select to authenticated
  using (private.is_member(business_id));

create policy tickets_insert on public.support_tickets
  for insert to authenticated
  with check (opened_by = auth.uid() and private.is_member(business_id));

create policy tickets_update on public.support_tickets
  for update to authenticated
  using (private.has_role(business_id, array['owner', 'manager']::public.member_role[]))
  with check (private.has_role(business_id, array['owner', 'manager']::public.member_role[]));

create policy messages_select on public.support_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.support_tickets t
      where t.id = support_messages.ticket_id
        and private.is_member(t.business_id)
    )
  );

create policy messages_insert on public.support_messages
  for insert to authenticated
  with check (
    author_user_id = auth.uid()
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id
        and private.is_member(t.business_id)
    )
  );

-- Droits --------------------------------------------------------------------

revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema private to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all tables in schema private to service_role;
grant execute on all functions in schema public to service_role;
grant execute on all functions in schema private to service_role;

grant select on public.business_public to anon, authenticated;

grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;

grant select, update on public.businesses to authenticated;

grant select, insert, update, delete on public.business_members to authenticated;
grant select on public.platform_admins to authenticated;

grant select on public.stores to anon, authenticated;
grant insert, update, delete on public.stores to authenticated;

grant select on public.store_hours to anon, authenticated;
grant insert, update, delete on public.store_hours to authenticated;

grant select on public.pickup_exceptions to anon, authenticated;
grant insert, update, delete on public.pickup_exceptions to authenticated;

grant select on public.pickup_slots to authenticated;

grant select on public.catalog_template_categories to anon, authenticated;
grant select on public.catalog_template_products to anon, authenticated;

grant select on public.product_categories to anon, authenticated;
grant insert, update, delete on public.product_categories to authenticated;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

grant select on public.product_images to anon, authenticated;
grant insert, update, delete on public.product_images to authenticated;

grant select on public.product_options to anon, authenticated;
grant insert, update, delete on public.product_options to authenticated;

grant select on public.product_option_values to anon, authenticated;
grant insert, update, delete on public.product_option_values to authenticated;

grant select on public.product_store_availability to anon, authenticated;
grant insert, update, delete on public.product_store_availability to authenticated;

grant select on public.product_daily_usage to authenticated;

grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select on public.order_status_history to authenticated;
grant select on public.payments to authenticated;

grant select on public.subscription_plans to anon, authenticated;
grant select on public.subscriptions to authenticated;
grant select on public.invoices to authenticated;

grant select on public.preorder_campaigns to anon, authenticated;
grant insert, update, delete on public.preorder_campaigns to authenticated;
grant select on public.preorder_campaign_stores to anon, authenticated;
grant insert, update, delete on public.preorder_campaign_stores to authenticated;
grant select on public.preorder_items to anon, authenticated;
grant insert, update, delete on public.preorder_items to authenticated;

grant select on public.storefront_themes to anon, authenticated;
grant insert, update, delete on public.storefront_themes to authenticated;

grant select, insert, update on public.support_tickets to authenticated;
grant select, insert on public.support_messages to authenticated;

grant execute on function private.is_public_business(uuid) to anon, authenticated, service_role;
grant execute on function private.is_member(uuid) to authenticated, service_role;
grant execute on function private.has_role(uuid, public.member_role[]) to authenticated, service_role;
grant execute on function private.is_platform_admin() to authenticated, service_role;

grant execute on function private.touch_updated_at() to authenticated, service_role, supabase_auth_admin;
grant execute on function private.reject_business_id_change() to authenticated, service_role;
grant execute on function private.reject_member_identity_change() to authenticated, service_role;
grant execute on function private.enforce_reserved_slug() to authenticated, service_role;
grant execute on function private.enforce_store_siren() to authenticated, service_role;
grant execute on function private.handle_new_user() to supabase_auth_admin, service_role;

grant execute on function public.business_entitlements(uuid) to authenticated, service_role;
grant execute on function public.transition_order_status(uuid, public.order_status, text, public.actor_type) to authenticated, service_role;
grant execute on function public.grant_trial(uuid, text) to service_role;
grant execute on function public.evaluate_trial_application(uuid) to service_role;
grant execute on function public.check_rate_limit(text, integer, interval) to service_role;

-- Phase 5 : bibliothèque de catalogue et import dans la boutique.
-- Les prix de la bibliothèque sont fictifs. L'import les copie en brouillon,
-- avec needs_review : ils ne peuvent pas passer en ligne sans confirmation.

alter table public.catalog_template_categories
  add column kind public.category_kind not null default 'standard';

alter table public.catalog_template_products
  add column position integer not null default 0;

alter table public.businesses
  add constraint businesses_logo_chemin check (
    logo_path is null or logo_path ~ ('^businesses/' || id::text || '/')
  ),
  add constraint businesses_cover_chemin check (
    cover_path is null or cover_path ~ ('^businesses/' || id::text || '/')
  );

alter table public.product_images
  add constraint product_images_chemin check (
    storage_path ~ ('^businesses/' || business_id::text || '/')
  );

create unique index product_categories_template_idx
  on public.product_categories (business_id, template_key)
  where template_key is not null;

create unique index products_template_idx
  on public.products (business_id, template_key)
  where template_key is not null;

-- ---------------------------------------------------------------------------
-- Bibliothèque. Prix de démonstration, jamais un tarif commerçant.
-- ---------------------------------------------------------------------------

insert into public.catalog_template_categories (key, name, position, illustration_id, kind) values
  ('pains', 'Pains', 10, 'baguette_classic', 'standard'),
  ('viennoiseries', 'Viennoiseries', 20, 'croissant_classic', 'standard'),
  ('patisseries', 'Pâtisseries', 30, 'eclair_chocolat', 'standard'),
  ('snacking', 'Snacking', 40, 'sandwich', 'standard'),
  ('boissons', 'Boissons', 50, 'cafe', 'standard'),
  ('saisons', 'Saisons', 60, 'galette_rois', 'limited_edition'),
  ('commandes', 'Commandes spéciales', 70, 'gateau_anniversaire', 'special_orders');

insert into public.catalog_template_products
  (key, category_key, name, description, demo_price_cents, illustration_id, allergens, options_template, is_customizable, position)
values
  ('baguette', 'pains', 'Baguette', 'La baguette du quotidien.', 130, 'baguette_classic',
    array['gluten']::public.allergen[],
    '[{"name":"Cuisson","type":"single","required":false,"values":[{"label":"Bien cuite","delta":0},{"label":"Pas trop cuite","delta":0}]}]'::jsonb,
    false, 10),
  ('baguette_tradition', 'pains', 'Baguette tradition', 'Farine de tradition, croûte plus prononcée.', 160, 'baguette_tradition',
    array['gluten']::public.allergen[], '[]'::jsonb, false, 20),
  ('pain_campagne', 'pains', 'Pain de campagne', 'Pâte au levain, mie irrégulière.', 480, 'pain_campagne',
    array['gluten']::public.allergen[], '[]'::jsonb, false, 30),
  ('pain_complet', 'pains', 'Pain complet', 'Farine complète.', 490, 'pain_complet',
    array['gluten']::public.allergen[], '[]'::jsonb, false, 40),
  ('pain_cereales', 'pains', 'Pain aux céréales', 'Mélange de graines.', 520, 'pain_cereales',
    array['gluten', 'sesame']::public.allergen[], '[]'::jsonb, false, 50),
  ('croissant', 'viennoiseries', 'Croissant', 'Pur beurre.', 140, 'croissant_classic',
    array['gluten', 'lait', 'oeufs']::public.allergen[], '[]'::jsonb, false, 10),
  ('pain_chocolat', 'viennoiseries', 'Pain au chocolat', 'Deux barres de chocolat.', 150, 'pain_chocolat',
    array['gluten', 'lait', 'oeufs', 'soja']::public.allergen[], '[]'::jsonb, false, 20),
  ('pain_raisins', 'viennoiseries', 'Pain aux raisins', 'Crème pâtissière et raisins.', 160, 'pain_raisins',
    array['gluten', 'lait', 'oeufs']::public.allergen[], '[]'::jsonb, false, 30),
  ('chausson_pommes', 'viennoiseries', 'Chausson aux pommes', 'Compote de pommes.', 190, 'chausson_pommes',
    array['gluten', 'lait', 'oeufs']::public.allergen[], '[]'::jsonb, false, 40),
  ('chouquettes', 'viennoiseries', 'Chouquettes', 'Portion de 100 g.', 250, 'chouquette',
    array['gluten', 'lait', 'oeufs']::public.allergen[], '[]'::jsonb, false, 50),
  ('eclair_chocolat', 'patisseries', 'Éclair au chocolat', 'Pâte à choux et crème au chocolat.', 380, 'eclair_chocolat',
    array['gluten', 'lait', 'oeufs', 'soja']::public.allergen[], '[]'::jsonb, false, 10),
  ('flan', 'patisseries', 'Flan pâtissier', 'Cuit dans sa pâte.', 320, 'flan',
    array['gluten', 'lait', 'oeufs']::public.allergen[], '[]'::jsonb, false, 20),
  ('tarte_fraises', 'patisseries', 'Tarte aux fraises', 'Fraises sur crème.', 2200, 'tarte_fraises',
    array['gluten', 'lait', 'oeufs']::public.allergen[],
    '[{"name":"Format","type":"single","required":true,"values":[{"label":"6 parts","delta":0},{"label":"8 parts","delta":600}]}]'::jsonb,
    false, 30),
  ('macaron', 'patisseries', 'Macaron', 'Coque aux amandes.', 180, 'macaron',
    array['oeufs', 'lait', 'fruits_a_coque']::public.allergen[],
    '[{"name":"Parfum","type":"single","required":true,"values":[{"label":"Vanille","delta":0},{"label":"Chocolat","delta":0},{"label":"Framboise","delta":0},{"label":"Pistache","delta":20}]}]'::jsonb,
    false, 40),
  ('paris_brest', 'patisseries', 'Paris-Brest', 'Praliné et pâte à choux.', 450, 'paris_brest',
    array['gluten', 'lait', 'oeufs', 'fruits_a_coque']::public.allergen[], '[]'::jsonb, false, 50),
  ('sandwich', 'snacking', 'Sandwich', 'Jambon-beurre, pain au choix.', 490, 'sandwich',
    array['gluten', 'lait']::public.allergen[],
    '[{"name":"Pain","type":"single","required":true,"values":[{"label":"Tradition","delta":0},{"label":"Complet","delta":30}]}]'::jsonb,
    false, 10),
  ('quiche', 'snacking', 'Quiche', 'Lorraine, pâte brisée.', 380, 'quiche',
    array['gluten', 'oeufs', 'lait']::public.allergen[], '[]'::jsonb, false, 20),
  ('cafe', 'boissons', 'Café', 'Expresso, allongé ou noisette.', 160, 'cafe',
    '{}'::public.allergen[],
    '[{"name":"Préparation","type":"single","required":true,"values":[{"label":"Expresso","delta":0},{"label":"Allongé","delta":0},{"label":"Noisette","delta":30}]}]'::jsonb,
    false, 10),
  ('jus_orange', 'boissons', 'Jus d''orange', 'Pressé.', 280, 'jus_orange',
    '{}'::public.allergen[], '[]'::jsonb, false, 20),
  ('chocolat_chaud', 'boissons', 'Chocolat chaud', 'Lait chaud et cacao.', 320, 'chocolat_chaud',
    array['lait']::public.allergen[], '[]'::jsonb, false, 30),
  ('galette_rois', 'saisons', 'Galette des rois', 'Frangipane, à la saison.', 2800, 'galette_rois',
    array['gluten', 'oeufs', 'fruits_a_coque']::public.allergen[], '[]'::jsonb, false, 10),
  ('buche_noel', 'saisons', 'Bûche de Noël', 'Crème au beurre, à la saison.', 3400, 'buche_noel',
    array['gluten', 'lait', 'oeufs']::public.allergen[], '[]'::jsonb, false, 20),
  ('gateau_anniversaire', 'commandes', 'Gâteau d''anniversaire', 'Gâteau à message, sur commande.', 3500, 'gateau_anniversaire',
    array['gluten', 'lait', 'oeufs']::public.allergen[],
    '[{"name":"Message sur le gâteau","type":"text","required":false,"maxLength":40,"values":[]}]'::jsonb,
    true, 10),
  ('number_cake', 'commandes', 'Number cake', 'Biscuit et crème, sur commande.', 4500, 'number_cake',
    array['gluten', 'lait', 'oeufs']::public.allergen[],
    '[{"name":"Chiffre ou lettre","type":"text","required":true,"maxLength":12,"values":[]}]'::jsonb,
    true, 20);

-- ---------------------------------------------------------------------------
-- Import atomique. S'exécute avec les droits de l'appelant : la RLS refuse
-- un employé ou une autre boutique. Un second appel n'ajoute rien.
-- ---------------------------------------------------------------------------

create function public.import_catalog_template(p_business uuid)
returns table (categories_ajoutees integer, produits_ajoutes integer)
language plpgsql
security invoker
set search_path = public, private, pg_catalog
as $$
declare
  v_categorie record;
  v_produit record;
  v_option jsonb;
  v_valeur jsonb;
  v_categorie_id uuid;
  v_produit_id uuid;
  v_option_id uuid;
  v_categories integer := 0;
  v_produits integer := 0;
  v_position_option integer;
  v_position_valeur integer;
  v_type text;
begin
  if p_business is null or not private.has_role(p_business, array['owner', 'manager']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('catalogue'), hashtext(p_business::text));

  for v_categorie in
    select * from public.catalog_template_categories order by position, key
  loop
    v_categorie_id := null;
    insert into public.product_categories (business_id, name, position, kind, illustration_id, template_key)
    values (
      p_business, v_categorie.name, v_categorie.position, v_categorie.kind,
      v_categorie.illustration_id, v_categorie.key
    )
    on conflict (business_id, template_key) where template_key is not null do nothing
    returning id into v_categorie_id;

    if v_categorie_id is null then
      select id into v_categorie_id
      from public.product_categories
      where business_id = p_business and template_key = v_categorie.key;
    else
      v_categories := v_categories + 1;
    end if;

    for v_produit in
      select * from public.catalog_template_products
      where category_key = v_categorie.key
      order by position, key
    loop
      v_produit_id := null;
      insert into public.products (
        business_id, category_id, name, description, base_price_cents,
        status, needs_review, template_key, illustration_id, allergens, position
      ) values (
        p_business, v_categorie_id, v_produit.name, v_produit.description, v_produit.demo_price_cents,
        'draft', true, v_produit.key, v_produit.illustration_id, v_produit.allergens, v_produit.position
      )
      on conflict (business_id, template_key) where template_key is not null do nothing
      returning id into v_produit_id;

      if v_produit_id is null then
        continue;
      end if;
      v_produits := v_produits + 1;

      v_position_option := 0;
      for v_option in
        select valeur from jsonb_array_elements(v_produit.options_template) as valeur
      loop
        v_type := v_option ->> 'type';
        if v_type is null or v_type not in ('single', 'multiple', 'text') then
          raise exception 'option_invalide' using errcode = 'P0001';
        end if;
        if coalesce(btrim(v_option ->> 'name'), '') = '' then
          raise exception 'option_invalide' using errcode = 'P0001';
        end if;

        v_position_option := v_position_option + 1;
        insert into public.product_options (
          business_id, product_id, name, option_type, is_required, max_length, position
        ) values (
          p_business,
          v_produit_id,
          btrim(v_option ->> 'name'),
          v_type::public.option_type,
          coalesce((v_option ->> 'required')::boolean, false),
          nullif(v_option ->> 'maxLength', '')::integer,
          v_position_option
        )
        returning id into v_option_id;

        v_position_valeur := 0;
        for v_valeur in
          select element from jsonb_array_elements(coalesce(v_option -> 'values', '[]'::jsonb)) as element
        loop
          if coalesce(btrim(v_valeur ->> 'label'), '') = '' then
            raise exception 'option_invalide' using errcode = 'P0001';
          end if;
          v_position_valeur := v_position_valeur + 1;
          insert into public.product_option_values (
            business_id, option_id, label, price_delta_cents, position
          ) values (
            p_business,
            v_option_id,
            btrim(v_valeur ->> 'label'),
            coalesce((v_valeur ->> 'delta')::integer, 0),
            v_position_valeur
          );
        end loop;
      end loop;
    end loop;
  end loop;

  return query select v_categories, v_produits;
end;
$$;

-- Une seule image principale par produit, sans course entre deux mises à jour.
create function public.definir_image_principale(p_image uuid)
returns void
language plpgsql
security invoker
set search_path = public, private, pg_catalog
as $$
declare
  v_business uuid;
  v_produit uuid;
begin
  select business_id, product_id into v_business, v_produit
  from public.product_images
  where id = p_image;

  if v_produit is null or not private.has_role(v_business, array['owner', 'manager']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  update public.product_images
  set is_primary = false
  where product_id = v_produit and is_primary and id is distinct from p_image;

  update public.product_images
  set is_primary = true
  where id = p_image and business_id = v_business;
end;
$$;

-- Le propriétaire ne peut pas écrire onboarding_step directement.
-- Cette phase n'autorise que le passage à l'étape 4 (catalogue traité).
create function public.avancer_onboarding(p_business uuid)
returns void
language plpgsql
security definer
set search_path = public, private, pg_catalog
as $$
begin
  if p_business is null or not private.has_role(p_business, array['owner']::public.member_role[]) then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;

  update public.businesses
  set onboarding_step = 4
  where id = p_business and onboarding_step < 4;
end;
$$;

revoke all on function public.import_catalog_template(uuid) from public, anon, authenticated;
revoke all on function public.definir_image_principale(uuid) from public, anon, authenticated;
revoke all on function public.avancer_onboarding(uuid) from public, anon, authenticated;

grant execute on function public.import_catalog_template(uuid) to authenticated;
grant execute on function public.definir_image_principale(uuid) to authenticated;
grant execute on function public.avancer_onboarding(uuid) to authenticated;

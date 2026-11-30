-- Le tableau de bord écoute les commandes de l'entreprise connectée.
-- Realtime applique la politique de lecture : un commerçant ne reçoit que ses lignes.
-- L'identité complète permet à la mise à jour de rester filtrée par business_id.

alter table public.orders replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
     ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end;
$$;

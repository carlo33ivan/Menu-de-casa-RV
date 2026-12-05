-- Menú de Casa RV · esquema para Supabase
-- Pégalo completo en Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.
-- Todo usa el prefijo mc_ para no chocar con las tablas de tus otros proyectos.

create table if not exists public.mc_households (
  id text primary key,
  name text not null default 'Casa',
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.mc_members (
  household_id text not null references public.mc_households on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  name text,
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

-- Datos del hogar como documentos JSON: weeks/<lunes>, lists/<lunes>, items/<id>, recipes/<id>, meta/settings, meta/favs
create table if not exists public.mc_docs (
  household_id text not null references public.mc_households on delete cascade,
  path text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (household_id, path)
);

alter table public.mc_households enable row level security;
alter table public.mc_members enable row level security;
alter table public.mc_docs enable row level security;

-- ¿El usuario actual es miembro del hogar?
create or replace function public.mc_is_member(h text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mc_members where household_id = h and user_id = auth.uid());
$$;

drop policy if exists mc_households_read on public.mc_households;
create policy mc_households_read on public.mc_households for select to authenticated using (public.mc_is_member(id));
drop policy if exists mc_households_update on public.mc_households;
create policy mc_households_update on public.mc_households for update to authenticated using (public.mc_is_member(id));

drop policy if exists mc_members_read on public.mc_members;
create policy mc_members_read on public.mc_members for select to authenticated using (public.mc_is_member(household_id));
drop policy if exists mc_members_leave on public.mc_members;
create policy mc_members_leave on public.mc_members for delete to authenticated using (user_id = auth.uid());

drop policy if exists mc_docs_all on public.mc_docs;
create policy mc_docs_all on public.mc_docs for all to authenticated
  using (public.mc_is_member(household_id)) with check (public.mc_is_member(household_id));

-- Crear hogar: devuelve el código (20 caracteres al azar) que sirve de invitación
create or replace function public.mc_create_household(p_name text, p_member text) returns text
language plpgsql security definer set search_path = public as $$
declare v text; a text := 'abcdefghjkmnpqrstuvwxyz23456789'; i int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  v := '';
  for i in 1..20 loop v := v || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
  insert into mc_households (id, name, created_by) values (v, coalesce(nullif(trim(p_name), ''), 'Casa'), auth.uid());
  insert into mc_members (household_id, user_id, name) values (v, auth.uid(), left(p_member, 40));
  return v;
end $$;

-- Unirse con el código de invitación
create or replace function public.mc_join_household(p_code text, p_member text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from mc_households where id = p_code) then raise exception 'not_found'; end if;
  if (select count(*) from mc_members where household_id = p_code) >= 8 and not public.mc_is_member(p_code) then raise exception 'full'; end if;
  insert into mc_members (household_id, user_id, name) values (p_code, auth.uid(), left(p_member, 40))
    on conflict (household_id, user_id) do update set name = excluded.name;
  return p_code;
end $$;

-- Reemplaza llaves dentro de un mapa del documento (p. ej. un día de la semana) sin tocar las demás.
-- Corre con los permisos del usuario (RLS aplica).
create or replace function public.mc_set_keys(p_h text, p_path text, p_field text, p_patch jsonb) returns void
language sql security invoker set search_path = public as $$
  insert into mc_docs (household_id, path, data) values (p_h, p_path, jsonb_build_object(p_field, p_patch))
  on conflict (household_id, path) do update
    set data = jsonb_set(mc_docs.data, array[p_field], coalesce(mc_docs.data -> p_field, '{}'::jsonb) || p_patch),
        updated_at = now(), updated_by = auth.uid();
$$;

-- Mezcla campos de primer nivel
create or replace function public.mc_merge(p_h text, p_path text, p_patch jsonb) returns void
language sql security invoker set search_path = public as $$
  insert into mc_docs (household_id, path, data) values (p_h, p_path, p_patch)
  on conflict (household_id, path) do update
    set data = mc_docs.data || p_patch, updated_at = now(), updated_by = auth.uid();
$$;

revoke all on function public.mc_create_household(text, text) from anon;
revoke all on function public.mc_join_household(text, text) from anon;
grant execute on function public.mc_create_household(text, text) to authenticated;
grant execute on function public.mc_join_household(text, text) to authenticated;
grant execute on function public.mc_set_keys(text, text, text, jsonb) to authenticated;
grant execute on function public.mc_merge(text, text, jsonb) to authenticated;
grant select, insert, update, delete on public.mc_docs to authenticated;
grant select, delete on public.mc_members to authenticated;
grant select, update on public.mc_households to authenticated;

-- Cambios en tiempo real
alter table public.mc_docs replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.mc_docs;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.mc_members;
exception when duplicate_object then null; end $$;

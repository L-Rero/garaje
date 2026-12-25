-- Documentos adjuntos de Garaje (fotos y PDF), YA CIFRADOS desde el móvil con una clave propia por archivo.
-- Esa clave viaja dentro de los datos cifrados del hogar («g-meta»), así que el servidor no puede leerlos y
-- cambiar la contraseña del hogar no obliga a volver a subirlos.
-- Requiere el esquema de Gastos (households, members e is_member). Ya aplicado en el proyecto «Gastos».
create table if not exists public.garaje_files (
  household_id uuid not null references public.households on delete cascade,
  file_id      text not null check (file_id ~ '^[a-z0-9]{1,40}$'),
  iv           text not null check (char_length(iv) < 64),
  data         text not null check (octet_length(data) < 14000000),
  size         int  generated always as (octet_length(data)) stored,
  created_by   uuid default auth.uid() references auth.users on delete set null,
  created_at   timestamptz not null default now(),
  primary key (household_id, file_id)
);
create index if not exists garaje_files_created_by on public.garaje_files (created_by);
alter table public.garaje_files enable row level security;
revoke all on public.garaje_files from anon, authenticated;
grant select, insert, delete on public.garaje_files to authenticated;

drop policy if exists gf_select on public.garaje_files;
drop policy if exists gf_insert on public.garaje_files;
drop policy if exists gf_delete on public.garaje_files;
create policy gf_select on public.garaje_files for select to authenticated using (public.is_member(household_id));
create policy gf_insert on public.garaje_files for insert to authenticated
  with check (public.is_member(household_id) and created_by = (select auth.uid()));
create policy gf_delete on public.garaje_files for delete to authenticated using (public.is_member(household_id));

-- Límite por hogar (150 MB), para que los adjuntos no agoten el espacio del plan gratuito
create or replace function public.garaje_files_quota() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select coalesce(sum(size), 0) from public.garaje_files where household_id = new.household_id) + octet_length(new.data) > 150000000 then
    raise exception 'files_quota';
  end if;
  return new;
end $$;
revoke all on function public.garaje_files_quota() from public, anon, authenticated;
drop trigger if exists garaje_files_quota on public.garaje_files;
create trigger garaje_files_quota before insert on public.garaje_files for each row execute function public.garaje_files_quota();

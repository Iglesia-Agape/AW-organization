-- Ejecutar en Supabase > SQL Editor (después de supabase.sql). Cambie el correo del equipo.
create table public.canciones (
  id bigint generated always as identity primary key,
  titulo text not null,
  artista text not null default '',
  tono text not null default '',
  bpm int not null default 72 check (bpm between 30 and 260),
  compas int not null default 4 check (compas between 2 and 12),
  contenido text not null default ''
);
-- Usuarios que pueden VER las canciones (los editores ya pueden)
create table public.lectores (email text primary key);
insert into public.lectores values ('equipo@agapeworship.local');

alter table public.canciones enable row level security;
alter table public.lectores enable row level security;
grant select, insert, update, delete on public.canciones to authenticated;
grant select on public.lectores to authenticated;

create policy "ver mi acceso" on public.lectores for select to authenticated
  using (email = auth.jwt() ->> 'email');
create policy "ver canciones" on public.canciones for select to authenticated
  using (exists (select 1 from public.lectores l where l.email = auth.jwt() ->> 'email')
      or exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'));
create policy "editar canciones" on public.canciones for all to authenticated
  using (exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'));

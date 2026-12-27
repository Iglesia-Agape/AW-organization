-- Ejecutar en Supabase > SQL Editor. Se puede ejecutar aunque ya haya corrido la versión anterior.
create table if not exists public.canciones (
  id bigint generated always as identity primary key,
  titulo text not null,
  artista text not null default '',
  tono text not null default '',
  bpm int not null default 72 check (bpm between 30 and 260),
  compas int not null default 4 check (compas between 2 and 12),
  contenido text not null default ''
);
alter table public.canciones enable row level security;
grant select on public.canciones to anon, authenticated;
grant insert, update, delete on public.canciones to authenticated;

drop policy if exists "ver canciones" on public.canciones;
drop policy if exists "editar canciones" on public.canciones;
create policy "ver canciones" on public.canciones for select to anon, authenticated using (true);
create policy "editar canciones" on public.canciones for all to authenticated
  using (exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from public.editores e where e.email = auth.jwt() ->> 'email'));

-- Ya no se usa la lista de lectores de la versión anterior
drop table if exists public.lectores;

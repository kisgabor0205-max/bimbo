-- Bimbó – Timi Kertbirodalma: adatbázis-séma (Supabase / Postgres)
-- Futtatás: Supabase → SQL Editor → ezt a fájlt bemásolni → Run

-- 1) Felhasználói profilok és szerepek ---------------------------------------
create table if not exists public.profilok (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nev text,
  szerep text not null default 'nezo' check (szerep in ('admin','szerkeszto','nezo')),
  letrehozva timestamptz not null default now()
);

-- Előre megadott e-mail-címek és szerepük (meghívók)
create table if not exists public.meghivottak (
  email text primary key,
  szerep text not null default 'szerkeszto' check (szerep in ('admin','szerkeszto','nezo')),
  nev text
);

-- Új regisztrációkor automatikusan profil készül a meghívó szerinti szereppel
create or replace function public.uj_felhasznalo() returns trigger
language plpgsql security definer set search_path = public as $$
declare m record;
begin
  select * into m from public.meghivottak where lower(email) = lower(new.email);
  insert into public.profilok (id, email, nev, szerep)
  values (new.id, new.email, coalesce(m.nev, split_part(new.email,'@',1)), coalesce(m.szerep, 'nezo'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists uj_felhasznalo on auth.users;
create trigger uj_felhasznalo after insert on auth.users
  for each row execute function public.uj_felhasznalo();

-- Segédfüggvények a jogosultságokhoz
create or replace function public.szerepem() returns text
language sql stable security definer set search_path = public as $$
  select szerep from public.profilok where id = auth.uid()
$$;

create or replace function public.szerkeszthet() returns boolean
language sql stable as $$ select coalesce(public.szerepem() in ('admin','szerkeszto'), false) $$;

create or replace function public.admin_e() returns boolean
language sql stable as $$ select coalesce(public.szerepem() = 'admin', false) $$;

-- 2) A kert adatai -------------------------------------------------------------
-- Rugalmas tárolás: minden elem (növény, ágyás, tő, teendő, naplóbejegyzés, beállítás)
-- egy sor, típussal és JSON-adattal.
create table if not exists public.elemek (
  id text primary key,
  tipus text not null check (tipus in ('noveny','agyas','to','teendo','naplo','beallitas','terv')),
  adat jsonb not null default '{}'::jsonb,
  frissitve timestamptz not null default now(),
  frissitette uuid references auth.users(id) default auth.uid(),
  torolve boolean not null default false
);
create index if not exists elemek_tipus on public.elemek (tipus) where not torolve;

create or replace function public.frissites_belyeg() returns trigger
language plpgsql as $$
begin new.frissitve := now(); new.frissitette := auth.uid(); return new; end $$;
drop trigger if exists elemek_frissites on public.elemek;
create trigger elemek_frissites before update on public.elemek
  for each row execute function public.frissites_belyeg();

-- Változásnapló (ki mit módosított – visszaállításhoz is jó)
create table if not exists public.valtozasok (
  azon bigint generated always as identity primary key,
  elem_id text not null,
  tipus text not null,
  regi jsonb,
  uj jsonb,
  ki uuid default auth.uid(),
  mikor timestamptz not null default now()
);
create or replace function public.valtozas_naplozas() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.valtozasok (elem_id, tipus, regi, uj)
  values (coalesce(new.id, old.id), coalesce(new.tipus, old.tipus),
          case when tg_op <> 'INSERT' then old.adat end,
          case when tg_op <> 'DELETE' then new.adat end);
  return coalesce(new, old);
end $$;
drop trigger if exists elemek_naplo on public.elemek;
create trigger elemek_naplo after insert or update or delete on public.elemek
  for each row execute function public.valtozas_naplozas();

-- 3) Sorszintű jogosultságok (RLS) ----------------------------------------------
alter table public.profilok enable row level security;
alter table public.meghivottak enable row level security;
alter table public.elemek enable row level security;
alter table public.valtozasok enable row level security;

drop policy if exists "profil: sajat vagy admin olvas" on public.profilok;
create policy "profil: sajat vagy admin olvas" on public.profilok for select to authenticated
  using (id = auth.uid() or public.admin_e());
drop policy if exists "profil: admin modosit" on public.profilok;
create policy "profil: admin modosit" on public.profilok for update to authenticated
  using (public.admin_e()) with check (public.admin_e());
drop policy if exists "profil: sajat nev" on public.profilok;
create policy "profil: sajat nev" on public.profilok for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and szerep = public.szerepem());

drop policy if exists "meghivo: admin kezel" on public.meghivottak;
create policy "meghivo: admin kezel" on public.meghivottak for all to authenticated
  using (public.admin_e()) with check (public.admin_e());

drop policy if exists "elem: bejelentkezett olvas" on public.elemek;
create policy "elem: bejelentkezett olvas" on public.elemek for select to authenticated using (true);
drop policy if exists "elem: szerkeszto ir" on public.elemek;
create policy "elem: szerkeszto ir" on public.elemek for insert to authenticated with check (public.szerkeszthet());
drop policy if exists "elem: szerkeszto modosit" on public.elemek;
create policy "elem: szerkeszto modosit" on public.elemek for update to authenticated using (public.szerkeszthet()) with check (public.szerkeszthet());
drop policy if exists "elem: admin torol" on public.elemek;
create policy "elem: admin torol" on public.elemek for delete to authenticated using (public.admin_e());

drop policy if exists "valtozas: admin olvas" on public.valtozasok;
create policy "valtozas: admin olvas" on public.valtozasok for select to authenticated using (public.admin_e());

-- 4) Fotók tárolója ---------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('fotok', 'fotok', false)
  on conflict (id) do nothing;
drop policy if exists "fotok: olvas" on storage.objects;
create policy "fotok: olvas" on storage.objects for select to authenticated using (bucket_id = 'fotok');
drop policy if exists "fotok: feltolt" on storage.objects;
create policy "fotok: feltolt" on storage.objects for insert to authenticated with check (bucket_id = 'fotok' and public.szerkeszthet());
drop policy if exists "fotok: torol" on storage.objects;
create policy "fotok: torol" on storage.objects for delete to authenticated using (bucket_id = 'fotok' and public.szerkeszthet());

-- 5) Meghívók: Gábor admin, Tímea szerkesztő ------------------------------------
-- Az e-mail-címeket a beállításkor töltjük ki (lásd alább).

insert into public.meghivottak (email, szerep, nev) values ('kis.gabor0205@gmail.com', 'admin', 'Gábor') on conflict (email) do update set szerep = excluded.szerep;

-- 6) Táblajogok a Data API-hoz (az RLS szabályok ezen belül szűrnek)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.elemek to authenticated;
grant select, update on public.profilok to authenticated;
grant select, insert, update, delete on public.meghivottak to authenticated;
grant select on public.valtozasok to authenticated;
grant execute on function public.szerepem(), public.szerkeszthet(), public.admin_e() to authenticated;

-- 7) Ébresztő (a GitHub Actions hetente kétszer hívja, hogy a free projekt ne aludjon el)
create or replace function public.ebreszto() returns timestamptz
language sql stable as $$ select now() $$;
grant execute on function public.ebreszto() to anon;

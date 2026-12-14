-- Instalacja po schema.sql. Istniejące rekordy uzupełni kolejna synchronizacja.
begin;
alter table public.ustawy add column if not exists eli text;
alter table public.ustawy add column if not exists data_wejscia date;
create index if not exists ustawy_data_wejscia_idx on public.ustawy(data_wejscia) where data_wejscia is not null;
create table if not exists public.zgloszenia (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  sciezka text not null check (char_length(sciezka) between 1 and 350),
  opis text not null check (char_length(opis) between 8 and 1800),
  utworzono timestamptz not null default now(),
  zamknieto timestamptz
);
alter table public.zgloszenia enable row level security;
revoke all on table public.zgloszenia from anon, authenticated;
grant select,insert,update on table public.zgloszenia to service_role;
notify pgrst, 'reload schema';
commit;

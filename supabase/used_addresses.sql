create table if not exists public.used_addresses (
  address text primary key,
  created_at timestamptz not null default now()
);

-- Aktifkan RLS tanpa policy SELECT publik agar daftar alamat tidak bisa diintip pengguna lain
alter table public.used_addresses enable row level security;

-- Fungsi atomik untuk mengklaim alamat secara aman tanpa membuka akses baca tabel
create or replace function public.claim_email_address(target_address text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized text := lower(trim(target_address));
  inserted_address text;
begin
  if length(normalized) > 120 or normalized !~ '^[a-z0-9._-]+@[a-z0-9.-]+$' then
    return false;
  end if;

  insert into public.used_addresses (address)
  values (normalized)
  on conflict (address) do nothing
  returning address into inserted_address;

  return inserted_address is not null;
end;
$$;

revoke all on function public.claim_email_address(text) from public;
grant execute on function public.claim_email_address(text) to anon, authenticated, service_role;
grant select, insert, delete on table public.used_addresses to service_role;

-- Opsional: backfill alamat yang sudah pernah menerima pesan di tabel public.emails
-- agar tidak dipakai ulang oleh generator acak.
-- Jalankan baris berikut secara manual jika ingin mengisi riwayat lama:
--
-- insert into public.used_addresses (address)
-- select distinct lower(trim(recipient))
-- from public.emails
-- where recipient is not null
--   and length(trim(recipient)) <= 120
--   and lower(trim(recipient)) ~ '^[a-z0-9._-]+@[a-z0-9.-]+$'
-- on conflict (address) do nothing;

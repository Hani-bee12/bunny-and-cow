-- =====================================================
-- Bunny & Cow v3: saldo awal rekening, transfer, tagihan rutin, kotak masuk notif
-- Jalankan sekali di Supabase > SQL Editor. Aman diulang, data lama tidak berubah.
-- =====================================================

alter table wallets add column if not exists starting_balance numeric not null default 0;

create table if not exists bills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon text not null default '🧾',
  type text not null default 'expense' check (type in ('expense', 'income')),
  amount numeric not null check (amount > 0),
  due_day int not null check (due_day between 1 and 31),
  category_id uuid references categories(id) on delete set null,
  subcategory_id uuid references subcategories(id) on delete set null,
  wallet_id uuid references wallets(id) on delete set null,
  person text check (person in ('piggy', 'cow')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table transactions add column if not exists bill_id uuid references bills(id) on delete set null;

create table if not exists transfers (
  id uuid primary key default gen_random_uuid(),
  from_wallet_id uuid references wallets(id) on delete cascade,
  to_wallet_id uuid references wallets(id) on delete cascade,
  amount numeric not null check (amount > 0),
  date date not null default current_date,
  person text check (person in ('piggy', 'cow')),
  note text,
  created_at timestamptz not null default now(),
  check (from_wallet_id <> to_wallet_id)
);

create table if not exists inbox (
  id uuid primary key default gen_random_uuid(),
  raw text not null,
  created_at timestamptz not null default now()
);

alter table bills enable row level security;
alter table transfers enable row level security;
alter table inbox enable row level security;

drop policy if exists "public full access bills" on bills;
drop policy if exists "public full access transfers" on transfers;
drop policy if exists "public read inbox" on inbox;
drop policy if exists "public delete inbox" on inbox;
create policy "public full access bills" on bills for all using (true) with check (true);
create policy "public full access transfers" on transfers for all using (true) with check (true);
create policy "public read inbox" on inbox for select using (true);
create policy "public delete inbox" on inbox for delete using (true);

grant select, insert, update, delete on bills, transfers to anon, authenticated;
grant select, delete on inbox to anon, authenticated;

-- Pintu masuk notif dari HP. Isi pesan dikirim apa adanya (text/plain).
-- OTP dibuang, nomor panjang (rekening/kartu) disamarkan, kiriman kembar diabaikan.
create or replace function catat_notif(text) returns void
language plpgsql security definer set search_path = public as $$
declare
  isi text := left(regexp_replace(coalesce($1, ''), '\d{10,}', '••••', 'g'), 600);
begin
  if isi !~* '(rp|idr)\.?\s*\d' then return; end if;
  if isi ~* '\m(otp|kode verifikasi|kode rahasia|password)\M' then return; end if;
  if exists (select 1 from inbox where raw = isi and created_at > now() - interval '3 minutes') then return; end if;
  if (select count(*) from inbox) >= 300 then return; end if;
  insert into inbox (raw) values (isi);
end $$;
revoke all on function catat_notif(text) from public;
grant execute on function catat_notif(text) to anon, authenticated;

notify pgrst, 'reload schema';

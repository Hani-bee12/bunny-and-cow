-- =====================================================
-- Bunny & Cow v4: login, transaksi berdua, kantong, kartu kredit, utang piutang, aset
-- Jalankan sekali di Supabase > SQL Editor, sesudah v3. Aman diulang, data lama tidak berubah.
-- Sesudah ini data HANYA bisa dibuka oleh akun yang sudah bergabung.
-- Baris hasil di bawah menampilkan kode gabung untuk dua akun pertama.
-- =====================================================

-- ---------- Transaksi berdua ----------
alter table transactions drop constraint if exists transactions_person_check;
alter table transactions add constraint transactions_person_check check (person in ('piggy', 'cow', 'both'));
alter table bills drop constraint if exists bills_person_check;
alter table bills add constraint bills_person_check check (person in ('piggy', 'cow', 'both'));

-- ---------- Kantong 50/30/20 bisa diatur ----------
alter table categories add column if not exists jar text check (jar in ('need', 'want'));

-- ---------- Kartu kredit = rekening dengan saldo minus ----------
alter table wallets add column if not exists kind text not null default 'cash' check (kind in ('cash', 'credit'));
alter table wallets add column if not exists credit_limit numeric;
alter table wallets add column if not exists due_day int check (due_day between 1 and 31);

-- ---------- Utang dan piutang ----------
create table if not exists debts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('utang', 'piutang')),
  name text not null,
  principal numeric not null check (principal > 0),
  due_date date,
  person text check (person in ('piggy', 'cow', 'both')),
  note text,
  created_at timestamptz not null default now()
);
-- Cicilan utang/piutang menempel di transaksi atau pindah uang
alter table transactions add column if not exists debt_id uuid references debts(id) on delete set null;
alter table transfers add column if not exists debt_id uuid references debts(id) on delete set null;
-- Uang pinjaman bisa datang dari luar atau pergi ke luar, jadi salah satu sisinya boleh kosong
alter table transfers alter column from_wallet_id drop not null;
alter table transfers alter column to_wallet_id drop not null;

-- ---------- Investasi dan barang berharga ----------
create table if not exists assets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'lainnya',
  qty numeric not null default 1 check (qty > 0),
  buy_price numeric not null default 0,
  price numeric not null default 0,
  price_at date not null default current_date,
  person text check (person in ('piggy', 'cow', 'both')),
  created_at timestamptz not null default now()
);

-- ---------- Checklist goal: [{id, name, amount, date, done}] ----------
alter table goals add column if not exists items jsonb not null default '[]';

-- ---------- Setelan bersama (pembagian budget, dll) ----------
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- Anggota keluarga ----------
create table if not exists members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  person text not null unique check (person in ('piggy', 'cow')),
  created_at timestamptz not null default now()
);
create table if not exists family (
  id int primary key default 1 check (id = 1),
  kode text not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  kunci text not null default replace(gen_random_uuid()::text, '-', '')
);
insert into family (id) values (1) on conflict do nothing;
alter table members enable row level security;
alter table family enable row level security; -- sengaja tanpa policy: hanya lewat fungsi di bawah

create or replace function is_anggota() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where user_id = auth.uid())
$$;

-- Siapa saya? null = belum bergabung atau belum login
create or replace function saya() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('person', person) from members where user_id = auth.uid()
$$;

create or replace function gabung(p_kode text, p_person text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Login dulu.'; end if;
  if not exists (select 1 from family where kode = upper(regexp_replace(coalesce(p_kode, ''), '[^A-Za-z0-9]', '', 'g'))) then
    perform pg_sleep(1);
    raise exception 'Kode gabungnya salah.';
  end if;
  if exists (select 1 from members where person = p_person and user_id <> auth.uid()) then
    raise exception 'Karakter itu sudah dipakai akun lain.';
  end if;
  insert into members (user_id, person) values (auth.uid(), p_person)
    on conflict (user_id) do update set person = excluded.person;
  return jsonb_build_object('person', p_person);
end $$;

create or replace function info_keluarga() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('kode', f.kode, 'kunci', f.kunci,
    'anggota', (select coalesce(jsonb_agg(jsonb_build_object('person', m.person, 'email', u.email) order by m.person desc), '[]') from members m join auth.users u on u.id = m.user_id))
  from family f where is_anggota()
$$;

-- Keluarkan akun (misalnya ganti email). Kode lama ikut hangus.
create or replace function lepas_akun(p_person text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_anggota() then raise exception 'Khusus anggota.'; end if;
  if exists (select 1 from members where person = p_person and user_id = auth.uid()) then raise exception 'Tidak bisa mengeluarkan diri sendiri.'; end if;
  delete from members where person = p_person;
  update family set kode = default, kunci = default where id = 1;
end $$;

-- ---------- Kunci semua tabel: hanya anggota ----------
alter table debts enable row level security;
alter table assets enable row level security;
alter table settings enable row level security;
do $$
declare t text; p record;
begin
  foreach t in array array['wallets','categories','subcategories','transactions','starting_balances','goals','bills','transfers','inbox','debts','assets','settings'] loop
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on %I', p.policyname, t);
    end loop;
    execute format('create policy "anggota saja" on %I for all to authenticated using ((select is_anggota())) with check ((select is_anggota()))', t);
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;
revoke all on members, family from anon, authenticated;

-- ---------- Pintu notif dari HP: sekarang butuh kunci keluarga ----------
create or replace function catat_notif(text) returns void
language plpgsql security definer set search_path = public as $$
declare
  isi text := left(regexp_replace(coalesce($1, ''), '\d{10,}', '••••', 'g'), 600);
  kunci_kirim text := nullif(current_setting('request.headers', true), '')::json ->> 'x-kunci';
begin
  if not is_anggota() and not exists (select 1 from family where kunci = kunci_kirim) then
    raise exception 'Kunci notif salah.' using errcode = '42501';
  end if;
  if isi !~* '(rp|idr)\.?\s*\d' then return; end if;
  if isi ~* '\m(otp|kode verifikasi|kode rahasia|password)\M' then return; end if;
  if exists (select 1 from inbox where raw = isi and created_at > now() - interval '3 minutes') then return; end if;
  if (select count(*) from inbox) >= 300 then return; end if;
  insert into inbox (raw) values (isi);
end $$;

revoke all on function is_anggota(), saya(), gabung(text, text), info_keluarga(), lepas_akun(text), catat_notif(text) from public, anon, authenticated;
grant execute on function saya(), catat_notif(text) to anon, authenticated;
grant execute on function is_anggota(), gabung(text, text), info_keluarga(), lepas_akun(text) to authenticated;

notify pgrst, 'reload schema';

select kode as kode_gabung, 'Pakai kode ini saat login pertama, untuk akun Bunny dan akun Cow' as cara from family;

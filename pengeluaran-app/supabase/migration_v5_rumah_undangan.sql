-- =====================================================
-- Bunny & Cow v5: satu orang bisa punya akun sendiri, lalu mengundang pasangan
-- Jalankan sekali sesudah v4. Aman diulang. Data yang sudah ada menjadi satu "rumah"
-- dengan kode undangan yang sama seperti sebelumnya.
-- =====================================================
begin;

create table if not exists households (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  kunci text not null unique default replace(gen_random_uuid()::text, '-', ''),
  dibuat_oleh uuid references auth.users(id) on delete set null,
  orang text check (orang in ('piggy', 'cow')),
  plan text not null default 'free' check (plan in ('free', 'pro')),
  plan_until date,
  created_at timestamptz not null default now()
);
alter table households enable row level security; -- tanpa policy: hanya lewat fungsi
revoke all on households from anon, authenticated;

alter table members add column if not exists household_id uuid references households(id) on delete cascade;

-- Rumah milik pengguna yang sedang login
create or replace function rumah() returns uuid
language sql stable security definer set search_path = public as $$
  select household_id from members where user_id = auth.uid()
$$;
revoke all on function rumah() from public, anon;
grant execute on function rumah() to authenticated;

-- ---------- Tempelkan semua baris ke rumahnya, lalu kunci ----------
do $$
declare h uuid; t text; p record;
begin
  if to_regclass('public.family') is not null then
    insert into households (kode, kunci) select kode, kunci from family returning id into h;
    update members set household_id = h where household_id is null;
  end if;
  foreach t in array array['wallets','categories','subcategories','transactions','starting_balances','goals','bills','transfers','inbox','debts','assets','settings'] loop
    execute format('alter table %I add column if not exists household_id uuid references households(id) on delete cascade', t);
    if h is not null then execute format('update %I set household_id = $1 where household_id is null', t) using h; end if;
    execute format('alter table %I alter column household_id set default rumah()', t);
    execute format('alter table %I alter column household_id set not null', t);
    execute format('create index if not exists %I on %I (household_id)', 'idx_' || t || '_rumah', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on %I', p.policyname, t);
    end loop;
    execute format('create policy "rumah sendiri" on %I for all to authenticated using (household_id = (select rumah())) with check (household_id = (select rumah()))', t);
  end loop;
end $$;
drop table if exists family;
alter table members alter column household_id set not null;
alter table members drop constraint if exists members_person_key;
create unique index if not exists members_rumah_orang on members (household_id, person);
alter table settings drop constraint if exists settings_pkey;
alter table settings add constraint settings_pkey primary key (household_id, key);

-- ---------- Fungsi ----------
drop function if exists gabung(text, text);
drop function if exists is_anggota() cascade;

create or replace function saya() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('person', m.person, 'rumah', m.household_id, 'plan', h.plan,
    'anggota', (select count(*) from members x where x.household_id = m.household_id))
  from members m join households h on h.id = m.household_id where m.user_id = auth.uid()
$$;

create or replace function info_keluarga() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('kode', h.kode, 'kunci', h.kunci, 'plan', h.plan,
    'anggota', (select coalesce(jsonb_agg(jsonb_build_object('person', m.person, 'email', u.email) order by m.person desc), '[]') from members m join auth.users u on u.id = m.user_id where m.household_id = h.id))
  from households h where h.id = rumah()
$$;

-- Mulai sendiri: rumah baru lengkap dengan rekening dan kategori awal
create or replace function buat_rumah(p_person text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h uuid; o text; c uuid;
begin
  if auth.uid() is null then raise exception 'Login dulu.'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if rumah() is not null then return saya(); end if;
  -- pernah punya rumah sendiri sebelum bergabung? buka lagi
  select id, orang into h, o from households x where dibuat_oleh = auth.uid() and not exists (select 1 from members where household_id = x.id) order by created_at desc limit 1;
  if h is null then
    if p_person not in ('piggy', 'cow') then raise exception 'Pilih Bunny atau Cow.'; end if;
    o := p_person;
    insert into households (dibuat_oleh, orang) values (auth.uid(), o) returning id into h;
    insert into wallets (household_id, name, icon, color) values (h, 'Cash', '💵', '#4CAF7D'), (h, 'Bank', '🏦', '#4FA8E0'), (h, 'E-Wallet', '📱', '#F5C445');
    insert into categories (household_id, name, type, color, icon, is_allocation, has_subcategory, sort_order) values
      (h, 'Kebutuhan Pokok', 'expense', '#4CAF7D', '🏠', false, false, 1), (h, 'Makan di Luar', 'expense', '#FF9F45', '🍽️', false, false, 2),
      (h, 'Transportasi', 'expense', '#4FA8E0', '🚗', false, false, 3), (h, 'Belanja', 'expense', '#F45B9E', '🛍️', false, true, 4),
      (h, 'Hiburan', 'expense', '#9B7EDE', '🎉', false, false, 5), (h, 'Kesehatan', 'expense', '#FF7A9C', '💊', false, false, 6),
      (h, 'Kecantikan', 'expense', '#E754C2', '💄', false, false, 7), (h, 'Pendidikan', 'expense', '#F5C445', '🎓', false, false, 8),
      (h, 'Cicilan', 'expense', '#7C8DB5', '📄', false, false, 9), (h, 'Tagihan', 'expense', '#6E7FA3', '🧾', false, false, 10),
      (h, 'Sosial', 'expense', '#FF8B6A', '🤝', false, false, 11), (h, 'Tabungan', 'expense', '#2FBF9F', '🌱', true, false, 12),
      (h, 'Investasi', 'expense', '#1FA98A', '📈', true, false, 13), (h, 'Lainnya', 'expense', '#B0AEC7', '✨', false, false, 14),
      (h, 'Gaji', 'income', '#34B87A', '💼', false, false, 1), (h, 'Usaha', 'income', '#4FA8E0', '🏪', false, false, 2),
      (h, 'Bonus dan THR', 'income', '#FFB648', '🎁', false, false, 3), (h, 'Return Investasi', 'income', '#2FBF9F', '📈', false, false, 4),
      (h, 'Hadiah', 'income', '#C67EF0', '🎀', false, false, 5), (h, 'Lainnya', 'income', '#B0AEC7', '✨', false, false, 6);
    select id into c from categories where household_id = h and name = 'Belanja';
    insert into subcategories (household_id, category_id, name, sort_order) values (h, c, 'Pribadi', 1), (h, c, 'Rumah', 2), (h, c, 'Kendaraan', 3);
  end if;
  insert into members (user_id, household_id, person) values (auth.uid(), h, o);
  return saya();
end $$;

-- Intip undangan sebelum bergabung
create or replace function lihat_undangan(p_kode text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h uuid; terisi text[];
begin
  if auth.uid() is null then raise exception 'Login dulu.'; end if;
  select id into h from households where kode = upper(regexp_replace(coalesce(p_kode, ''), '[^A-Za-z0-9]', '', 'g'));
  if h is null then perform pg_sleep(1); raise exception 'Kode undangannya salah atau sudah dipakai.'; end if;
  if h = rumah() then raise exception 'Ini kode undanganmu sendiri. Kirim ke pasangan, ya.'; end if;
  select coalesce(array_agg(person), '{}') into terisi from members where household_id = h;
  if cardinality(terisi) >= 2 then raise exception 'Rumah ini sudah berisi dua orang.'; end if;
  return jsonb_build_object('terisi', to_jsonb(terisi),
    'catatanku', (select count(*) from transactions where household_id = rumah()));
end $$;

-- Pindahkan catatan dari rumah lama ke rumah baru. Kategori bernama sama disatukan.
create or replace function pindah_catatan(lama uuid, baru uuid, dari text, ke text) returns void
language plpgsql security definer set search_path = public as $$
declare t text; label text := case ke when 'piggy' then 'Bunny' else 'Cow' end;
begin
  foreach t in array array['transactions', 'bills'] loop
    execute format('update %I x set category_id = n.id from categories o join categories n on n.household_id = $2 and n.type = o.type and lower(n.name) = lower(o.name) where x.household_id = $1 and o.household_id = $1 and o.id = x.category_id', t) using lama, baru;
    execute format('update %I x set subcategory_id = (select ns.id from subcategories os join subcategories ns on lower(ns.name) = lower(os.name) where os.id = x.subcategory_id and ns.category_id = x.category_id limit 1) where x.household_id = $1 and x.subcategory_id is not null', t) using lama;
  end loop;
  insert into starting_balances (household_id, category_id, amount)
    select baru, n.id, s.amount from starting_balances s join categories o on o.id = s.category_id
      join categories n on n.household_id = baru and n.type = o.type and lower(n.name) = lower(o.name) where s.household_id = lama
    on conflict (category_id) do update set amount = starting_balances.amount + excluded.amount;
  delete from categories o using categories n where o.household_id = lama and n.household_id = baru and n.type = o.type and lower(n.name) = lower(o.name);
  update wallets w set name = w.name || ' ' || label where w.household_id = lama and exists (select 1 from wallets x where x.household_id = baru and lower(x.name) = lower(w.name));
  if dari <> ke then
    foreach t in array array['transactions', 'bills', 'transfers', 'debts', 'assets'] loop
      execute format('update %I set person = case person when $2 then $3 when $3 then $2 else person end where household_id = $1', t) using lama, dari, ke;
    end loop;
  end if;
  delete from settings where household_id = lama;
  foreach t in array array['wallets','categories','subcategories','starting_balances','debts','bills','transactions','transfers','goals','inbox','assets'] loop
    execute format('update %I set household_id = $2 where household_id = $1', t) using lama, baru;
  end loop;
end $$;

-- Terima undangan. p_bawa = catatan sendiri ikut digabung; kalau tidak, disimpan dan terbuka lagi saat keluar.
create or replace function gabung(p_kode text, p_person text default null, p_bawa boolean default true) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h uuid; lama uuid := rumah(); dulu text; isi text[]; o text;
begin
  perform lihat_undangan(p_kode);
  select id into h from households where kode = upper(regexp_replace(p_kode, '[^A-Za-z0-9]', '', 'g')) for update;
  if h is null then raise exception 'Kode undangannya baru saja berubah. Minta yang baru.'; end if;
  select coalesce(array_agg(person), '{}') into isi from members where household_id = h;
  if cardinality(isi) >= 2 then raise exception 'Rumah ini sudah berisi dua orang.'; end if;
  o := case when cardinality(isi) = 1 then case isi[1] when 'piggy' then 'cow' else 'piggy' end else p_person end;
  if o is null or o not in ('piggy', 'cow') then raise exception 'Pilih Bunny atau Cow.'; end if;
  if lama is not null then
    if (select count(*) from members where household_id = lama) > 1 then raise exception 'Kamu masih terhubung dengan pasangan. Keluar dulu di halaman Akun.'; end if;
    select person into dulu from members where user_id = auth.uid();
    update members set household_id = h, person = o where user_id = auth.uid();
    if p_bawa then
      perform pindah_catatan(lama, h, dulu, o);
      delete from households where id = lama;
    else
      update households set dibuat_oleh = auth.uid(), orang = dulu where id = lama;
    end if;
  else
    insert into members (user_id, household_id, person) values (auth.uid(), h, o);
  end if;
  if cardinality(isi) = 1 then update households set kode = default where id = h; end if; -- sudah berdua, kode lama hangus
  return saya();
end $$;

-- Keluarkan pasangan. Semua catatan tetap di rumah ini; kode dan kunci notif diganti.
create or replace function lepas_akun(p_person text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if rumah() is null then raise exception 'Khusus anggota.'; end if;
  if exists (select 1 from members where person = p_person and user_id = auth.uid()) then raise exception 'Tidak bisa mengeluarkan diri sendiri.'; end if;
  delete from members where person = p_person and household_id = rumah();
  update households set kode = default, kunci = default where id = rumah();
end $$;

-- Keluar dari rumah berdua. Catatan bersama tetap dipegang pasangan.
create or replace function keluar_rumah() returns void
language plpgsql security definer set search_path = public as $$
declare h uuid := rumah();
begin
  if h is null then raise exception 'Khusus anggota.'; end if;
  if (select count(*) from members where household_id = h) < 2 then raise exception 'Kamu satu-satunya di rumah ini.'; end if;
  delete from members where user_id = auth.uid();
  update households set kode = default, kunci = default where id = h;
end $$;

-- Menjawab apa yang terjadi, supaya HP bisa memberi tahu
drop function if exists catat_notif(text);
create function catat_notif(text) returns text
language plpgsql security definer set search_path = public as $$
declare
  isi text := left(regexp_replace(coalesce($1, ''), '\d{10,}', '••••', 'g'), 1500);
  h uuid := coalesce(rumah(), (select id from households where kunci = nullif(current_setting('request.headers', true), '')::json ->> 'x-kunci'));
begin
  if h is null then raise exception 'Kunci notif salah.' using errcode = '42501'; end if;
  if isi !~* '(rp|idr)\.?\s*\d' then return 'tanpa nominal'; end if;
  if isi ~* '\m(otp|kode verifikasi|kode rahasia|password)\M' then return 'rahasia'; end if;
  if exists (select 1 from inbox where household_id = h and raw = isi and created_at > now() - interval '3 minutes') then return 'dobel'; end if;
  if (select count(*) from inbox where household_id = h) >= 300 then return 'penuh'; end if;
  insert into inbox (household_id, raw) values (h, isi);
  return 'masuk';
end $$;

revoke all on function saya(), info_keluarga(), buat_rumah(text), lihat_undangan(text), pindah_catatan(uuid, uuid, text, text), gabung(text, text, boolean), lepas_akun(text), keluar_rumah(), catat_notif(text) from public, anon, authenticated;
grant execute on function saya(), catat_notif(text) to anon, authenticated;
grant execute on function info_keluarga(), buat_rumah(text), lihat_undangan(text), gabung(text, text, boolean), lepas_akun(text), keluar_rumah() to authenticated;

notify pgrst, 'reload schema';
commit;

select (select count(*) from households) as rumah, (select count(*) from transactions) as transaksi, (select sum(amount) from transactions) as total,
  (select count(*) from pg_policies where schemaname = 'public' and policyname = 'rumah sendiri') as aturan, (select count(*) from pg_policies where schemaname = 'public' and policyname <> 'rumah sendiri') as aturan_lain;

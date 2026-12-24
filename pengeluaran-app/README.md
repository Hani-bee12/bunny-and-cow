# Bunny & Cow

Aplikasi keuangan untuk sendiri atau berdua. React + Vite, data di Supabase, situs di Netlify.

## Isi aplikasi

- **Beranda**: jatah aman hari ini, jadwal terdekat, misi, ringkasan per orang
- **Catat**: chat, foto struk, notif bank, form, transaksi Berdua (dibagi dua), pecah satu struk ke beberapa kategori
- **Rencana**: botol kantong, Racik budget lima langkah, budget per kategori, jadwal rutin, goals dengan checklist (budget dan tanggal per butir)
- **Aset**: sepuluh bab yang bisa digeser: ringkasan, rel 30 hari, rekening, tabungan, investasi, barang, kartu, utang, piutang, pemasukan
- **Lainnya**: tema, akun dan PIN, misi dan lencana, pengingat, notif HP, kalender, tren, impor mutasi CSV, cadangan, kategori

## Memperbarui dari versi sebelumnya

1. Unduh cadangan dulu.
2. Supabase, SQL Editor: jalankan `supabase/migration_v3_tagihan_transfer_notif.sql` (kalau belum), lalu `supabase/migration_v4_login_utang_aset.sql`. Salin **kode_gabung** dari hasilnya. Setelah itu jalankan `supabase/migration_v5_rumah_undangan.sql`.
3. Supabase, Authentication, URL Configuration: isi Site URL dengan alamat situs Netlify.
   Email konfirmasi bawaan Supabase hanya terkirim ke anggota tim project. Pasang SMTP sendiri di Authentication, Emails, SMTP Settings sebelum dipakai orang lain.
4. Push kode ke GitHub. Netlify membangun ulang sendiri.
5. Buka situsnya, buat akun, konfirmasi lewat email, pilih Bunny atau Cow, masukkan kode gabung. Pasangan melakukan hal yang sama.

Sebelum SQL v4 dijalankan, aplikasi tetap jalan tanpa login. Sesudahnya, versi lama aplikasi tidak bisa membaca data, jadi langkah 2 dan 4 dilakukan berdekatan.

## Memasang dari nol

Jalankan file di `supabase/` berurutan: `schema.sql`, `migration_add_person.sql`, `migration_add_budget.sql`, `migration_add_assets_goals.sql`, `migration_v3_...sql`, `migration_v4_...sql`, `migration_v5_...sql`. Lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di `.env` (contoh: `.env.example`) dan di Netlify, Environment variables.

## Perintah

- `npm install`, lalu `npm run dev`: jalan di komputer
- `npm run demo`: versi coba dengan data contoh, tanpa Supabase
- `npm run build`: hasil siap pasang di `dist/`

## Keamanan

- Tiap orang atau pasangan punya rumah sendiri. Data satu rumah tidak bisa dibaca rumah lain (Row Level Security), dan satu rumah paling banyak dua akun. Login tersimpan di HP sampai tombol Keluar ditekan.
- PIN mengunci layar di HP itu saja, bukan pengganti login.
- Salinan data terakhir disimpan di HP untuk mode offline, dan dihapus saat keluar.
- `netlify/functions/hp.mjs` menerima notif dari HP di alamat `/hp/KUNCI`. Alamat ini hanya bisa menambah notif, tidak bisa membaca data. Ikut berganti kalau akun pasangan dikeluarkan.

## Shortcut siap pasang (opsional)

Buat Shortcut "Catat Bunny" sekali di iPhone, bagikan sebagai tautan iCloud, lalu isi tautannya di `VITE_SHORTCUT_URL`. Tombol pasang langsung muncul di halaman Sambungkan HP. Kosongkan alamat pribadimu sebelum membagikannya.

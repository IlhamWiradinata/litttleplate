# LittlePlate: panduan deploy gratis (Vercel + Supabase)

Aplikasi ini satu file statis (`index.html`) yang dihosting di Vercel. Data tidak lagi disimpan di browser,
melainkan di database Supabase (Postgres, paket gratis): akun, profil anak, pertumbuhan, asupan, progres modul, dan konten admin.

> XAMPP (Apache/PHP/MySQL) berjalan di komputer sendiri dan tidak bisa dijalankan di Vercel. Karena itu database memakai Supabase.

## 1. Siapkan database (sekali saja)
1. Buka proyek Supabase Anda (URL dan key sudah tertulis di bagian atas `index.html`; ganti bila memakai proyek baru).
2. SQL Editor: tempel seluruh isi `schema.sql`, lalu Run.
3. Authentication > Providers > Email: matikan **Confirm email** agar pendaftaran langsung bisa login (opsional, disarankan untuk uji coba).
4. Tabel lama `puskesmas_records` (dari prototipe) tidak dipakai lagi. Hapus bila tidak diperlukan karena kebijakan aksesnya terbuka.

## 2. Buat akun administrator
1. Buka aplikasi, daftar sebagai Ibu dengan email admin.
2. SQL Editor: `update public.profiles set role = 'admin' where email = 'email-admin@contoh.id';`
3. Login lewat tombol "Login Administrator" di bagian bawah halaman login.

## 3. Deploy ke Vercel (gratis)
- Lewat GitHub: unggah folder ini ke repositori, lalu vercel.com > Add New > Project > Import. Framework: **Other**, tanpa build command.
- Atau lewat CLI: `npm i -g vercel`, masuk ke folder ini, jalankan `vercel --prod`.

## Catatan keamanan
- Password dikelola Supabase Auth (tidak lagi disimpan di browser). Akses data dibatasi aturan RLS di `schema.sql`.
- Siapa pun masih bisa mendaftar sebagai Kader. Untuk produksi, tambahkan persetujuan admin sebelum akun Kader aktif.
- Kunci `sb_publishable_...` memang aman berada di sisi klien selama RLS aktif. Jangan pernah menaruh `service_role` key di file ini.

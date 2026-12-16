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


## Pembaruan pengelolaan akun administrator

- Tab **Master User** kini menyediakan tombol **Ubah data** pada setiap akun.
- Admin dapat memperbarui nama, nomor HP, Puskesmas, data anak untuk akun Ibu, serta RT/RW dan identitas Posyandu untuk akun Kader.
- Email login dan peran akun ditampilkan sebagai informasi tetap dan tidak diubah melalui formulir ini.
- Perubahan profil disimpan melalui fungsi Supabase `admin_update_profile`.

**Penting:** jalankan ulang file `schema.sql` pada Supabase SQL Editor agar fungsi `admin_update_profile` dibuat. Skrip ini menggunakan `create or replace function`, sehingga aman untuk memperbarui fungsi yang sudah ada. Setelah itu, deploy ulang seluruh file proyek.

Konten bahan makanan, resep, artikel, modul, prompt, kategori, dan daftar faskes tetap dimuat dari `public.app_content`. JavaScript hanya menyediakan struktur kosong dan logika aplikasi; tidak menyimpan salinan daftar konten tersebut. Pilihan bahan kalkulator juga dimulai kosong, mengikuti data bahan yang dimuat dari database.


## Upload video NutriEducation dari administrator

1. Jalankan ulang `schema.sql` di Supabase SQL Editor. Bagian Storage akan membuat bucket publik `mpasi-videos` dengan batas ukuran 100 MB dan kebijakan agar semua pengguna dapat menonton, tetapi hanya admin yang dapat mengunggah, mengubah, atau menghapus file.
2. Login sebagai administrator, buka tab **Modul NutriEducation**, lalu pilih **Tambah** atau **Ubah** pada modul.
3. Isi judul dan materi, kemudian pada bagian **Video Edukasi NutriEducation** tempel tautan YouTube/URL video atau pilih file video dari perangkat.
4. Klik **Simpan**. URL video disimpan bersama data modul pada `public.app_content`; file video disimpan di Storage bucket `mpasi-videos`.
5. Buka akun Ibu > NutriEducation untuk memastikan video tampil dan dapat diputar.

Format unggahan: MP4, WebM, OGG, atau MOV; ukuran maksimal 100 MB. Untuk file yang lebih besar, kompres video terlebih dahulu atau gunakan tautan YouTube.

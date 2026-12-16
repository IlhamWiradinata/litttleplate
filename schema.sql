-- LittlePlate: skema database Supabase. Jalankan sekali di Supabase > SQL Editor.

-- 1) Profil akun (peran: ibu / kader / admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'ibu' check (role in ('ibu','kader','admin')),
  full_name text not null default '',
  email text, phone text, puskesmas text,
  rt text, rw text, posyandu_no text, posyandu_name text,
  child_name text, child_birth_date date,
  created_at timestamptz default now()
);

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.my_puskesmas() returns text
language sql stable security definer set search_path = public as
$$ select puskesmas from public.profiles where id = auth.uid() $$;

-- Profil dibuat otomatis saat daftar. Peran admin TIDAK bisa dipilih dari aplikasi.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text := coalesce(new.raw_user_meta_data->>'role', 'ibu');
begin
  if r not in ('ibu','kader') then r := 'ibu'; end if;
  insert into public.profiles (id, role, full_name, email, phone, puskesmas, rt, rw, posyandu_no, posyandu_name, child_name, child_birth_date)
  values (new.id, r, coalesce(new.raw_user_meta_data->>'full_name',''), new.email,
          new.raw_user_meta_data->>'phone', new.raw_user_meta_data->>'puskesmas',
          new.raw_user_meta_data->>'rt', new.raw_user_meta_data->>'rw',
          new.raw_user_meta_data->>'posyandu_no', new.raw_user_meta_data->>'posyandu_name',
          new.raw_user_meta_data->>'child_name',
          nullif(new.raw_user_meta_data->>'child_birth_date','')::date);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
drop policy if exists "profil sendiri" on public.profiles;
drop policy if exists "admin lihat semua profil" on public.profiles;
drop policy if exists "ubah profil sendiri" on public.profiles;
create policy "profil sendiri" on public.profiles for select using (id = auth.uid());
create policy "admin lihat semua profil" on public.profiles for select using (public.my_role() = 'admin');
create policy "ubah profil sendiri" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = public.my_role());

-- 2) Data pemantauan balita untuk dashboard Kader
create table if not exists public.lp_records (
  user_id uuid primary key references auth.users(id) on delete cascade,
  mother_email text, puskesmas text, mother_name text, child_name text,
  payload jsonb, updated_at timestamptz default now()
);
alter table public.lp_records enable row level security;
drop policy if exists "ibu kelola data sendiri" on public.lp_records;
drop policy if exists "kader lihat faskes sendiri" on public.lp_records;
drop policy if exists "kader hapus faskes sendiri" on public.lp_records;
drop policy if exists "admin lihat semua data" on public.lp_records;
create policy "ibu kelola data sendiri" on public.lp_records for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "kader lihat faskes sendiri" on public.lp_records for select using (public.my_role() = 'kader' and puskesmas = public.my_puskesmas());
create policy "kader hapus faskes sendiri" on public.lp_records for delete using (public.my_role() = 'kader' and puskesmas = public.my_puskesmas());
create policy "admin lihat semua data" on public.lp_records for select using (public.my_role() = 'admin');

-- 3) Data aplikasi milik ibu (profil anak, pertumbuhan, asupan, progres modul, foto)
create table if not exists public.lp_user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb, updated_at timestamptz default now()
);
alter table public.lp_user_state enable row level security;
drop policy if exists "data sendiri" on public.lp_user_state;
create policy "data sendiri" on public.lp_user_state for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 4) Konten (resep, bahan, modul, artikel, quick prompt) - semua boleh baca, hanya admin boleh ubah
create table if not exists public.app_content (
  id text primary key, payload jsonb, updated_at timestamptz default now()
);
alter table public.app_content enable row level security;
drop policy if exists "konten dibaca semua" on public.app_content;
drop policy if exists "admin tambah konten" on public.app_content;
drop policy if exists "admin ubah konten" on public.app_content;
create policy "konten dibaca semua" on public.app_content for select using (true);
create policy "admin tambah konten" on public.app_content for insert with check (public.my_role() = 'admin');
create policy "admin ubah konten" on public.app_content for update using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

-- 5) Menjadikan sebuah akun sebagai administrator:
--    daftar dulu lewat aplikasi (sebagai Ibu), lalu jalankan (ganti emailnya):
-- update public.profiles set role = 'admin' where email = 'email-admin@contoh.id';

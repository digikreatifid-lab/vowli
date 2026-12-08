-- =============================================================================
-- Vowli Invitation (v3.0) — Halaman landing khusus WO (vowli.art/w/<alamat>)
-- Kolom baru hanya bisa diubah lewat API server (hak kolom authenticated tetap
-- hanya brand_name, logo_url, wa_number). Halaman publik dibaca server (service_role).
-- =============================================================================

alter table public.reseller_profiles
  add column if not exists landing_enabled boolean not null default false,
  add column if not exists landing_slug text,
  add column if not exists landing_tagline text not null default '',
  add column if not exists landing_themes text[] not null default '{}'::text[];

alter table public.reseller_profiles drop constraint if exists reseller_landing_slug_chk;
alter table public.reseller_profiles
  add constraint reseller_landing_slug_chk
  check (landing_slug is null or (landing_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(landing_slug) between 3 and 40));

alter table public.reseller_profiles drop constraint if exists reseller_landing_tagline_chk;
alter table public.reseller_profiles
  add constraint reseller_landing_tagline_chk check (char_length(landing_tagline) <= 200);

alter table public.reseller_profiles drop constraint if exists reseller_landing_themes_chk;
alter table public.reseller_profiles
  add constraint reseller_landing_themes_chk check (cardinality(landing_themes) <= 60);

create unique index if not exists reseller_profiles_landing_slug_uidx
  on public.reseller_profiles (landing_slug)
  where landing_slug is not null;

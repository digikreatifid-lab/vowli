-- 19. Pengaturan harga yang bisa diubah owner dari /admin (tab "Harga").
-- Nilai disimpan sebagai JSON di app_settings.key = 'pricing'.
-- Bila baris belum ada / kolom kosong, aplikasi memakai harga bawaan di src/lib/constants.ts.

create table if not exists public.app_settings (
  key text primary key
    constraint app_settings_key_chk check (key ~ '^[a-z0-9_]{2,40}$'),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

-- Harga bersifat publik (tampil di halaman utama), jadi boleh dibaca siapa saja.
-- Penulisan hanya lewat service role di /api/admin/pricing (setelah cek admin).
grant select on public.app_settings to anon, authenticated;
grant all on public.app_settings to service_role;

drop policy if exists app_settings_select_public on public.app_settings;
create policy app_settings_select_public
  on public.app_settings for select
  to anon, authenticated
  using (key = 'pricing');

insert into public.app_settings (key, value)
values (
  'pricing',
  jsonb_build_object(
    'LITE_IDR', 49000,
    'PRO_IDR', 99000,
    'ORDER_BUMP_QR_IDR', 49000,
    'RENEW_LITE_IDR', 29000,
    'RENEW_PRO_IDR', 39000,
    'WO_QUOTA_10_IDR', 350000,
    'WO_QUOTA_25_IDR', 650000,
    'featured_voucher_code', null
  )
)
on conflict (key) do nothing;

-- Voucher contoh peluncuran (bisa dimatikan / diubah di /admin → Kode Promo).
insert into public.vouchers (code, description, discount_type, discount_value, applicable_items, max_uses, is_active)
values ('LAUNCH20', 'Potongan peluncuran Rp20.000 paket Pro', 'fixed', 20000, array['pro']::text[], 1000, true)
on conflict (code) do nothing;

notify pgrst, 'reload schema';

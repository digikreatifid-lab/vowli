-- =============================================================================
-- Vowli Invitation (v3.0) — Registrasi Tema Ke-4: Romantic Blush Peony 3D
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values (
  'blush-peony-3d',
  'Romantic Blush Peony 3D',
  'pro',
  true,
  true,
  0
)
on conflict (id) do update
set
  name = excluded.name,
  min_tier = excluded.min_tier,
  supports_3d = excluded.supports_3d,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

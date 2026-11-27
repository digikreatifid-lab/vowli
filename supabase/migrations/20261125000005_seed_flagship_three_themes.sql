-- =============================================================================
-- Vowli Invitation (v3.0) — Registrasi 3 Tema Utama Flagship:
-- 1. Moon Navy (moon-navy)
-- 2. Midnight Emerald (midnight-emerald)
-- 3. Seraphine (seraphine)
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values
  ('moon-navy', 'Moon Navy', 'pro', true, true, 1),
  ('midnight-emerald', 'Midnight Emerald', 'pro', true, true, 2),
  ('seraphine', 'Seraphine', 'pro', true, true, 3),
  ('ivory-editorial', 'Ivory Editorial', 'lite', false, true, 4),
  ('blush-peony-3d', 'Romantic Blush Peony 3D', 'pro', true, true, 5),
  ('sky-blue-palace-3d', 'Sky Blue Palace 3D', 'pro', true, true, 6),
  ('sage-botanical-3d', 'Sage Botanical 3D', 'pro', true, true, 7)
on conflict (id) do update
set
  name = excluded.name,
  min_tier = excluded.min_tier,
  supports_3d = excluded.supports_3d,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;

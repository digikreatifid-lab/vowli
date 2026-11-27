-- =============================================================================
-- Vowli Invitation (v3.0) — Initial Theme Registry & Launch Promo Seed
-- =============================================================================

insert into public.themes (id, slug, name, description, min_tier, supports_3d, is_active, sort_order)
values
  (
    'ivory-editorial',
    'ivory-editorial',
    'Ivory Editorial',
    'Tata letak kertas gading bersih dengan tipografi serif klasik untuk undangan formal.',
    'lite',
    false,
    true,
    1
  ),
  (
    'sky-blue-palace-3d',
    'sky-blue-palace-3d',
    'Sky Blue Palace 3D',
    'Tema unggulan dengan gerbang sampul CSS 3D, parallax ornamen botani 2.5D, dan kartu rekening 3D tilt.',
    'pro',
    true,
    true,
    2
  )
on conflict (id) do update
  set name = excluded.name,
      description = excluded.description,
      min_tier = excluded.min_tier,
      supports_3d = excluded.supports_3d,
      is_active = excluded.is_active,
      sort_order = excluded.sort_order;

insert into public.vouchers (code, description, discount_type, discount_value, applicable_items, max_uses, is_active)
values
  (
    'LAUNCH20',
    'Potongan peluncuran Rp20.000 khusus paket Pro (Rp99.000 -> Rp79.000)',
    'fixed',
    20000,
    array['pro']::text[],
    1000,
    true
  )
on conflict (code) do update
  set description = excluded.description,
      discount_type = excluded.discount_type,
      discount_value = excluded.discount_value,
      applicable_items = excluded.applicable_items,
      is_active = excluded.is_active;

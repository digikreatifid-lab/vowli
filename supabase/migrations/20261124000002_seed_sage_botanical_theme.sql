-- =============================================================================
-- Vowli Invitation (v3.0) — Register Additional Pro 3D Theme: sage-botanical-3d
-- =============================================================================

insert into public.themes (id, slug, name, description, min_tier, supports_3d, is_active, sort_order)
values (
  'sage-botanical-3d',
  'sage-botanical-3d',
  'Sage Botanical 3D',
  'Nuansa taman hijau sage dengan gerbang 3D lembut, daun bergoyang 2.5D, dan amplop tilt.',
  'pro',
  true,
  true,
  3
)
on conflict (id) do update
  set name = excluded.name,
      description = excluded.description,
      min_tier = excluded.min_tier,
      supports_3d = excluded.supports_3d,
      is_active = excluded.is_active,
      sort_order = excluded.sort_order;

-- =============================================================================
-- Vowli Invitation (v3.0) — 6 tema kategori Minimalis (Theme Kit)
-- Monochrome Atelier, Sable & Sand, Sage & Shadow, Slate & Silver, Mauve Noir, Noir & Petal.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values
  ('monochrome-atelier', 'Monochrome Atelier', 'pro', true, true, 26),
  ('sable-and-sand', 'Sable & Sand', 'pro', true, true, 27),
  ('sage-and-shadow', 'Sage & Shadow', 'pro', true, true, 28),
  ('slate-and-silver', 'Slate & Silver', 'pro', true, true, 29),
  ('mauve-noir', 'Mauve Noir', 'pro', true, true, 30),
  ('noir-and-petal', 'Noir & Petal', 'pro', true, true, 31)
on conflict (id) do nothing;

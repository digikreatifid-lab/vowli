-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Sylvan Mist (Theme Kit)
-- Hutan pinus berkabut, burung merak, pakis & magnolia, bingkai cermin hijau-emas.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('sylvan-mist', 'Sylvan Mist', 'pro', true, true, 6)
on conflict (id) do nothing;

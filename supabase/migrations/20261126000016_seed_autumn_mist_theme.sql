-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Autumn Mist (Theme Kit)
-- Lukisan cat air oriental musim gugur: maple, ginkgo, gunung berkabut, paviliun danau,
-- bingkai merah-emas berukir, dengan efek daun maple berguguran dan kabut tipis.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('autumn-mist', 'Autumn Mist', 'pro', true, true, 14)
on conflict (id) do nothing;

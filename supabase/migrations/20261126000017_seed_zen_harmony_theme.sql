-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Zen Harmony (Theme Kit)
-- Lukisan cat air zen bernuansa lavender: plum, pinus, bulan emas, kolam koi,
-- bingkai lavender berukir, dengan efek kelopak plum dan butiran cahaya emas.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('zen-harmony', 'Zen Harmony', 'pro', true, true, 15)
on conflict (id) do nothing;

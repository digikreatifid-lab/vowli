-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Blue Moon (Theme Kit, mode gelap)
-- Bulan purnama biru di atas danau, tirai bunga biru, mawar & hydrangea biru,
-- bingkai cermin perak-biru, dengan efek kupu-kupu bercahaya + bintang berkelip.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('blue-moon', 'Blue Moon', 'pro', true, true, 12)
on conflict (id) do nothing;

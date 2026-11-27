-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Borealis Vow (Theme Kit, mode gelap)
-- Aurora hijau-ungu di atas danau beku, gazebo kaca, lentera, mawar & anggrek,
-- bingkai cermin emas-teal, dengan efek aurora mengalun + bintang berkelip.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('borealis-vow', 'Borealis Vow', 'pro', true, true, 11)
on conflict (id) do nothing;

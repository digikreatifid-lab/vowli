-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Amethyst Dusk (Theme Kit)
-- Taman senja ungu, wisteria, lentera terbang, jembatan batu, gazebo, mawar mauve,
-- bingkai cermin ungu-emas, dengan efek lentera terbang + kunang-kunang.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('amethyst-dusk', 'Amethyst Dusk', 'pro', true, true, 9)
on conflict (id) do nothing;

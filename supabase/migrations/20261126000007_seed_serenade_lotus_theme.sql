-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Serenade Lotus (Theme Kit)
-- Paviliun kubah toska di kolam teratai, sakura lavender, bingkai cermin toska-emas.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('serenade-lotus', 'Serenade Lotus', 'pro', true, true, 5)
on conflict (id) do nothing;

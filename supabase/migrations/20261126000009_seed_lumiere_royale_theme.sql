-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Lumière Royale (Theme Kit)
-- Ballroom gading, lampu kristal, gapura pualam, mawar dusty rose, cermin emas barok.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('lumiere-royale', 'Lumière Royale', 'pro', true, true, 7)
on conflict (id) do nothing;

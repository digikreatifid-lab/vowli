-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Jardin Ivoire (Theme Kit)
-- Taman Prancis: gapura emas, tirai sifon gading, ranunculus peach, eucalyptus sage.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('jardin-ivoire', 'Jardin Ivoire', 'pro', true, true, 4)
on conflict (id) do nothing;

-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Puri Kamboja (Theme Kit)
-- Adat Bali: gapura puri bata merah berukir emas, lentera batu, kolam, daun palem
-- dan bunga kamboja, dengan efek kelopak kamboja yang melayang pelan.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('puri-kamboja', 'Puri Kamboja', 'pro', true, true, 20)
on conflict (id) do nothing;

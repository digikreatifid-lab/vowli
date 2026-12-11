-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Siger Tapis Kencana (Theme Kit)
-- Adat Lampung: gapura kayu bermotif tapis emas, mahkota siger, lentera, krisan emas
-- dan melati, dengan efek kelopak melayang dan kilau emas.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('siger-tapis', 'Siger Tapis Kencana', 'pro', true, true, 25)
on conflict (id) do nothing;

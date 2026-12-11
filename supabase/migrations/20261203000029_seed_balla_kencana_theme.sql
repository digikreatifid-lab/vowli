-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Balla Kencana (Theme Kit)
-- Adat Bugis-Makassar: gapura rumah panggung toska berukir emas, lentera, perahu pinisi,
-- anggrek ungu dan mawar putih, dengan efek kelopak anggrek melayang dan kilau emas.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('balla-kencana', 'Balla Kencana', 'pro', true, true, 23)
on conflict (id) do nothing;

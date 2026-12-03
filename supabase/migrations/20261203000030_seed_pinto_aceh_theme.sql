-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Pinto Aceh Kencana (Theme Kit)
-- Adat Aceh: gapura hitam-hijau berukir emas bermotif pintu Aceh, lentera, masjid kubah
-- putih, melati dan cempaka, dengan efek kelopak melati melayang dan kilau emas.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('pinto-aceh', 'Pinto Aceh Kencana', 'pro', true, true, 24)
on conflict (id) do nothing;

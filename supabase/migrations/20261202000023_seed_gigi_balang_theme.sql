-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Gigi Balang (Theme Kit)
-- Adat Betawi: rumah panggung hijau berlisplang gigi balang emas, lampu gantung, balustrade,
-- mawar merah dan melati, dengan efek kelopak melati dan mawar yang melayang pelan.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('gigi-balang', 'Gigi Balang', 'pro', true, true, 17)
on conflict (id) do nothing;

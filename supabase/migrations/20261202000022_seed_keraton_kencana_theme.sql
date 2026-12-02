-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Keraton Kencana (Theme Kit)
-- Adat Jawa: gapura kayu berukir emas, lampu gantung, untaian melati, sedap malam dan anggrek,
-- dengan efek kelopak melati yang melayang pelan.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('keraton-kencana', 'Keraton Kencana', 'pro', true, true, 16)
on conflict (id) do nothing;

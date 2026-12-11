-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Siger Parahyangan (Theme Kit)
-- Adat Sunda: gapura ukir bermahkota siger, untaian melati, mega mendung, bukit
-- Parahyangan berkabut, dengan efek kelopak melati melayang dan kabut tipis.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('siger-parahyangan', 'Siger Parahyangan', 'pro', true, true, 21)
on conflict (id) do nothing;

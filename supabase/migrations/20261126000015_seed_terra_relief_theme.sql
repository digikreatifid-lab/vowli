-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Terra Relief (Theme Kit)
-- Relief plester krem bergaya taman zen: awan berukir, gunung, jembatan batu, pinus,
-- bunga plum, bingkai kapsul berukir, dengan efek kelopak bunga berguguran.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('terra-relief', 'Terra Relief', 'pro', true, true, 13)
on conflict (id) do nothing;

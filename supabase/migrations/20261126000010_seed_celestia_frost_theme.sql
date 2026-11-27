-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Celestia Frost (Theme Kit)
-- Taman kristal es bersalju, lengkungan kaca, mawar putih, hydrangea biru-pink,
-- bingkai cermin perak, dengan efek hujan salju.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('celestia-frost', 'Celestia Frost', 'pro', true, true, 8)
on conflict (id) do nothing;

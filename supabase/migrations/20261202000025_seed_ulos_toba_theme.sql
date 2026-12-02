-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Ulos Toba (Theme Kit)
-- Adat Batak: gapura rumah bolon berukir gorga merah-hitam-emas, danau Toba berkabut,
-- mawar marun dan lily, dengan efek kelopak mawar yang melayang pelan.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('ulos-toba', 'Ulos Toba', 'pro', true, true, 19)
on conflict (id) do nothing;

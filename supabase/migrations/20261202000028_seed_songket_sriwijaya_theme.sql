-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Songket Sriwijaya (Theme Kit)
-- Adat Palembang: gapura marun berukir emas bermotif songket, mahkota teratai, lentera,
-- Sungai Musi, dengan efek kelopak teratai melayang dan kilau emas songket.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('songket-sriwijaya', 'Songket Sriwijaya', 'pro', true, true, 22)
on conflict (id) do nothing;

-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Nocturne Royal (Theme Kit, mode gelap)
-- Balkon pualam di bawah bulan sabit, lentera emas, danau malam, mawar burgundy,
-- bingkai cermin emas, dengan efek bintang berkelip + bintang jatuh.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('nocturne-royal', 'Nocturne Royal', 'pro', true, true, 10)
on conflict (id) do nothing;

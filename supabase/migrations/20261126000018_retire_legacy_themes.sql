-- =============================================================================
-- Vowli Invitation (v3.0) — Pensiunkan 4 tema lama
-- Ivory Editorial, Romantic Blush Peony 3D, Sky Blue Palace 3D, dan Sage Botanical 3D
-- dihapus dari kode. Baris tema dinonaktifkan (tidak dihapus) supaya undangan lama yang
-- masih menyimpan theme_id ini tetap aman; tampilannya jatuh ke tema cadangan Lite.
-- Jardin Ivoire, Serenade Lotus, Sylvan Mist, dan Lumiere Royale menjadi tema paket Lite.
-- =============================================================================

update public.themes
set is_active = false
where id in ('ivory-editorial', 'blush-peony-3d', 'sky-blue-palace-3d', 'sage-botanical-3d');

update public.themes
set min_tier = 'lite'
where id in ('jardin-ivoire', 'serenade-lotus', 'sylvan-mist', 'lumiere-royale');

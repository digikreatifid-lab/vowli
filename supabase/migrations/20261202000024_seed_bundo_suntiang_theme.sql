-- =============================================================================
-- Vowli Invitation (v3.0) — Tema Bundo Suntiang (Theme Kit)
-- Adat Minang: rumah gadang berukir merah marun dan emas, mahkota suntiang, mawar marun dan krem,
-- dengan efek kelopak mawar yang melayang pelan.
-- =============================================================================

insert into public.themes (id, name, min_tier, supports_3d, is_active, sort_order)
values ('bundo-suntiang', 'Bundo Suntiang', 'pro', true, true, 18)
on conflict (id) do nothing;

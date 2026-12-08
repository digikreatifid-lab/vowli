-- =============================================================================
-- Vowli Invitation (v3.0) — WO boleh membantu mengedit undangan yang sudah diserahkan
-- Hak kolom tetap: authenticated hanya bisa mengubah slug, theme_id, content_json.
-- Kepemilikan (owner_id), status, dan masa aktif tidak bisa disentuh WO.
-- =============================================================================

drop policy if exists invitations_update_brand_owner on public.invitations;
create policy invitations_update_brand_owner
  on public.invitations for update
  to authenticated
  using (brand_owner_id = (select auth.uid()))
  with check (brand_owner_id = (select auth.uid()));

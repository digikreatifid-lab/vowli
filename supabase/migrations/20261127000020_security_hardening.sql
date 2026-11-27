-- 20. Penguatan keamanan (hasil audit 2026-11-27). Aman dijalankan berulang.

-- (a) Daftar kode voucher tidak boleh dibaca user biasa (cegah pencurian kode promo).
--     Server memeriksa voucher lewat service role di /api/checkout/*.
drop policy if exists vouchers_select_active on public.vouchers;
revoke select on public.vouchers from authenticated, anon;

-- (b) Kolom ip_hash di rsvps tidak boleh dibaca publik (hash IP bisa ditebak balik).
revoke select on public.rsvps from anon, authenticated;
grant select (id, invitation_id, guest_name, attendance, pax, message, is_hidden, created_at)
  on public.rsvps to anon, authenticated;

-- (c) Undangan Lite yang sudah aktif tidak boleh memakai fitur khusus Pro
--     (tema Pro, MP3 kustom, video YouTube galeri), walau lewat API langsung.
create or replace function private.enforce_lite_tier_features()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_min_tier text;
begin
  if new.status = 'active' and new.tier <> 'pro' then
    select min_tier into v_min_tier from public.themes where id = new.theme_id;
    if v_min_tier = 'pro' then
      raise exception 'TIER_FEATURE_LOCKED: tema Pro';
    end if;
    if coalesce(new.content_json #>> '{bgm,custom_mp3_url}', '') <> ''
       and coalesce(new.content_json #>> '{bgm,source}', '') = 'mp3'
       and coalesce(new.content_json #>> '{bgm,enabled}', 'false') = 'true' then
      raise exception 'TIER_FEATURE_LOCKED: MP3 kustom';
    end if;
    if coalesce(new.content_json #>> '{sections,gallery}', 'false') = 'true'
       and btrim(coalesce(new.content_json #>> '{gallery,youtube_url}', '')) <> '' then
      raise exception 'TIER_FEATURE_LOCKED: video galeri';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists invitations_enforce_lite_tier on public.invitations;
create trigger invitations_enforce_lite_tier
  before update of theme_id, content_json on public.invitations
  for each row execute function private.enforce_lite_tier_features();

-- (d) Perbaikan fungsional: tamu (anon) tidak bisa membaca daftar ucapan karena kebijakan
--     RLS rsvps menyentuh tabel invitations yang tidak boleh dibaca anon. Pakai fungsi
--     security definer yang hanya mengembalikan true/false.
create or replace function public.rsvp_invitation_visible(p_invitation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.invitations i
    where i.id = p_invitation_id
      and i.status = 'active'
      and (i.expires_at is null or i.expires_at > now())
  );
$$;

revoke all on function public.rsvp_invitation_visible(uuid) from public;
grant execute on function public.rsvp_invitation_visible(uuid) to anon, authenticated, service_role;

drop policy if exists rsvps_select_public_visible on public.rsvps;
create policy rsvps_select_public_visible
  on public.rsvps for select
  to anon, authenticated
  using (is_hidden = false and public.rsvp_invitation_visible(invitation_id));

notify pgrst, 'reload schema';

-- Audit keamanan tahap 3 (2026-12-05).
-- 1) RSVP hanya lewat server (rate limit tidak bisa dilewati dengan memanggil RPC langsung).
-- 2) Batas wajar data milik user agar database tidak bisa dibanjiri lewat REST langsung.
-- 3) Hak tabel app_settings dirapikan (hanya baca untuk publik).
-- 4) Slug undangan tidak boleh memakai nama halaman baru.

-- 1. submit_rsvp hanya boleh dipanggil server (service_role) ---------------------------
revoke all on function public.submit_rsvp(text, text, text, integer, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_rsvp(text, text, text, integer, text, text)
  to service_role;

-- 2a. Ukuran isi undangan maksimal 512 KB (isi normal di bawah 60 KB) ----------------------
alter table public.invitations
  drop constraint if exists invitations_content_size_chk;
alter table public.invitations
  add constraint invitations_content_size_chk
  check (octet_length(content_json::text) <= 524288) not valid;

-- 2b. Panjang kolom yang bisa diubah user sendiri lewat REST --------------------------------
alter table public.profiles drop constraint if exists profiles_name_len_chk;
alter table public.profiles
  add constraint profiles_name_len_chk check (char_length(name) <= 120) not valid;
alter table public.profiles drop constraint if exists profiles_phone_len_chk;
alter table public.profiles
  add constraint profiles_phone_len_chk check (phone is null or char_length(phone) <= 20) not valid;

alter table public.reseller_profiles drop constraint if exists reseller_brand_len_chk;
alter table public.reseller_profiles
  add constraint reseller_brand_len_chk check (
    (brand_name is null or char_length(brand_name) <= 100)
    and (wa_number is null or char_length(wa_number) <= 60)
    and (logo_url is null or char_length(logo_url) <= 2048)
  ) not valid;

alter table public.guests drop constraint if exists guests_phone_len_chk;
alter table public.guests
  add constraint guests_phone_len_chk check (phone is null or char_length(phone) <= 30) not valid;

-- 2c. Kuota wajar: draf per akun dan tamu per undangan ---------------------------------------
-- security invoker: current_user = peran pemanggil (authenticated / service_role).
create or replace function private.enforce_owner_row_caps()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  -- Server (service_role) dan admin tidak dibatasi.
  if current_user in ('postgres', 'service_role') or (select private.is_admin()) then
    return new;
  end if;

  if tg_table_name = 'invitations' then
    select count(*) into v_count
    from public.invitations i
    where i.owner_id = new.owner_id and i.status = 'draft';
    if v_count >= 100 then
      raise exception 'DRAFT_LIMIT_REACHED' using errcode = 'P0001';
    end if;
  elsif tg_table_name = 'guests' then
    select count(*) into v_count
    from public.guests g
    where g.invitation_id = new.invitation_id;
    if v_count >= 5000 then
      raise exception 'GUEST_LIMIT_REACHED' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_owner_row_caps() from public, anon, authenticated;

drop trigger if exists trg_invitations_owner_caps on public.invitations;
create trigger trg_invitations_owner_caps
  before insert on public.invitations
  for each row execute function private.enforce_owner_row_caps();

drop trigger if exists trg_guests_owner_caps on public.guests;
create trigger trg_guests_owner_caps
  before insert on public.guests
  for each row execute function private.enforce_owner_row_caps();

-- 3. app_settings: publik hanya boleh membaca --------------------------------------------
revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to anon, authenticated;

-- Hak yang tidak pernah dipakai aplikasi (TRUNCATE tidak tunduk pada RLS).
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- 4. Daftar slug terlarang ditambah halaman baru -----------------------------------------
create or replace function private.enforce_invitation_locks()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_reserved constant text[] := array[
    'admin', 'api', 'auth', 'builder', 'checkout', 'cron', 'dashboard',
    'login', 'logout', 'onboarding', 'pricing', 'preview', 'register',
    'reseller', 'scan', 'settings', 'static', 'themes', 'webhooks',
    '_next', 'favicon-ico', 'robots-txt', 'sitemap-xml',
    'mulai', 'lupa-password', 'atur-password', 'tema', 'untuk-wo', 'harga'
  ];
  v_old_bride_full text;
  v_new_bride_full text;
  v_old_groom_full text;
  v_new_groom_full text;
begin
  new.slug := lower(btrim(new.slug));

  if new.slug = any(v_reserved) then
    raise exception 'SLUG_RESERVED' using errcode = 'P0001';
  end if;

  if tg_op = 'UPDATE' then
    -- 1. Kunci slug permanen begitu undangan pernah dipublikasikan
    if old.published_at is not null and new.slug is distinct from old.slug then
      raise exception 'SLUG_LOCKED' using errcode = 'P0001';
    end if;

    -- 2. Revisi nama lengkap mempelai dibatasi maksimal H+7 pasca-publikasi (anti-reuse 2 pasangan)
    if old.published_at is not null
       and now() > (old.published_at + interval '7 days')
       and current_user not in ('postgres', 'service_role')
       and not (select private.is_admin())
    then
      v_old_bride_full := coalesce(btrim(old.content_json #>> '{couple,bride,full}'), '');
      v_new_bride_full := coalesce(btrim(new.content_json #>> '{couple,bride,full}'), '');
      v_old_groom_full := coalesce(btrim(old.content_json #>> '{couple,groom,full}'), '');
      v_new_groom_full := coalesce(btrim(new.content_json #>> '{couple,groom,full}'), '');

      if (v_old_bride_full <> '' and v_new_bride_full is distinct from v_old_bride_full)
         or (v_old_groom_full <> '' and v_new_groom_full is distinct from v_old_groom_full)
      then
        raise exception 'COUPLE_NAME_LOCKED' using errcode = 'P0001';
      end if;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_invitation_locks() from public, anon, authenticated;

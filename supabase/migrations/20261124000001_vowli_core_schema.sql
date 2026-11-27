-- =============================================================================
-- Vowli Invitation (v3.0) — Core Schema, Strict RLS, Lock Triggers & Atomic RPCs
-- Target: Supabase PostgreSQL 15+
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 0. Private Helper Schema (Not Exposed to PostgREST Data API)
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role, authenticated;

-- -----------------------------------------------------------------------------
-- 1. Core 9 Domain Tables + Security Operational Tables
-- -----------------------------------------------------------------------------

-- 1.1 profiles: Identitas akun & kontrol RBAC (user / reseller / admin)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text,
  role text not null default 'user'
    constraint profiles_role_chk check (role in ('user', 'reseller', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.2 reseller_profiles: Profil White-Label Wedding Organizer (WO) & saldo kuota
create table public.reseller_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  brand_name text not null default '',
  logo_url text
    constraint reseller_logo_https_chk check (logo_url is null or logo_url ~ '^https?://'),
  wa_number text,
  quota_balance integer not null default 0
    constraint reseller_quota_nonnegative_chk check (quota_balance >= 0),
  quota_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.3 quota_ledgers: Jejak audit penambahan & pemotongan kuota WO (append-only)
create table public.quota_ledgers (
  id uuid primary key default gen_random_uuid(),
  reseller_id uuid not null references public.reseller_profiles(user_id) on delete restrict,
  delta integer not null
    constraint quota_ledgers_nonzero_delta_chk check (delta <> 0),
  balance_after integer not null
    constraint quota_ledgers_balance_nonnegative_chk check (balance_after >= 0),
  reason text not null
    constraint quota_ledgers_reason_chk check (reason in ('purchase', 'activation', 'admin_adjustment', 'refund')),
  reference_id uuid,
  note text,
  created_at timestamptz not null default now()
);

-- 1.4 themes: Katalog tema terdaftar di Theme Registry
create table public.themes (
  id text primary key
    constraint themes_id_format_chk check (id ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  slug text not null unique
    constraint themes_slug_format_chk check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  description text not null default '',
  thumbnail_url text,
  min_tier text not null default 'lite'
    constraint themes_min_tier_chk check (min_tier in ('lite', 'pro')),
  supports_3d boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Slug tema otomatis sama dengan id bila seed tidak mengisinya.
create or replace function public.themes_fill_slug()
returns trigger
language plpgsql
as $$
begin
  if new.slug is null or new.slug = '' then
    new.slug := new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists themes_fill_slug_trg on public.themes;
create trigger themes_fill_slug_trg
  before insert on public.themes
  for each row execute function public.themes_fill_slug();

-- 1.5 invitations: Entitas inti undangan (publik hanya bisa baca jika status = 'active')
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique
    constraint invitations_slug_format_chk check (
      slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
      and char_length(slug) between 3 and 80
    ),
  theme_id text not null references public.themes(id) on update cascade,
  tier text not null default 'lite'
    constraint invitations_tier_chk check (tier in ('lite', 'pro')),
  status text not null default 'draft'
    constraint invitations_status_chk check (status in ('draft', 'active', 'expired')),
  is_whitelabel boolean not null default false,
  has_qr_checkin boolean not null default false,
  checkin_key uuid not null default gen_random_uuid(),
  preview_token uuid not null default gen_random_uuid(),
  preview_expires_at timestamptz not null default (now() + interval '48 hours'),
  content_json jsonb not null default '{}'::jsonb
    constraint invitations_content_object_chk check (jsonb_typeof(content_json) = 'object')
    constraint invitations_gallery_max_15_chk check (
      (content_json -> 'gallery' -> 'photos' is null)
      or (
        jsonb_typeof(content_json -> 'gallery' -> 'photos') = 'array'
        and jsonb_array_length(content_json -> 'gallery' -> 'photos') <= 15
      )
    ),
  published_at timestamptz,
  expires_at timestamptz,
  renewal_count integer not null default 0
    constraint invitations_renewal_nonnegative_chk check (renewal_count >= 0),
  media_purged_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invitations_active_dates_chk check (
    status <> 'active' or (published_at is not null and expires_at is not null)
  )
);

-- 1.6 guests: Daftar tamu sebar WhatsApp & tiket QR Check-in unik
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  name text not null
    constraint guests_name_len_chk check (char_length(btrim(name)) between 1 and 120),
  phone text,
  is_sent boolean not null default false,
  qr_token uuid not null unique default gen_random_uuid(),
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.7 rsvps: Konfirmasi kehadiran & ucapan Buku Tamu (pax 1..10)
create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null
    constraint rsvps_guest_name_len_chk check (char_length(btrim(guest_name)) between 1 and 100),
  attendance text not null
    constraint rsvps_attendance_chk check (attendance in ('Hadir', 'Ragu', 'Tidak Hadir')),
  pax smallint not null default 1
    constraint rsvps_pax_range_chk check (pax between 1 and 10),
  message text not null
    constraint rsvps_message_len_chk check (char_length(btrim(message)) between 1 and 600),
  is_hidden boolean not null default false,
  ip_hash text,
  created_at timestamptz not null default now()
);

-- 1.8 transactions: Invoice QRIS/VA & kunci idempotensi webhook (gateway_ref UNIQUE)
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  invitation_id uuid references public.invitations(id) on delete set null,
  item_type text not null
    constraint transactions_item_type_chk check (
      item_type in ('lite', 'pro', 'renew_1y', 'quota_10', 'quota_25')
    ),
  payment_method text not null default 'qris'
    constraint transactions_payment_method_chk check (payment_method in ('qris', 'va')),
  voucher_code text,
  addons_json jsonb not null default '{}'::jsonb
    constraint transactions_addons_object_chk check (jsonb_typeof(addons_json) = 'object'),
  base_amount integer not null
    constraint transactions_base_amount_chk check (base_amount >= 0),
  discount_amount integer not null default 0
    constraint transactions_discount_amount_chk check (discount_amount >= 0),
  admin_fee integer not null default 0
    constraint transactions_admin_fee_chk check (admin_fee >= 0),
  gross_amount integer not null
    constraint transactions_gross_amount_chk check (gross_amount >= 1000),
  gateway_provider text not null default 'midtrans',
  gateway_ref text not null unique,
  snap_token text,
  payment_url text,
  status text not null default 'pending'
    constraint transactions_status_chk check (
      status in ('pending', 'paid', 'failed', 'expired', 'refunded')
    ),
  paid_at timestamptz,
  expires_at timestamptz not null default (now() + interval '60 minutes'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.9 vouchers: Kode promo peluncuran (mis. LAUNCH20)
create table public.vouchers (
  code text primary key
    constraint vouchers_code_upper_chk check (code = upper(btrim(code)) and char_length(code) between 3 and 32),
  description text not null default '',
  discount_type text not null
    constraint vouchers_discount_type_chk check (discount_type in ('fixed', 'percent')),
  discount_value integer not null
    constraint vouchers_discount_value_chk check (
      discount_value > 0
      and (discount_type <> 'percent' or discount_value <= 100)
    ),
  applicable_items text[] not null default array['pro']::text[],
  max_uses integer
    constraint vouchers_max_uses_chk check (max_uses is null or max_uses > 0),
  used_count integer not null default 0
    constraint vouchers_used_count_chk check (used_count >= 0),
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  constraint vouchers_usage_cap_chk check (max_uses is null or used_count <= max_uses)
);

-- 1.10 Operational Security: Rate Limits & Payment Webhook Audit Logs
create table public.rate_limits (
  bucket_key text primary key,
  hits integer not null default 1,
  window_started_at timestamptz not null default now()
);

create table public.payment_webhook_logs (
  id uuid primary key default gen_random_uuid(),
  gateway_provider text not null,
  gateway_ref text,
  signature_valid boolean not null,
  event_status text,
  outcome text not null,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. Foreign Key, Uniqueness & Hot-Path Indexes
-- -----------------------------------------------------------------------------
create index quota_ledgers_reseller_id_idx
  on public.quota_ledgers (reseller_id, created_at desc);

create unique index quota_ledgers_unique_purchase_idx
  on public.quota_ledgers (reference_id)
  where reason = 'purchase' and reference_id is not null;

create unique index quota_ledgers_unique_activation_idx
  on public.quota_ledgers (reference_id)
  where reason = 'activation' and reference_id is not null;

create index invitations_owner_id_idx
  on public.invitations (owner_id, created_at desc);

create index invitations_theme_id_idx
  on public.invitations (theme_id);

create index invitations_expiry_sweep_idx
  on public.invitations (expires_at)
  where status in ('active', 'expired') and media_purged_at is null;

create index guests_invitation_id_idx
  on public.guests (invitation_id, created_at desc);

create index rsvps_invitation_all_idx
  on public.rsvps (invitation_id, created_at desc);

create index rsvps_invitation_visible_idx
  on public.rsvps (invitation_id, created_at desc)
  where is_hidden = false;

create index transactions_user_id_idx
  on public.transactions (user_id, created_at desc);

create index transactions_invitation_id_idx
  on public.transactions (invitation_id)
  where invitation_id is not null;

create index payment_webhook_logs_gateway_ref_idx
  on public.payment_webhook_logs (gateway_ref, created_at desc);

-- -----------------------------------------------------------------------------
-- 3. Private Helper Functions & Triggers
-- -----------------------------------------------------------------------------
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated, service_role;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

create trigger trg_reseller_profiles_updated_at
  before update on public.reseller_profiles
  for each row execute function private.touch_updated_at();

create trigger trg_invitations_updated_at
  before update on public.invitations
  for each row execute function private.touch_updated_at();

create trigger trg_guests_updated_at
  before update on public.guests
  for each row execute function private.touch_updated_at();

create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function private.touch_updated_at();

-- Auto-provision baris profiles saat pengguna mendaftar lewat Supabase Auth
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'Pengguna Vowli'), '@', 1)
  );

  insert into public.profiles (id, name, role)
  values (new.id, left(v_name, 100), 'user')
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

-- Anti-Curang: Blokir slug sistem, kunci slug permanen pasca-publikasi, & kunci nama mempelai > H+7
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
    '_next', 'favicon-ico', 'robots-txt', 'sitemap-xml'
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

create trigger trg_enforce_invitation_locks
  before insert or update on public.invitations
  for each row execute function private.enforce_invitation_locks();

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS) & Column-Level Privileges
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.reseller_profiles enable row level security;
alter table public.quota_ledgers enable row level security;
alter table public.themes enable row level security;
alter table public.invitations enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps enable row level security;
alter table public.transactions enable row level security;
alter table public.vouchers enable row level security;
alter table public.rate_limits enable row level security;
alter table public.payment_webhook_logs enable row level security;

revoke all on all tables in schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;

-- 4.1 profiles: user hanya baca milik sendiri & hanya boleh ubah (name, phone)
grant select on public.profiles to authenticated;
grant update (name, phone) on public.profiles to authenticated;

create policy profiles_select_own_or_admin
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 4.2 reseller_profiles: reseller baca milik sendiri & hanya boleh ubah branding (bukan quota_balance)
grant select on public.reseller_profiles to authenticated;
grant update (brand_name, logo_url, wa_number) on public.reseller_profiles to authenticated;

create policy reseller_profiles_select_own_or_admin
  on public.reseller_profiles for select
  to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy reseller_profiles_update_branding
  on public.reseller_profiles for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 4.3 quota_ledgers: read-only bagi pemilik WO / admin
grant select on public.quota_ledgers to authenticated;

create policy quota_ledgers_select_own_or_admin
  on public.quota_ledgers for select
  to authenticated
  using (reseller_id = (select auth.uid()) or (select private.is_admin()));

-- 4.4 themes: katalog tema aktif dapat dibaca publik & user login
grant select on public.themes to anon, authenticated;

create policy themes_select_active_public
  on public.themes for select
  to anon, authenticated
  using (is_active = true or (select private.is_admin()));

-- 4.5 invitations: anon TIDAK punya akses tabel mentah; owner hanya boleh tulis (slug, theme_id, content_json)
grant select, delete on public.invitations to authenticated;
grant insert (owner_id, slug, theme_id, content_json) on public.invitations to authenticated;
grant update (slug, theme_id, content_json) on public.invitations to authenticated;

create policy invitations_select_owner_or_admin
  on public.invitations for select
  to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

create policy invitations_insert_owner
  on public.invitations for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'draft'
  );

create policy invitations_update_owner
  on public.invitations for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy invitations_delete_owner_draft
  on public.invitations for delete
  to authenticated
  using (owner_id = (select auth.uid()) and status = 'draft');

-- 4.6 guests: Payment Gate di RLS — hanya dapat dikelola jika undangan milik sendiri BERSTATUS ACTIVE
grant select, delete on public.guests to authenticated;
grant insert (invitation_id, name, phone, is_sent) on public.guests to authenticated;
grant update (name, phone, is_sent) on public.guests to authenticated;

create policy guests_select_active_owner
  on public.guests for select
  to authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = guests.invitation_id
        and (
          (i.owner_id = (select auth.uid()) and i.status = 'active')
          or (select private.is_admin())
        )
    )
  );

create policy guests_insert_active_owner
  on public.guests for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.invitations i
      where i.id = guests.invitation_id
        and i.owner_id = (select auth.uid())
        and i.status = 'active'
    )
  );

create policy guests_update_active_owner
  on public.guests for update
  to authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = guests.invitation_id
        and i.owner_id = (select auth.uid())
        and i.status = 'active'
    )
  )
  with check (
    exists (
      select 1
      from public.invitations i
      where i.id = guests.invitation_id
        and i.owner_id = (select auth.uid())
        and i.status = 'active'
    )
  );

create policy guests_delete_active_owner
  on public.guests for delete
  to authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = guests.invitation_id
        and i.owner_id = (select auth.uid())
        and i.status = 'active'
    )
  );

-- 4.7 rsvps: Publik hanya baca ucapan visible pada undangan aktif; moderasi hanya untuk undangan aktif milik owner
grant select on public.rsvps to anon, authenticated;
grant update (is_hidden), delete on public.rsvps to authenticated;

create policy rsvps_select_public_visible
  on public.rsvps for select
  to anon, authenticated
  using (
    is_hidden = false
    and exists (
      select 1
      from public.invitations i
      where i.id = rsvps.invitation_id
        and i.status = 'active'
        and (i.expires_at is null or i.expires_at > now())
    )
  );

create policy rsvps_select_owner_moderation
  on public.rsvps for select
  to authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = rsvps.invitation_id
        and (
          (i.owner_id = (select auth.uid()) and i.status = 'active')
          or (select private.is_admin())
        )
    )
  );

create policy rsvps_update_owner_moderation
  on public.rsvps for update
  to authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = rsvps.invitation_id
        and i.owner_id = (select auth.uid())
        and i.status = 'active'
    )
  )
  with check (
    exists (
      select 1
      from public.invitations i
      where i.id = rsvps.invitation_id
        and i.owner_id = (select auth.uid())
        and i.status = 'active'
    )
  );

create policy rsvps_delete_owner_moderation
  on public.rsvps for delete
  to authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = rsvps.invitation_id
        and i.owner_id = (select auth.uid())
        and i.status = 'active'
    )
  );

-- 4.8 transactions & vouchers: read-only terukur untuk user login
grant select on public.transactions to authenticated;
grant select on public.vouchers to authenticated;

create policy transactions_select_own_or_admin
  on public.transactions for select
  to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy vouchers_select_active
  on public.vouchers for select
  to authenticated
  using (
    (is_active = true and (expires_at is null or expires_at > now()))
    or (select private.is_admin())
  );

-- 4.9 payment_webhook_logs: hanya admin
grant select on public.payment_webhook_logs to authenticated;

create policy webhook_logs_select_admin
  on public.payment_webhook_logs for select
  to authenticated
  using ((select private.is_admin()));

-- -----------------------------------------------------------------------------
-- 5. Atomic SECURITY DEFINER RPCs (SET search_path = '' & Explicit Grants)
-- -----------------------------------------------------------------------------

-- 5.1 RPC Kuota WO Atomik (SELECT ... FOR UPDATE mencegah saldo minus saat double-click)
create or replace function public.activate_invitation_with_wo_quota(p_invitation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_role text;
  v_reseller public.reseller_profiles%rowtype;
  v_inv public.invitations%rowtype;
  v_new_balance integer;
  v_now timestamptz := now();
  v_expires timestamptz := now() + interval '365 days';
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  select p.role into v_role
  from public.profiles p
  where p.id = v_uid;

  if v_role is null or v_role not in ('reseller', 'admin') then
    raise exception 'NOT_A_RESELLER' using errcode = 'P0001';
  end if;

  -- Lock urutan konsisten: 1) reseller_profiles -> 2) invitations
  select * into v_reseller
  from public.reseller_profiles rp
  where rp.user_id = v_uid
  for update;

  if not found then
    raise exception 'NOT_A_RESELLER' using errcode = 'P0001';
  end if;

  if v_reseller.quota_expires_at is not null and v_reseller.quota_expires_at <= v_now then
    raise exception 'QUOTA_EXPIRED' using errcode = 'P0001';
  end if;

  if v_reseller.quota_balance < 1 then
    raise exception 'QUOTA_INSUFFICIENT' using errcode = 'P0001';
  end if;

  select * into v_inv
  from public.invitations i
  where i.id = p_invitation_id
    and i.owner_id = v_uid
  for update;

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_inv.status <> 'draft' then
    raise exception 'INVITATION_NOT_DRAFT' using errcode = 'P0001';
  end if;

  v_new_balance := v_reseller.quota_balance - 1;

  update public.reseller_profiles
  set quota_balance = v_new_balance
  where user_id = v_uid;

  insert into public.quota_ledgers (reseller_id, delta, balance_after, reason, reference_id, note)
  values (v_uid, -1, v_new_balance, 'activation', v_inv.id, 'Aktivasi undangan klien: ' || v_inv.slug);

  update public.invitations
  set status = 'active',
      tier = 'pro',
      is_whitelabel = true,
      published_at = coalesce(published_at, v_now),
      expires_at = v_expires
  where id = v_inv.id;

  return jsonb_build_object(
    'invitation_id', v_inv.id,
    'slug', v_inv.slug,
    'status', 'active',
    'tier', 'pro',
    'is_whitelabel', true,
    'quota_balance', v_new_balance,
    'expires_at', v_expires
  );
end;
$$;

revoke all on function public.activate_invitation_with_wo_quota(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.activate_invitation_with_wo_quota(uuid)
  to authenticated, service_role;

-- 5.2 RPC Idempotensi Pelunasan Webhook Pembayaran (Hanya service_role)
create or replace function public.process_paid_transaction(
  p_gateway_ref text,
  p_gross_amount integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx public.transactions%rowtype;
  v_inv public.invitations%rowtype;
  v_reseller public.reseller_profiles%rowtype;
  v_now timestamptz := now();
  v_new_expires timestamptz;
  v_quota_delta integer;
  v_new_balance integer;
  v_add_qr boolean;
begin
  select * into v_tx
  from public.transactions t
  where t.gateway_ref = p_gateway_ref
  for update;

  if not found then
    raise exception 'TRANSACTION_NOT_FOUND' using errcode = 'P0001';
  end if;

  -- Idempoten: jika sudah lunas, langsung keluar tanpa efek samping ganda
  if v_tx.status = 'paid' then
    return jsonb_build_object(
      'outcome', 'already_processed',
      'transaction_id', v_tx.id,
      'gateway_ref', v_tx.gateway_ref
    );
  end if;

  if v_tx.gross_amount <> p_gross_amount then
    raise exception 'AMOUNT_MISMATCH' using errcode = 'P0001';
  end if;

  v_add_qr := coalesce((v_tx.addons_json ->> 'qr_checkin')::boolean, false);

  if v_tx.item_type in ('lite', 'pro') then
    if v_tx.invitation_id is null then
      raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
    end if;

    select * into v_inv
    from public.invitations i
    where i.id = v_tx.invitation_id
    for update;

    if not found then
      raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
    end if;

    v_new_expires := greatest(coalesce(v_inv.expires_at, v_now), v_now) + interval '365 days';

    update public.invitations
    set status = 'active',
        tier = case when v_inv.tier = 'pro' or v_tx.item_type = 'pro' then 'pro' else 'lite' end,
        has_qr_checkin = (v_inv.has_qr_checkin or v_add_qr),
        published_at = coalesce(v_inv.published_at, v_now),
        expires_at = v_new_expires
    where id = v_inv.id;

  elsif v_tx.item_type = 'renew_1y' then
    if v_tx.invitation_id is null then
      raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
    end if;

    select * into v_inv
    from public.invitations i
    where i.id = v_tx.invitation_id
    for update;

    if not found then
      raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
    end if;

    if v_inv.published_at is null then
      raise exception 'RENEW_REQUIRES_PUBLISHED_INVITATION' using errcode = 'P0001';
    end if;

    v_new_expires := greatest(coalesce(v_inv.expires_at, v_now), v_now) + interval '365 days';

    update public.invitations
    set status = 'active',
        renewal_count = v_inv.renewal_count + 1,
        expires_at = v_new_expires
    where id = v_inv.id;

  elsif v_tx.item_type in ('quota_10', 'quota_25') then
    v_quota_delta := case when v_tx.item_type = 'quota_25' then 25 else 10 end;

    update public.profiles
    set role = case when role = 'admin' then 'admin' else 'reseller' end
    where id = v_tx.user_id;

    insert into public.reseller_profiles (user_id, brand_name, quota_balance, quota_expires_at)
    values (v_tx.user_id, 'Wedding Organizer', 0, v_now + interval '365 days')
    on conflict (user_id) do nothing;

    select * into v_reseller
    from public.reseller_profiles rp
    where rp.user_id = v_tx.user_id
    for update;

    v_new_balance := v_reseller.quota_balance + v_quota_delta;
    v_new_expires := greatest(coalesce(v_reseller.quota_expires_at, v_now), v_now) + interval '365 days';

    update public.reseller_profiles
    set quota_balance = v_new_balance,
        quota_expires_at = v_new_expires
    where user_id = v_tx.user_id;

    insert into public.quota_ledgers (reseller_id, delta, balance_after, reason, reference_id, note)
    values (v_tx.user_id, v_quota_delta, v_new_balance, 'purchase', v_tx.id, 'Top-up paket ' || v_tx.item_type);
  end if;

  if v_tx.voucher_code is not null then
    update public.vouchers
    set used_count = used_count + 1
    where code = v_tx.voucher_code
      and (max_uses is null or used_count < max_uses);
  end if;

  update public.transactions
  set status = 'paid',
      paid_at = v_now
  where id = v_tx.id;

  return jsonb_build_object(
    'outcome', 'processed',
    'transaction_id', v_tx.id,
    'item_type', v_tx.item_type,
    'invitation_id', v_tx.invitation_id,
    'expires_at', v_new_expires
  );
end;
$$;

revoke all on function public.process_paid_transaction(text, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.process_paid_transaction(text, integer)
  to service_role;

-- 5.3 RPC Baca Undangan Publik (Mengembalikan NULL saat Draft -> HTTP 404 di App Router)
create or replace function public.get_public_invitation(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations%rowtype;
  v_brand jsonb := null;
begin
  select * into v_inv
  from public.invitations i
  where i.slug = lower(btrim(p_slug));

  if not found or v_inv.status = 'draft' then
    return null;
  end if;

  if v_inv.status = 'expired' or (v_inv.expires_at is not null and v_inv.expires_at <= now()) then
    return jsonb_build_object(
      'id', v_inv.id,
      'slug', v_inv.slug,
      'status', 'expired',
      'expires_at', v_inv.expires_at,
      'content_json', null
    );
  end if;

  if v_inv.is_whitelabel then
    select jsonb_build_object(
      'brand_name', rp.brand_name,
      'logo_url', rp.logo_url,
      'wa_number', rp.wa_number
    )
    into v_brand
    from public.reseller_profiles rp
    where rp.user_id = v_inv.owner_id;
  end if;

  return jsonb_build_object(
    'id', v_inv.id,
    'slug', v_inv.slug,
    'theme_id', v_inv.theme_id,
    'tier', v_inv.tier,
    'status', 'active',
    'is_whitelabel', v_inv.is_whitelabel,
    'has_qr_checkin', v_inv.has_qr_checkin,
    'reseller_brand', v_brand,
    'content_json', v_inv.content_json,
    'published_at', v_inv.published_at,
    'expires_at', v_inv.expires_at
  );
end;
$$;

revoke all on function public.get_public_invitation(text)
  from public, anon, authenticated, service_role;
grant execute on function public.get_public_invitation(text)
  to anon, authenticated, service_role;

-- 5.4 RPC Baca Preview Bertoken 48 Jam (Tanpa membuka akses tabel mentah ke anon)
create or replace function public.get_preview_invitation(p_slug text, p_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations%rowtype;
begin
  if p_token is null then
    return null;
  end if;

  select * into v_inv
  from public.invitations i
  where i.slug = lower(btrim(p_slug))
    and i.preview_token = p_token
    and i.preview_expires_at > now();

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_inv.id,
    'slug', v_inv.slug,
    'theme_id', v_inv.theme_id,
    'tier', v_inv.tier,
    'status', v_inv.status,
    'preview_expires_at', v_inv.preview_expires_at,
    'content_json', v_inv.content_json
  );
end;
$$;

revoke all on function public.get_preview_invitation(text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.get_preview_invitation(text, uuid)
  to anon, authenticated, service_role;

-- 5.5 RPC Perbarui Token Preview 48 Jam (Hanya Owner Undangan)
create or replace function public.regenerate_preview_token(p_invitation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_token uuid := gen_random_uuid();
  v_exp timestamptz := now() + interval '48 hours';
  v_slug text;
begin
  if v_uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  update public.invitations
  set preview_token = v_token,
      preview_expires_at = v_exp
  where id = p_invitation_id
    and owner_id = v_uid
  returning slug into v_slug;

  if v_slug is null then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
  end if;

  return jsonb_build_object(
    'slug', v_slug,
    'preview_token', v_token,
    'preview_expires_at', v_exp
  );
end;
$$;

revoke all on function public.regenerate_preview_token(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.regenerate_preview_token(uuid)
  to authenticated, service_role;

-- 5.6 RPC Kirim RSVP Publik (Ditolak keras selama undangan belum active)
create or replace function public.submit_rsvp(
  p_slug text,
  p_guest_name text,
  p_attendance text,
  p_pax integer,
  p_message text,
  p_ip_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations%rowtype;
  v_rsvp public.rsvps%rowtype;
  v_rsvp_on boolean;
begin
  select * into v_inv
  from public.invitations i
  where i.slug = lower(btrim(p_slug));

  if not found or v_inv.status <> 'active' or (v_inv.expires_at is not null and v_inv.expires_at <= now()) then
    raise exception 'INVITATION_NOT_ACTIVE' using errcode = 'P0001';
  end if;

  v_rsvp_on := coalesce((v_inv.content_json #>> '{sections,rsvp}')::boolean, true);
  if not v_rsvp_on then
    raise exception 'RSVP_DISABLED' using errcode = 'P0001';
  end if;

  insert into public.rsvps (invitation_id, guest_name, attendance, pax, message, ip_hash)
  values (
    v_inv.id,
    btrim(p_guest_name),
    p_attendance,
    least(greatest(coalesce(p_pax, 1), 1), 10)::smallint,
    btrim(p_message),
    p_ip_hash
  )
  returning * into v_rsvp;

  return jsonb_build_object(
    'id', v_rsvp.id,
    'guest_name', v_rsvp.guest_name,
    'attendance', v_rsvp.attendance,
    'pax', v_rsvp.pax,
    'message', v_rsvp.message,
    'created_at', v_rsvp.created_at
  );
end;
$$;

revoke all on function public.submit_rsvp(text, text, text, integer, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.submit_rsvp(text, text, text, integer, text, text)
  to anon, authenticated, service_role;

-- 5.7 RPC Fixed-Window Rate Limiter Atomik (Multi-Instance Safe, service_role)
create or replace function public.hit_rate_limit(
  p_bucket_key text,
  p_max_hits integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hits integer;
  v_now timestamptz := now();
begin
  insert into public.rate_limits as rl (bucket_key, hits, window_started_at)
  values (p_bucket_key, 1, v_now)
  on conflict (bucket_key) do update
    set hits = case
          when rl.window_started_at + make_interval(secs => p_window_seconds) <= v_now then 1
          else rl.hits + 1
        end,
        window_started_at = case
          when rl.window_started_at + make_interval(secs => p_window_seconds) <= v_now then v_now
          else rl.window_started_at
        end
  returning hits into v_hits;

  return v_hits <= p_max_hits;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.hit_rate_limit(text, integer, integer)
  to service_role;

-- 5.8 RPC Lifecycle 1 Tahun & Cron Pembersihan Media R2 (>45 Hari Expired)
create or replace function public.expire_due_invitations()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.invitations
  set status = 'expired'
  where status = 'active'
    and expires_at is not null
    and expires_at <= now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.expire_due_invitations()
  from public, anon, authenticated, service_role;
grant execute on function public.expire_due_invitations()
  to service_role;

create or replace function public.list_invitations_due_for_purge(p_batch_size integer default 50)
returns table (
  invitation_id uuid,
  slug text,
  expired_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id as invitation_id, i.slug, i.expires_at as expired_at
  from public.invitations i
  where i.status = 'expired'
    and i.media_purged_at is null
    and i.expires_at is not null
    and i.expires_at < (now() - interval '45 days')
  order by i.expires_at asc
  limit least(greatest(coalesce(p_batch_size, 50), 1), 200);
$$;

revoke all on function public.list_invitations_due_for_purge(integer)
  from public, anon, authenticated, service_role;
grant execute on function public.list_invitations_due_for_purge(integer)
  to service_role;

create or replace function public.mark_media_purged(p_invitation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.invitations
  set media_purged_at = now()
  where id = p_invitation_id
    and media_purged_at is null;

  return found;
end;
$$;

revoke all on function public.mark_media_purged(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.mark_media_purged(uuid)
  to service_role;

commit;

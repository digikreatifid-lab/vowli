-- =============================================================================
-- 32. Paket Gold (Rp125.000): semua fitur Pro + tema adat Nusantara.
-- Aman dijalankan berulang. Jalankan SETELAH seed tema 22–31.
--   (a) izinkan nilai 'gold' pada themes.min_tier, invitations.tier, transactions.item_type
--   (b) 10 tema adat menjadi min_tier 'gold'
--   (c) undangan Pro yang sudah aktif/kedaluwarsa memakai tema adat dinaikkan ke Gold (tidak dirugikan)
--   (d) pemeriksa fitur per paket memakai urutan lite < pro < gold
--   (e) pelunasan item 'gold' mengaktifkan undangan dengan paket Gold
--   (f) aktivasi kuota WO memberi paket Gold (klien WO bisa memakai semua tema)
--   (g) harga Gold Rp125.000 ditambahkan ke pengaturan harga bila belum ada
-- =============================================================================

-- (a)
alter table public.themes drop constraint if exists themes_min_tier_chk;
alter table public.themes
  add constraint themes_min_tier_chk check (min_tier in ('lite', 'pro', 'gold'));

alter table public.invitations drop constraint if exists invitations_tier_chk;
alter table public.invitations
  add constraint invitations_tier_chk check (tier in ('lite', 'pro', 'gold'));

alter table public.transactions drop constraint if exists transactions_item_type_chk;
alter table public.transactions
  add constraint transactions_item_type_chk check (
    item_type in ('lite', 'pro', 'gold', 'renew_1y', 'quota_10', 'quota_25')
  );

-- (b)
update public.themes
set min_tier = 'gold'
where id in (
  'keraton-kencana', 'gigi-balang', 'bundo-suntiang', 'ulos-toba', 'puri-kamboja',
  'siger-parahyangan', 'songket-sriwijaya', 'balla-kencana', 'pinto-aceh', 'siger-tapis'
);

-- (c)
update public.invitations
set tier = 'gold'
where tier = 'pro'
  and status in ('active', 'expired')
  and theme_id in (
    'keraton-kencana', 'gigi-balang', 'bundo-suntiang', 'ulos-toba', 'puri-kamboja',
  'siger-parahyangan', 'songket-sriwijaya', 'balla-kencana', 'pinto-aceh', 'siger-tapis'
  );

-- (d)
create or replace function private.enforce_lite_tier_features()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_min_tier text;
  v_rank integer;
  v_need integer;
begin
  if new.status = 'active' and new.tier <> 'gold' then
    v_rank := case new.tier when 'lite' then 0 when 'pro' then 1 else 2 end;
    select min_tier into v_min_tier from public.themes where id = new.theme_id;
    v_need := case v_min_tier when 'gold' then 2 when 'pro' then 1 else 0 end;
    if v_need > v_rank then
      raise exception 'TIER_FEATURE_LOCKED: tema %', initcap(v_min_tier);
    end if;
    if new.tier = 'lite' then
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
  end if;
  return new;
end;
$$;

-- (e)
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

  if v_tx.item_type in ('lite', 'pro', 'gold') then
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
        -- Paket tidak pernah turun: ambil yang tertinggi antara paket lama dan paket yang dibeli.
        tier = case
          when v_inv.tier = 'gold' or v_tx.item_type = 'gold' then 'gold'
          when v_inv.tier = 'pro' or v_tx.item_type = 'pro' then 'pro'
          else 'lite'
        end,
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


-- (f)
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
      tier = 'gold',
      is_whitelabel = true,
      published_at = coalesce(published_at, v_now),
      expires_at = v_expires
  where id = v_inv.id;

  return jsonb_build_object(
    'invitation_id', v_inv.id,
    'slug', v_inv.slug,
    'status', 'active',
    'tier', 'gold',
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


-- (g)
update public.app_settings
set value = value || jsonb_build_object('GOLD_IDR', 125000)
where key = 'pricing'
  and not (value ? 'GOLD_IDR');

-- Perkuat upgrade paket: tidak pernah menambah masa aktif, walau dibayar setelah undangan kedaluwarsa.
-- Server menandai transaksi dengan addons_json.upgrade = true (hanya service_role yang menulis transactions).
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
  v_is_upgrade boolean := false;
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

    -- Upgrade paket: SELALU hanya mengubah paket. Masa aktif dan status tidak disentuh, sehingga
    -- upgrade yang dibayar setelah undangan kedaluwarsa tidak bisa dipakai untuk menambah setahun.
    v_is_upgrade := coalesce((v_tx.addons_json ->> 'upgrade')::boolean, false) and v_inv.published_at is not null;
    if v_is_upgrade then
      v_new_expires := v_inv.expires_at;
    else
      v_new_expires := greatest(coalesce(v_inv.expires_at, v_now), v_now) + interval '365 days';
    end if;

    update public.invitations
    set status = case when v_is_upgrade then v_inv.status else 'active' end,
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

revoke all on function public.process_paid_transaction(text, integer) from public, anon, authenticated, service_role;
grant execute on function public.process_paid_transaction(text, integer) to service_role;

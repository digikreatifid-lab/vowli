-- =============================================================================
-- Vowli Invitation (v3.0) — Fase 5: Receptionist QR Check-in & Owner Admin RPCs
-- =============================================================================

begin;

-- 1. RPC Check-in Tamu Meja Resepsionis (Idempoten, Tanpa Login Akun via checkin_key)
create or replace function public.checkin_guest_by_qr(
  p_invitation_id uuid,
  p_checkin_key uuid,
  p_qr_token uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invitations%rowtype;
  v_guest public.guests%rowtype;
  v_now timestamptz := now();
begin
  select * into v_inv
  from public.invitations i
  where i.id = p_invitation_id
    and i.checkin_key = p_checkin_key;

  if not found then
    raise exception 'INVALID_CHECKIN_KEY' using errcode = 'P0001';
  end if;

  if v_inv.status <> 'active' or (v_inv.expires_at is not null and v_inv.expires_at <= v_now) then
    raise exception 'INVITATION_NOT_ACTIVE' using errcode = 'P0001';
  end if;

  if not v_inv.has_qr_checkin then
    raise exception 'QR_ADDON_NOT_ENABLED' using errcode = 'P0001';
  end if;

  select * into v_guest
  from public.guests g
  where g.invitation_id = v_inv.id
    and g.qr_token = p_qr_token
  for update;

  if not found then
    raise exception 'GUEST_QR_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_guest.checked_in_at is not null then
    return jsonb_build_object(
      'outcome', 'already_checked_in',
      'guest_id', v_guest.id,
      'guest_name', v_guest.name,
      'checked_in_at', v_guest.checked_in_at
    );
  end if;

  update public.guests
  set checked_in_at = v_now
  where id = v_guest.id;

  return jsonb_build_object(
    'outcome', 'checked_in',
    'guest_id', v_guest.id,
    'guest_name', v_guest.name,
    'checked_in_at', v_now
  );
end;
$$;

revoke all on function public.checkin_guest_by_qr(uuid, uuid, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.checkin_guest_by_qr(uuid, uuid, uuid)
  to anon, authenticated, service_role;

-- 2. RPC Kedaluwarsa Otomatis Invoice Pending > 24 Jam & Kuota WO Lewat Masa Berlaku
create or replace function public.expire_stale_records()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expired_tx integer;
  v_expired_wo integer;
begin
  update public.transactions
  set status = 'expired'
  where status = 'pending'
    and expires_at <= now();
  get diagnostics v_expired_tx = row_count;

  update public.reseller_profiles
  set quota_balance = 0
  where quota_balance > 0
    and quota_expires_at is not null
    and quota_expires_at <= now();
  get diagnostics v_expired_wo = row_count;

  return jsonb_build_object(
    'expired_transactions', v_expired_tx,
    'expired_resellers', v_expired_wo
  );
end;
$$;

revoke all on function public.expire_stale_records()
  from public, anon, authenticated, service_role;
grant execute on function public.expire_stale_records()
  to service_role;

commit;

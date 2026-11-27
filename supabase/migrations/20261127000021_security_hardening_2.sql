-- 21. Penguatan keamanan tahap 2 (tindak lanjut audit 2026-11-27). Aman dijalankan berulang.

-- (a) Persempit izin skema private.
--     Sebelumnya: "grant execute on all functions in schema private to authenticated" (terlalu lebar).
--     User login cukup bisa memanggil private.is_admin() (dipakai kebijakan RLS).
--     Fungsi trigger (touch_updated_at, enforce_invitation_locks, enforce_lite_tier_features,
--     handle_new_auth_user) tetap jalan: PostgreSQL tidak memeriksa izin EXECUTE saat trigger berbunyi.
revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;
grant execute on function private.is_admin() to authenticated, service_role;

-- Fungsi baru di skema private tidak otomatis bisa dipanggil semua orang.
alter default privileges in schema private revoke execute on functions from public;

-- (b) Bersihkan baris rate limit lama agar tabel tidak terus membesar
--     (dipanggil cron harian /api/cron/cleanup-r2 lewat expire_stale_records).
create or replace function public.expire_stale_records()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expired_tx integer;
  v_expired_wo integer;
  v_purged_rl integer;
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

  delete from public.rate_limits
  where window_started_at < now() - interval '2 days';
  get diagnostics v_purged_rl = row_count;

  return jsonb_build_object(
    'expired_transactions', v_expired_tx,
    'expired_resellers', v_expired_wo,
    'purged_rate_limits', v_purged_rl
  );
end;
$$;

revoke all on function public.expire_stale_records()
  from public, anon, authenticated, service_role;
grant execute on function public.expire_stale_records()
  to service_role;

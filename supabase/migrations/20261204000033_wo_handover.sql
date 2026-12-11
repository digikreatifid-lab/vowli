-- Fase 11: Serah-terima undangan WO ke klien.
-- Klien memiliki undangannya sendiri (owner_id = klien), sementara brand white-label
-- tetap mengikuti WO penerbit lewat kolom brand_owner_id. WO hanya bisa MEMBACA.

alter table public.invitations
  add column if not exists brand_owner_id uuid references public.profiles(id) on delete set null;

create index if not exists invitations_brand_owner_id_idx
  on public.invitations (brand_owner_id)
  where brand_owner_id is not null;

drop policy if exists invitations_select_brand_owner on public.invitations;
create policy invitations_select_brand_owner
  on public.invitations for select
  to authenticated
  using (brand_owner_id = (select auth.uid()));

-- Brand white-label diambil dari WO penerbit bila ada, bila tidak dari pemilik.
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
    where rp.user_id = coalesce(v_inv.brand_owner_id, v_inv.owner_id);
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

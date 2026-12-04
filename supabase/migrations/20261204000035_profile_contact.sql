-- Fase 11: email + nomor WhatsApp tersimpan di profil supaya admin bisa follow up pendaftar.
alter table public.profiles
  add column if not exists email text;

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id and p.email is null;

update public.profiles p
set phone = nullif(left(regexp_replace(coalesce(u.raw_user_meta_data ->> 'phone', ''), '[^0-9+]', '', 'g'), 20), '')
from auth.users u
where u.id = p.id and p.phone is null;

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_phone text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'Pengguna Vowli'), '@', 1)
  );
  v_phone := nullif(
    left(regexp_replace(coalesce(new.raw_user_meta_data ->> 'phone', ''), '[^0-9+]', '', 'g'), 20),
    ''
  );

  insert into public.profiles (id, name, role, email, phone)
  values (new.id, left(v_name, 100), 'user', new.email, v_phone)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;

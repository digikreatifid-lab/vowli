-- Voice note tamu (maks. 30 detik) pada Ucapan & RSVP.
-- Disimpan di tabel terpisah supaya TIDAK ikut terbaca publik (rsvps bisa dibaca anon).
-- Hanya server (service_role) yang menulis; hanya pemilik undangan / admin yang membaca.
create table if not exists public.rsvp_voices (
  rsvp_id uuid primary key references public.rsvps(id) on delete cascade,
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  object_key text not null constraint rsvp_voices_key_len_chk check (char_length(object_key) <= 300),
  seconds smallint not null constraint rsvp_voices_seconds_chk check (seconds between 1 and 30),
  size_bytes integer not null constraint rsvp_voices_size_chk check (size_bytes between 1 and 600000),
  created_at timestamptz not null default now()
);

create index if not exists rsvp_voices_invitation_idx on public.rsvp_voices (invitation_id);

alter table public.rsvp_voices enable row level security;
revoke all on public.rsvp_voices from anon, authenticated;
grant select on public.rsvp_voices to authenticated;

drop policy if exists rsvp_voices_select_owner on public.rsvp_voices;
create policy rsvp_voices_select_owner
  on public.rsvp_voices for select
  to authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = rsvp_voices.invitation_id
        and (
          i.owner_id = (select auth.uid())
          or i.brand_owner_id = (select auth.uid())
          or (select private.is_admin())
        )
    )
  );

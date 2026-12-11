-- Fase 13: mini CRM. Calon pelanggan yang mengisi form sebelum chat WhatsApp tersimpan di sini,
-- sehingga tetap bisa di-follow up admin walau tidak jadi chat.
-- Hanya server (service_role) yang boleh membaca/menulis; publik tidak punya akses langsung.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  interest text not null default 'pengantin',
  wedding_date text,
  message text,
  source text not null default 'landing_wa',
  utm jsonb not null default '{}'::jsonb,
  stage text not null default 'new',
  admin_note text not null default '',
  contact_count integer not null default 1,
  last_contact_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leads_name_len_chk check (char_length(btrim(name)) between 1 and 100),
  constraint leads_phone_len_chk check (char_length(phone) between 8 and 20),
  constraint leads_interest_chk check (interest in ('pengantin', 'wo', 'lainnya')),
  constraint leads_stage_chk check (stage in ('new', 'contacted', 'interested', 'trial', 'waiting_payment', 'won', 'lost')),
  constraint leads_message_len_chk check (message is null or char_length(message) <= 500),
  constraint leads_wedding_date_len_chk check (wedding_date is null or char_length(wedding_date) <= 40),
  constraint leads_note_len_chk check (char_length(admin_note) <= 2000)
);

create unique index if not exists leads_phone_key on public.leads (phone);
create index if not exists leads_stage_created_idx on public.leads (stage, created_at desc);

alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant all on public.leads to service_role;

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at
  before update on public.leads
  for each row execute function private.touch_updated_at();

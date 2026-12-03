-- Fase 11: pemantauan Pesanan Cepat admin (siapa pelanggan yang dibuatkan, sudah bayar atau belum).
alter table public.invitations
  add column if not exists quick_order_by uuid references public.profiles(id) on delete set null,
  add column if not exists customer_email text,
  add column if not exists customer_name text,
  add column if not exists customer_wa text;

create index if not exists invitations_quick_order_idx
  on public.invitations (created_at desc)
  where quick_order_by is not null;

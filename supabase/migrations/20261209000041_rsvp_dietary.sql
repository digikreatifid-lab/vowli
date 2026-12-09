-- Pilihan makanan (halal, vegetarian, alergi) pada RSVP. Kolom opsional; undangan lama tidak berubah.
alter table public.rsvps add column if not exists dietary text;
alter table public.rsvps drop constraint if exists rsvps_dietary_len_chk;
alter table public.rsvps
  add constraint rsvps_dietary_len_chk check (dietary is null or char_length(dietary) <= 160);

-- Blog bawaan Vowli: artikel yang ditulis dari panel admin dan tayang di /blog.
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 90),
  lang text not null default 'id' check (lang in ('id', 'ms', 'en')),
  title text not null check (char_length(title) between 3 and 160),
  excerpt text not null default '' check (char_length(excerpt) <= 400),
  content_md text not null default '' check (char_length(content_md) <= 120000),
  cover_url text,
  category text not null default 'Tips' check (char_length(category) <= 40),
  author text not null default 'Tim Vowli' check (char_length(author) <= 60),
  seo_title text check (seo_title is null or char_length(seo_title) <= 70),
  seo_description text check (seo_description is null or char_length(seo_description) <= 200),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_published_idx on public.articles (status, published_at desc);

alter table public.articles enable row level security;

-- Pengunjung hanya boleh membaca artikel yang sudah terbit. Menulis hanya lewat service_role (panel admin).
drop policy if exists articles_select_published on public.articles;
create policy articles_select_published on public.articles
  for select to anon, authenticated
  using (status = 'published' and published_at is not null and published_at <= now());

revoke all on public.articles from public, anon, authenticated;
grant select on public.articles to anon, authenticated;
grant all on public.articles to service_role;

create or replace function public.articles_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists articles_touch on public.articles;
create trigger articles_touch before insert or update on public.articles
  for each row execute function public.articles_touch_updated_at();

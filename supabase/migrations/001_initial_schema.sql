create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'editor')),
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  bucket text not null default 'public-media',
  kind text not null check (kind in ('image', 'document')),
  original_filename text not null,
  content_type text not null,
  size_bytes bigint not null,
  alt_text text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.leadership (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'board' check (category in ('founder', 'board', 'executive', 'governance')),
  name text not null,
  title text not null,
  biography text,
  image_asset_id uuid references public.media_assets(id) on delete set null,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partnerships (
  id uuid primary key default gen_random_uuid(),
  partner_type text not null default 'partner' check (partner_type in ('partner', 'donor', 'sponsor')),
  name text not null,
  description text,
  website_url text,
  logo_asset_id uuid references public.media_assets(id) on delete set null,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('project', 'activity')),
  programme_area text,
  title text not null,
  slug text not null unique,
  summary text not null,
  body text,
  location text,
  status text default 'ongoing' check (status in ('planned', 'ongoing', 'completed')),
  start_date date,
  end_date date,
  image_asset_id uuid references public.media_assets(id) on delete set null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null,
  body text not null,
  cover_asset_id uuid references public.media_assets(id) on delete set null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  category text,
  publication_date date,
  cover_asset_id uuid references public.media_assets(id) on delete set null,
  document_asset_id uuid not null references public.media_assets(id),
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  privacy_acknowledged boolean not null default true,
  status text not null default 'new' check (status in ('new', 'reviewed', 'archived')),
  created_at timestamptz not null default now()
);

insert into public.site_settings (key, value)
values (
  'homepage_hero',
  jsonb_build_object(
    'heading', 'Welcome to Mutanda Foundation - Uganda',
    'body', 'MUTANDA FOUNDATION - UGANDA is committed to empowering young people, strengthening communities and promoting sustainable development through education, practical skills, leadership and collective action.',
    'ctaLabel', 'GET INVOLVED',
    'ctaUrl', 'contact.html',
    'mediaAssetId', null,
    'altText', '',
    'focalPosition', 'center center'
  )
)
on conflict (key) do nothing;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists set_site_settings_updated_at on public.site_settings;
create trigger set_site_settings_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

drop trigger if exists set_leadership_updated_at on public.leadership;
create trigger set_leadership_updated_at
before update on public.leadership
for each row execute function public.set_updated_at();

drop trigger if exists set_partnerships_updated_at on public.partnerships;
create trigger set_partnerships_updated_at
before update on public.partnerships
for each row execute function public.set_updated_at();

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists set_news_posts_updated_at on public.news_posts;
create trigger set_news_posts_updated_at
before update on public.news_posts
for each row execute function public.set_updated_at();

drop trigger if exists set_resources_updated_at on public.resources;
create trigger set_resources_updated_at
before update on public.resources
for each row execute function public.set_updated_at();

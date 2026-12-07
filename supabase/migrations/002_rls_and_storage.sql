create or replace function public.is_staff()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('admin', 'editor')
  );
$$;

revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.media_assets enable row level security;
alter table public.site_settings enable row level security;
alter table public.leadership enable row level security;
alter table public.partnerships enable row level security;
alter table public.projects enable row level security;
alter table public.news_posts enable row level security;
alter table public.resources enable row level security;
alter table public.contact_inquiries enable row level security;

grant usage on schema public to anon, authenticated;

grant select on public.leadership to anon;
grant select on public.partnerships to anon;
grant select on public.projects to anon;
grant select on public.news_posts to anon;
grant select on public.resources to anon;
grant select on public.site_settings to anon;
grant select on public.media_assets to anon;
grant insert on public.contact_inquiries to anon;

grant select, insert, update, delete on
  public.profiles,
  public.media_assets,
  public.site_settings,
  public.leadership,
  public.partnerships,
  public.projects,
  public.news_posts,
  public.resources,
  public.contact_inquiries
to authenticated;

-- Profiles: users may read their own profile; only admins may manage profiles.
drop policy if exists "Profiles: self read" on public.profiles;
create policy "Profiles: self read"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "Profiles: admin insert" on public.profiles;
create policy "Profiles: admin insert"
on public.profiles for insert
to authenticated
with check (public.is_admin());

drop policy if exists "Profiles: admin update" on public.profiles;
create policy "Profiles: admin update"
on public.profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "Profiles: admin delete" on public.profiles;
create policy "Profiles: admin delete"
on public.profiles for delete
to authenticated
using (public.is_admin());

-- Public content
drop policy if exists "Leadership: public published read" on public.leadership;
create policy "Leadership: public published read"
on public.leadership for select
to anon
using (is_published = true);

drop policy if exists "Partnerships: public published read" on public.partnerships;
create policy "Partnerships: public published read"
on public.partnerships for select
to anon
using (is_published = true);

drop policy if exists "Projects: public published read" on public.projects;
create policy "Projects: public published read"
on public.projects for select
to anon
using (is_published = true);

drop policy if exists "News: public published read" on public.news_posts;
create policy "News: public published read"
on public.news_posts for select
to anon
using (is_published = true);

drop policy if exists "Resources: public published read" on public.resources;
create policy "Resources: public published read"
on public.resources for select
to anon
using (is_published = true);

drop policy if exists "Site settings: public hero read" on public.site_settings;
create policy "Site settings: public hero read"
on public.site_settings for select
to anon
using (key = 'homepage_hero');

drop policy if exists "Media: public read" on public.media_assets;
create policy "Media: public read"
on public.media_assets for select
to anon
using (true);

-- Staff receive full data access after the reusable staff check.
do $$
declare
  table_name text;
  policy_name text;
begin
  foreach table_name in array array[
    'media_assets',
    'site_settings',
    'leadership',
    'partnerships',
    'projects',
    'news_posts',
    'resources'
  ] loop
    policy_name := initcap(replace(table_name, '_', ' ')) || ': staff select';
    execute format(
      'drop policy if exists %L on public.%I',
      policy_name,
      table_name
    );
    execute format(
      'create policy %L on public.%I for select to authenticated using (public.is_staff())',
      policy_name,
      table_name
    );

    policy_name := initcap(replace(table_name, '_', ' ')) || ': staff insert';
    execute format(
      'drop policy if exists %L on public.%I',
      policy_name,
      table_name
    );
    execute format(
      'create policy %L on public.%I for insert to authenticated with check (public.is_staff())',
      policy_name,
      table_name
    );

    policy_name := initcap(replace(table_name, '_', ' ')) || ': staff update';
    execute format(
      'drop policy if exists %L on public.%I',
      policy_name,
      table_name
    );
    execute format(
      'create policy %L on public.%I for update to authenticated using (public.is_staff()) with check (public.is_staff())',
      policy_name,
      table_name
    );

    policy_name := initcap(replace(table_name, '_', ' ')) || ': staff delete';
    execute format(
      'drop policy if exists %L on public.%I',
      policy_name,
      table_name
    );
    execute format(
      'create policy %L on public.%I for delete to authenticated using (public.is_staff())',
      policy_name,
      table_name
    );
  end loop;
end;
$$;

-- Contact inquiries: public can submit, while staff can review and change status.
drop policy if exists "Inquiries: public insert" on public.contact_inquiries;
create policy "Inquiries: public insert"
on public.contact_inquiries for insert
to anon
with check (true);

drop policy if exists "Inquiries: staff select" on public.contact_inquiries;
create policy "Inquiries: staff select"
on public.contact_inquiries for select
to authenticated
using (public.is_staff());

drop policy if exists "Inquiries: staff update" on public.contact_inquiries;
create policy "Inquiries: staff update"
on public.contact_inquiries for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "Inquiries: staff delete" on public.contact_inquiries;
create policy "Inquiries: staff delete"
on public.contact_inquiries for delete
to authenticated
using (public.is_staff());

-- Public-media bucket: public downloads; authenticated staff manage files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'public-media',
  'public-media',
  true,
  20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public-media: public read" on storage.objects;
create policy "Public-media: public read"
on storage.objects for select
to anon
using (bucket_id = 'public-media');

drop policy if exists "Public-media: staff insert" on storage.objects;
create policy "Public-media: staff insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'public-media'
  and public.is_staff()
);

drop policy if exists "Public-media: staff update" on storage.objects;
create policy "Public-media: staff update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'public-media'
  and public.is_staff()
)
with check (
  bucket_id = 'public-media'
  and public.is_staff()
);

drop policy if exists "Public-media: staff delete" on storage.objects;
create policy "Public-media: staff delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'public-media'
  and public.is_staff()
);

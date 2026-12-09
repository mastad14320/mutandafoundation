alter table public.contact_inquiries
  add column if not exists delivery_email text;

insert into public.site_settings (key, value)
values (
  'contact_settings',
  jsonb_build_object(
    'phone', '0709458391',
    'email', '',
    'notificationEmail', '',
    'officeAddress', 'To be confirmed',
    'facebookUrl', '',
    'instagramUrl', '',
    'linkedinUrl', '',
    'xUrl', ''
  )
)
on conflict (key) do nothing;

drop policy if exists "Site settings: public hero read" on public.site_settings;
create policy "Site settings: public settings read"
on public.site_settings for select
to anon
using (key in ('homepage_hero', 'contact_settings'));

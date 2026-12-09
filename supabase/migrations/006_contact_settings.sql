alter table public.contact_inquiries
  drop column if exists delivery_email;

grant insert on public.contact_inquiries to anon;

drop policy if exists "Inquiries: public insert" on public.contact_inquiries;
create policy "Inquiries: public insert"
on public.contact_inquiries for insert
to anon
with check (true);

insert into public.site_settings (key, value)
values (
  'contact_settings',
  jsonb_build_object(
    'phone', '0709458391',
    'email', '',
    'officeAddress', 'To be confirmed',
    'facebookUrl', '',
    'instagramUrl', '',
    'linkedinUrl', '',
    'xUrl', ''
  )
)
on conflict (key) do nothing;

update public.site_settings
set value = value - 'notificationEmail'
where key = 'contact_settings';

drop policy if exists "Site settings: public hero read" on public.site_settings;
create policy "Site settings: public settings read"
on public.site_settings for select
to anon
using (key in ('homepage_hero', 'contact_settings'));

alter table public.profiles
  alter column role set default 'user';

do $$
declare
  role_check record;
begin
  for role_check in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ~* '\mrole\M'
  loop
    execute format(
      'alter table public.profiles drop constraint %I',
      role_check.conname
    );
  end loop;
end;
$$;

update public.profiles
set role = 'user'
where role is null
   or role not in ('user', 'admin', 'editor');

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'admin', 'editor'));

insert into public.profiles (id, role, email, display_name)
select
  u.id,
  'user',
  u.email,
  nullif(trim(u.raw_user_meta_data->>'display_name'), '')
from auth.users u
on conflict (id) do nothing;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role text := 'user';
begin
  if new.invited_at is not null
    and new.raw_user_meta_data->>'staff_role' in ('admin', 'editor') then
    assigned_role := new.raw_user_meta_data->>'staff_role';
  end if;

  insert into public.profiles as profile (id, role, email, display_name)
  values (
    new.id,
    assigned_role,
    new.email,
    nullif(trim(new.raw_user_meta_data->>'display_name'), '')
  )
  on conflict (id) do update
  set
    email = excluded.email,
    display_name = coalesce(excluded.display_name, profile.display_name);

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
after update of email on auth.users
for each row
when (old.email is distinct from new.email)
execute function public.handle_new_auth_user();

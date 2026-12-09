alter table public.profiles
  alter column role set default 'user';

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'admin', 'editor'));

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

  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    assigned_role,
    nullif(trim(new.raw_user_meta_data->>'display_name'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.set_profile_role(target_profile_id uuid, target_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_role text;
  admin_count integer;
begin
  if target_role not in ('user', 'admin', 'editor') then
    raise exception 'Invalid account role.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(741482913);

  select role into current_role
  from public.profiles
  where id = target_profile_id
  for update;

  if not found then
    raise exception 'Account profile not found.' using errcode = 'P0002';
  end if;

  if current_role = 'admin' and target_role <> 'admin' then
    select count(*) into admin_count
    from public.profiles
    where role = 'admin';

    if admin_count <= 1 then
      raise exception 'The last administrator cannot be changed to another role.'
        using errcode = 'P0001';
    end if;
  end if;

  update public.profiles
  set role = target_role
  where id = target_profile_id;
end;
$$;

revoke all on function public.set_profile_role(uuid, text) from public, anon, authenticated;
grant execute on function public.set_profile_role(uuid, text) to service_role;

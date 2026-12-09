create or replace function public.set_profile_role(target_profile_id uuid, target_role text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_role text;
  admin_count integer;
begin
  if not public.is_admin() then
    raise exception 'Only administrators can change account roles.'
      using errcode = '42501';
  end if;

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

  if target_profile_id = auth.uid() and target_role <> 'admin' then
    raise exception 'You cannot remove your own administrator access.'
      using errcode = 'P0001';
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

revoke all on function public.set_profile_role(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.set_profile_role(uuid, text) to authenticated;

revoke update on public.profiles from authenticated;

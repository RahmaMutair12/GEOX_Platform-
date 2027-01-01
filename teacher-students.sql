-- Run in Supabase SQL Editor as project owner.
create or replace function public.geox_registered_students()
returns table(full_name text, grade text, system text, registered_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or lower(coalesce(auth.jwt()->>'email','')) <> 'mhmdbdr741979@gmail.com' then
    raise exception 'غير مصرح';
  end if;
  return query
    select coalesce(u.raw_user_meta_data->>'full_name',''), 
           coalesce(u.raw_user_meta_data->>'grade',''),
           coalesce(u.raw_user_meta_data->>'system',''), u.created_at
    from auth.users u
    where lower(coalesce(u.email,'')) <> 'mhmdbdr741979@gmail.com'
    order by u.created_at desc;
end;
$$;
revoke all on function public.geox_registered_students() from public, anon;
grant execute on function public.geox_registered_students() to authenticated;

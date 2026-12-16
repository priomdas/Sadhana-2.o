begin;

create function public.sadhana_member_directory(search text default '', page_offset integer default 0)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 is_super boolean;
 query text := lower(left(btrim(coalesce(search,'')),254));
begin
 if actor is null or not exists (
  select 1 from public.sadhana_roles where user_id=actor and role in ('admin','super_admin')
 ) then raise insufficient_privilege; end if;
 select exists(select 1 from public.sadhana_roles where user_id=actor and role='super_admin') into is_super;
 return (with directory as (
  select u.id,u.email,left(coalesce(
   nullif(btrim(p.value->>'name'),''),
   nullif(btrim(u.raw_user_meta_data->>'full_name'),''),
   nullif(btrim(u.raw_user_meta_data->>'name'),'')
  ),100) as name
  from auth.users u left join public.sadhana_documents p on p.user_id=u.id and p.key='prefs:main'
 )
 select coalesce(jsonb_agg(to_jsonb(q) order by q.id),'[]'::jsonb) from (
  select d.*, case when is_super then array(select role from public.sadhana_roles where user_id=d.id order by role) end as roles
  from directory d where query='' or strpos(lower(coalesce(d.name,'')),query)>0
   or strpos(lower(coalesce(d.email,'')),query)>0 or d.id::text=query
  order by d.id offset greatest(page_offset,0) limit 26
 ) q);
end;
$$;
revoke all on function public.sadhana_member_directory(text,integer) from public,anon;
grant execute on function public.sadhana_member_directory(text,integer) to authenticated;
commit;

begin;

alter table public.sadhana_mentor_links drop constraint sadhana_mentor_links_mentor_id_fkey;
alter table public.sadhana_roles drop constraint sadhana_roles_pkey;
alter table public.sadhana_roles add primary key (user_id, role);
alter table public.sadhana_roles drop constraint sadhana_roles_role_check;
alter table public.sadhana_roles add check (role in ('admin','mentor','super_admin'));
create unique index sadhana_single_super_admin on public.sadhana_roles(role) where role='super_admin';
alter table public.sadhana_mentor_links add foreign key (mentor_id) references auth.users(id) on delete cascade;
alter table public.sadhana_mentor_links add column auto_progress boolean not null default false;

create schema if not exists sadhana_private;
revoke all on schema sadhana_private from public, anon, authenticated;

create function sadhana_private.progress(subject uuid, days integer)
returns jsonb language sql stable set search_path='' as $$
 with dates as (
   select to_char(current_date - offset_day, 'YYYY-MM-DD') as day
   from generate_series(0, days-1) as offset_day
 ), activity as (
   select split_part(d.key, ':', 1) as kind, d.value
   from public.sadhana_documents d
   join dates on dates.day=case when d.key like 'day:%' then substr(d.key,5) else d.value->>'date' end
   where d.user_id=subject and split_part(d.key, ':', 1) in ('day','round','session')
     and d.value->>'deleted' is distinct from 'true'
 ), measures as (
   select kind, value,
     case when coalesce(value->>'count','') ~ '^[0-9]{1,6}$' then (value->>'count')::integer else 0 end as rounds,
     case when coalesce(value->>'minutes','') ~ '^[0-9]{1,6}([.][0-9]{1,6})?$' then (value->>'minutes')::numeric else 0 end as minutes
   from activity
 )
 select jsonb_build_object(
   'from',current_date-days+1,'to',current_date,
   'rounds',coalesce(sum(rounds) filter (where kind='round'),0),
   'arati',count(*) filter(where kind='day' and value->>'arati' in ('Attended at temple','Attended at home','Attended online','Partially attended')),
   'study',coalesce(sum(minutes) filter(where kind='session' and value->>'kind'='study'),0)
 ) from measures
$$;
revoke all on function sadhana_private.progress(uuid,integer) from public, anon, authenticated;

create or replace function public.sadhana_connected(action text, args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 actor_roles text[];
 is_super boolean;
 can_admin boolean;
 is_mentor boolean;
 target uuid;
 subject uuid;
 result jsonb;
 mood text;
 requested_role text;
 search_text text;
 page_offset integer;
begin
 if actor is null then raise insufficient_privilege; end if;
 if jsonb_typeof(args)<>'object' or octet_length(args::text)>10000 then raise invalid_parameter_value; end if;
 select coalesce(array_agg(role order by role),array[]::text[]) into actor_roles from public.sadhana_roles where user_id=actor;
 is_super := 'super_admin'=any(actor_roles);
 can_admin := is_super or 'admin'=any(actor_roles);
 is_mentor := 'mentor'=any(actor_roles);
 if action='view' then
  return jsonb_build_object('roles',actor_roles,
   'role',case when can_admin then 'admin' when is_mentor then 'mentor' else null end,
   'groups',coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'title',g.title,'category',g.category,'description',g.description,'joined',m.user_id is not null,'published',g.published))
     from public.sadhana_groups g left join public.sadhana_group_members m on g.id=m.group_id and m.user_id=actor
     where g.published or can_admin),'[]'::jsonb),
   'mentors',coalesce((select jsonb_agg(jsonb_build_object('id',user_id,'name',display_name)) from public.sadhana_roles where role='mentor' and user_id<>actor),'[]'::jsonb),
   'links',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',case when l.devotee_id=actor then r.display_name else l.devotee_label end,
     'mine',l.devotee_id=actor,'status',l.status,'autoProgress',l.auto_progress,
     'summary',case when l.status='approved' then l.shared_summary end,'feedback',l.feedback))
     from public.sadhana_mentor_links l join public.sadhana_roles r on r.user_id=l.mentor_id and r.role='mentor'
     where l.devotee_id=actor or (l.mentor_id=actor and is_mentor)),'[]'::jsonb));
 end if;
 if action='admin-view' and can_admin then
  return jsonb_build_object(
   'users',(select count(*) from auth.users),
   'groups',(select count(*) from public.sadhana_groups where published),
   'reports',coalesce((select jsonb_agg(to_jsonb(q)) from (select id,group_id,reason,resolved,created_at from public.sadhana_moderation order by created_at desc limit 100) q),'[]'::jsonb),
   'audit',coalesce((select jsonb_agg(to_jsonb(q)) from (select id,activity,created_at from public.sadhana_connected_audit order by created_at desc limit 100) q),'[]'::jsonb));
 end if;
 if action='super-users' then
  if not is_super then raise insufficient_privilege; end if;
  search_text := lower(left(btrim(coalesce(args->>'search','')),254));
  page_offset := case when coalesce(args->>'offset','') ~ '^[0-9]{1,8}$' then (args->>'offset')::integer else 0 end;
  return (select coalesce(jsonb_agg(to_jsonb(q) order by q.id),'[]'::jsonb) from (
   select u.id,u.email,coalesce(array_agg(r.role order by r.role) filter(where r.role is not null),array[]::text[]) as roles
   from auth.users u left join public.sadhana_roles r on r.user_id=u.id
   where search_text='' or strpos(lower(coalesce(u.email,'')),search_text)>0 or u.id::text=search_text
   group by u.id,u.email order by u.id offset page_offset limit 26
  ) q);
 end if;
 target := nullif(args->>'id','')::uuid;
 if action='super-progress' then
  if not is_super then raise insufficient_privilege; end if;
  if not exists(select 1 from auth.users where id=target) then raise invalid_parameter_value; end if;
  insert into public.sadhana_connected_audit(actor_id,activity,subject_id) values(actor,action,target);
  return sadhana_private.progress(target,case when args->>'days'='30' then 30 else 7 end);
 end if;
 if action='mentor-progress' then
  if not is_mentor then raise insufficient_privilege; end if;
  select devotee_id into subject from public.sadhana_mentor_links
   where id=target and mentor_id=actor and status='approved' and auto_progress;
  if not found then raise insufficient_privilege; end if;
  return sadhana_private.progress(subject,7);
 end if;
 if action in ('mentor-sharing','share') then
  perform 1 from public.sadhana_roles r join public.sadhana_mentor_links l on l.mentor_id=r.user_id
   where r.role='mentor' and l.id=target and l.devotee_id=actor for key share of r;
  if not found then raise insufficient_privilege; end if;
 end if;
 case action
 when 'grant-role','remove-role' then
  if not is_super then raise insufficient_privilege; end if;
  requested_role := args->>'role';
  if requested_role is null or requested_role not in ('admin','mentor') then raise invalid_parameter_value; end if;
  if not exists(select 1 from auth.users where id=target) then raise invalid_parameter_value; end if;
  if action='grant-role' then
   insert into public.sadhana_roles(user_id,role,display_name)
   select id,requested_role,left(coalesce(nullif(btrim(args->>'name'),''),nullif(split_part(email,'@',1),''),'Sadhana user'),100)
   from auth.users where id=target on conflict(user_id,role) do nothing;
  else
   delete from public.sadhana_roles where user_id=target and role=requested_role;
   if found and requested_role='mentor' then
    update public.sadhana_mentor_links set auto_progress=false,shared_summary=null where mentor_id=target;
   end if;
  end if;
 when 'join' then
  insert into public.sadhana_group_members values(target,actor,now()) on conflict do nothing;
  if not exists(select 1 from public.sadhana_groups where id=target and published) then raise insufficient_privilege; end if;
 when 'leave' then
  delete from public.sadhana_group_members where group_id=target and user_id=actor;
 when 'report' then
  if not exists(select 1 from public.sadhana_groups where id=target and published) then raise insufficient_privilege; end if;
  if exists(select 1 from public.sadhana_moderation where reporter_id=actor and group_id=target and created_at>now()-interval '1 hour') then raise invalid_parameter_value; end if;
  insert into public.sadhana_moderation(reporter_id,group_id,reason) values(actor,target,btrim(args->>'reason'));
 when 'request' then
  perform 1 from public.sadhana_roles where user_id=target and role='mentor' for key share;
  if args->>'adult' is distinct from 'true' or not found then raise insufficient_privilege; end if;
  insert into public.sadhana_mentor_links(devotee_id,mentor_id,devotee_label,auto_progress)
  values(actor,target,btrim(args->>'name'),args->'autoProgress' is not distinct from 'true'::jsonb)
  on conflict(devotee_id,mentor_id) do nothing;
 when 'approve' then
  if not is_mentor then raise insufficient_privilege; end if;
  update public.sadhana_mentor_links set status='approved' where id=target and mentor_id=actor and status='pending';
  if not found then raise insufficient_privilege; end if;
 when 'mentor-sharing' then
  if jsonb_typeof(args->'enabled') is distinct from 'boolean' then raise invalid_parameter_value; end if;
  update public.sadhana_mentor_links set auto_progress=(args->>'enabled')::boolean
   where id=target and devotee_id=actor and status='approved';
  if not found then raise insufficient_privilege; end if;
 when 'revoke' then
  delete from public.sadhana_mentor_links where id=target and (devotee_id=actor or mentor_id=actor);
  if not found then raise insufficient_privilege; end if;
 when 'share' then
  if jsonb_typeof(args->'summary') is distinct from 'object' then raise invalid_parameter_value; end if;
  select jsonb_object_agg(k,v) into result from jsonb_each(args->'summary') as f(k,v)
   where k in ('rounds','reading','seva','arati') and jsonb_typeof(v)='number' and (v::text)::numeric between 0 and 100000;
  if result is null then raise invalid_parameter_value; end if;
  update public.sadhana_mentor_links set shared_summary=result where id=target and devotee_id=actor and status='approved';
  if not found then raise insufficient_privilege; end if;
 when 'unshare' then
  update public.sadhana_mentor_links set shared_summary=null where id=target and devotee_id=actor and status='approved';
  if not found then raise insufficient_privilege; end if;
 when 'feedback' then
  mood := args->>'message';
  if not is_mentor or mood is null or mood not in ('Keep taking one step at a time.','Thank you for sharing your practice.','Take a moment to reflect on what helped this week.') then raise insufficient_privilege; end if;
  update public.sadhana_mentor_links set feedback=mood where id=target and mentor_id=actor and status='approved';
  if not found then raise insufficient_privilege; end if;
 when 'group-create' then
  if not can_admin then raise insufficient_privilege; end if;
  insert into public.sadhana_groups(owner_id,title,category,description) values(actor,btrim(args->>'title'),args->>'category',btrim(args->>'description'));
 when 'group-hide' then
  if not can_admin then raise insufficient_privilege; end if;
  update public.sadhana_groups set published=false where id=target;
 when 'resolve' then
  if not can_admin then raise insufficient_privilege; end if;
  update public.sadhana_moderation set resolved=true where id=target;
 else raise invalid_parameter_value;
 end case;
 insert into public.sadhana_connected_audit(actor_id,activity,subject_id)
 values(actor,case when action in ('grant-role','remove-role') then action||':'||requested_role else action end,target);
 return jsonb_build_object('ok',true);
end;
$$;
revoke all on function public.sadhana_connected(text,jsonb) from public, anon;
grant execute on function public.sadhana_connected(text,jsonb) to authenticated;

commit;

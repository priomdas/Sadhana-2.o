begin;
create table public.sadhana_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check(role in ('admin','mentor')),
  display_name text not null check(char_length(display_name) between 1 and 100)
);
create table public.sadhana_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  title text not null check(char_length(title) between 1 and 120),
  category text not null check(category in ('Temple','Campus','Study','Seva')),
  description text not null check(char_length(description)<=2000),
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.sadhana_group_members (
  group_id uuid references public.sadhana_groups(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(group_id,user_id)
);
create table public.sadhana_mentor_links (
  id uuid primary key default gen_random_uuid(),
  devotee_id uuid not null references auth.users(id) on delete cascade,
  mentor_id uuid not null references public.sadhana_roles(user_id) on delete cascade,
  devotee_label text not null check(char_length(devotee_label) between 1 and 100),
  status text not null default 'pending' check(status in ('pending','approved')),
  shared_summary jsonb,
  feedback text,
  created_at timestamptz not null default now(),
  unique(devotee_id,mentor_id),
  check(devotee_id<>mentor_id)
);
create table public.sadhana_moderation (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  group_id uuid references public.sadhana_groups(id) on delete set null,
  reason text not null check(char_length(reason) between 1 and 1000),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.sadhana_connected_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  activity text not null,
  subject_id uuid,
  created_at timestamptz not null default now()
);
alter table public.sadhana_roles enable row level security;
alter table public.sadhana_groups enable row level security;
alter table public.sadhana_group_members enable row level security;
alter table public.sadhana_mentor_links enable row level security;
alter table public.sadhana_moderation enable row level security;
alter table public.sadhana_connected_audit enable row level security;
revoke all on public.sadhana_roles,public.sadhana_groups,public.sadhana_group_members,public.sadhana_mentor_links,public.sadhana_moderation,public.sadhana_connected_audit from anon,authenticated;
create index sadhana_mentor_actor on public.sadhana_mentor_links(mentor_id);
create index sadhana_group_member_actor on public.sadhana_group_members(user_id);

create function public.sadhana_connected(action text, args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 actor_role text;
 target uuid;
 result jsonb;
 mood text;
begin
 if actor is null then raise insufficient_privilege; end if;
 if jsonb_typeof(args)<>'object' or octet_length(args::text)>10000 then raise invalid_parameter_value; end if;
 select role into actor_role from public.sadhana_roles where user_id=actor;
 if action='view' then
  return jsonb_build_object('role',actor_role,
   'groups',coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'title',g.title,'category',g.category,'description',g.description,'joined',m.user_id is not null,'published',g.published))
     from public.sadhana_groups g left join public.sadhana_group_members m on g.id=m.group_id and m.user_id=actor
     where g.published or actor_role='admin'),'[]'::jsonb),
   'mentors',coalesce((select jsonb_agg(jsonb_build_object('id',user_id,'name',display_name)) from public.sadhana_roles where role='mentor' and user_id<>actor),'[]'::jsonb),
   'links',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',case when l.devotee_id=actor then r.display_name else l.devotee_label end,
     'mine',l.devotee_id=actor,'status',l.status,'summary',case when l.status='approved' then l.shared_summary end,'feedback',l.feedback))
     from public.sadhana_mentor_links l join public.sadhana_roles r on r.user_id=l.mentor_id
     where l.devotee_id=actor or (l.mentor_id=actor and actor_role='mentor')),'[]'::jsonb));
 end if;
 if action='admin-view' and actor_role='admin' then
  return jsonb_build_object(
   'users',(select count(*) from auth.users),
   'groups',(select count(*) from public.sadhana_groups where published),
   'reports',coalesce((select jsonb_agg(to_jsonb(q)) from (select id,group_id,reason,resolved,created_at from public.sadhana_moderation order by created_at desc limit 100) q),'[]'::jsonb),
   'audit',coalesce((select jsonb_agg(to_jsonb(q)) from (select id,activity,created_at from public.sadhana_connected_audit order by created_at desc limit 100) q),'[]'::jsonb));
 end if;
 target := nullif(args->>'id','')::uuid;
 case action
 when 'join' then
  insert into public.sadhana_group_members values(target,actor,now())
  on conflict do nothing;
  if not exists(select 1 from public.sadhana_groups where id=target and published) then raise insufficient_privilege; end if;
 when 'leave' then
  delete from public.sadhana_group_members where group_id=target and user_id=actor;
 when 'report' then
  if not exists(select 1 from public.sadhana_groups where id=target and published) then raise insufficient_privilege; end if;
  if exists(select 1 from public.sadhana_moderation where reporter_id=actor and group_id=target and created_at>now()-interval '1 hour') then raise invalid_parameter_value; end if;
  insert into public.sadhana_moderation(reporter_id,group_id,reason) values(actor,target,btrim(args->>'reason'));
 when 'request' then
  if args->>'adult' is distinct from 'true' or not exists(select 1 from public.sadhana_roles where user_id=target and role='mentor') then raise insufficient_privilege; end if;
  insert into public.sadhana_mentor_links(devotee_id,mentor_id,devotee_label) values(actor,target,btrim(args->>'name'))
  on conflict(devotee_id,mentor_id) do nothing;
 when 'approve' then
  if actor_role is distinct from 'mentor' then raise insufficient_privilege; end if;
  update public.sadhana_mentor_links set status='approved' where id=target and mentor_id=actor and status='pending';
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
  if actor_role is distinct from 'mentor' or mood is null or mood not in ('Keep taking one step at a time.','Thank you for sharing your practice.','Take a moment to reflect on what helped this week.') then raise insufficient_privilege; end if;
  update public.sadhana_mentor_links set feedback=mood where id=target and mentor_id=actor and status='approved';
  if not found then raise insufficient_privilege; end if;
 when 'group-create' then
  if actor_role is distinct from 'admin' then raise insufficient_privilege; end if;
  insert into public.sadhana_groups(owner_id,title,category,description) values(actor,btrim(args->>'title'),args->>'category',btrim(args->>'description'));
 when 'group-hide' then
  if actor_role is distinct from 'admin' then raise insufficient_privilege; end if;
  update public.sadhana_groups set published=false where id=target;
 when 'resolve' then
  if actor_role is distinct from 'admin' then raise insufficient_privilege; end if;
  update public.sadhana_moderation set resolved=true where id=target;
 else raise invalid_parameter_value;
 end case;
 insert into public.sadhana_connected_audit(actor_id,activity,subject_id) values(actor,action,target);
 return jsonb_build_object('ok',true);
end;
$$;
revoke all on function public.sadhana_connected(text,jsonb) from public,anon;
grant execute on function public.sadhana_connected(text,jsonb) to authenticated;
commit;

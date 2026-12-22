begin;
-- No direct client table grants. The public RPC is the only application entry point.
create table sadhana_private.digital_settings(
 owner_id uuid primary key references auth.users on delete cascade,
 enabled boolean not null default false, syncing boolean not null default false,
 options jsonb not null default '{}', changed timestamptz default now()
);
-- Provisioned only by a trusted age/consent verification process, never by profile edits or app roles.
create table sadhana_private.digital_adults(
 owner_id uuid primary key references auth.users on delete cascade,
 valid_until timestamptz not null
);
create table sadhana_private.digital_devices(
 owner_id uuid references auth.users on delete cascade, device uuid default gen_random_uuid(),
 label text not null, connected boolean not null default true, synced timestamptz,
 primary key(owner_id,device)
);
create table sadhana_private.digital_days(
 owner_id uuid, device uuid, local_day date, zone text not null, revision bigint not null,
 metrics jsonb not null, applications jsonb not null, synced timestamptz not null default now(),
 primary key(owner_id,device,local_day),
 foreign key(owner_id,device) references sadhana_private.digital_devices on delete cascade
);
create table sadhana_private.digital_permissions(
 owner_id uuid, recipient uuid references auth.users on delete cascade, kind text check(kind in ('mentor','admin')),
 link_id uuid references public.sadhana_mentor_links(id) on delete cascade, device uuid not null,
 span integer not null check(span in (7,30)), ending date not null, expires date not null,
 ongoing boolean not null, fields text[] not null, apps text[] not null,
 primary key(owner_id,recipient,kind),
 foreign key(owner_id,device) references sadhana_private.digital_devices on delete cascade
);
create table sadhana_private.digital_audit(
 owner_id uuid references auth.users on delete cascade, actor uuid references auth.users on delete cascade,
 event text not null, recipient uuid references auth.users on delete cascade, at_time timestamptz default now()
);
create index digital_access_time on sadhana_private.digital_audit(actor,at_time);
do $ddl$
declare tab text;
begin
 foreach tab in array array['digital_settings','digital_adults','digital_devices','digital_days','digital_permissions','digital_audit'] loop
  execute format('alter table sadhana_private.%I enable row level security',tab);
  execute format('revoke all on sadhana_private.%I from public, anon, authenticated',tab);
 end loop;
end $ddl$;

create function sadhana_private.digital_reset() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='sadhana_roles' then
  delete from sadhana_private.digital_permissions where recipient=old.user_id and kind=case when old.role='mentor' then 'mentor' else 'admin' end;
 elsif tg_table_name='digital_adults' then
  delete from sadhana_private.digital_permissions where owner_id=old.owner_id;
 elsif tg_table_name='digital_permissions' then
  if exists(select 1 from auth.users where id=old.owner_id) and exists(select 1 from auth.users where id=old.recipient) then
   insert into sadhana_private.digital_audit values(old.owner_id,auth.uid(),'closed-'||old.kind,old.recipient,now());
  end if;
 else
  delete from sadhana_private.digital_permissions where link_id=old.id;
 end if;
 return old;
end $$;
revoke all on function sadhana_private.digital_reset() from public, anon, authenticated;
create trigger digital_role after delete or update of role,user_id on public.sadhana_roles for each row execute function sadhana_private.digital_reset();
create trigger digital_link after update of status,mentor_id,devotee_id,auto_progress,detailed_progress on public.sadhana_mentor_links for each row execute function sadhana_private.digital_reset();
create trigger digital_age after delete or update on sadhana_private.digital_adults for each row execute function sadhana_private.digital_reset();
create trigger digital_closed after delete on sadhana_private.digital_permissions for each row execute function sadhana_private.digital_reset();

-- Build projections from explicit allowlists. App percentages, excluded app totals, IDs and device identifiers never leave this boundary.
create function sadhana_private.digital_projection(p sadhana_private.digital_permissions, last_day date)
returns jsonb language sql stable set search_path='' as $$
 with days as (
  select local_day, metrics, applications,synced, (metrics->>'screen')::int as minutes,
   (metrics->>'complete')::boolean as full_day
  from sadhana_private.digital_days where owner_id=p.owner_id and device=p.device
   and local_day between last_day-p.span+1 and last_day
 ), apps as (
  select app->>'id' as ident,(array_agg(app->>'name' order by local_day desc))[1] as label,
   sum((app->>'minutes')::int) as duration
  from days cross join lateral jsonb_array_elements(applications) app
  where app->>'id'=any(p.apps) group by app->>'id'
 )
 select jsonb_strip_nulls(jsonb_build_object(
   'from',last_day-p.span+1,'to',last_day,'coverage',count(*),'synced',max(synced),
   'screen',case when 'screen'=any(p.fields) then sum(minutes) end,
   'average',case when 'average'=any(p.fields) then round(avg(minutes) filter(where full_day),1) end,
   'daily',case when 'daily'=any(p.fields) then jsonb_agg(jsonb_build_object('date',local_day,'screen',minutes,'complete',full_day) order by local_day) end,
   'goal',case when 'goal'=any(p.fields) and s.options ? 'limit' then
     jsonb_build_object('met',count(*) filter(where full_day and minutes<=(s.options->>'limit')::int),'days',count(*) filter(where full_day and minutes is not null)) end,
   'morning',case when 'morning'=any(p.fields) then sum((metrics->>'morning')::int) end,
   'bedtime',case when 'bedtime'=any(p.fields) then sum((metrics->>'bedtime')::int) end,
   'unlocks',case when 'unlocks'=any(p.fields) then sum((metrics->>'unlocks')::int) end,
   'apps',case when 'apps'=any(p.fields) then (select jsonb_agg(jsonb_build_object('name',label,'minutes',duration,
    'category',case when 'category'=any(p.fields) then s.options->'categories'->>ident end) order by duration desc) from apps) end
 )) from days cross join sadhana_private.digital_settings s where s.owner_id=p.owner_id group by s.options
$$;
revoke all on function sadhana_private.digital_projection(sadhana_private.digital_permissions,date) from public,anon,authenticated;

create function public.sadhana_digital(action text,args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); target uuid; who uuid; role_kind text; link uuid;
 settings sadhana_private.digital_settings; perm sadhana_private.digital_permissions;
 dev uuid; result jsonb; eligible boolean; d date; tz text; rev bigint;
 m jsonb; apps jsonb; item jsonb; opts jsonb; k text; rows_written integer;
begin
 if me is null or not exists(select 1 from auth.users u where u.id=me and coalesce(to_jsonb(u)->>'is_anonymous','false')='false') then raise insufficient_privilege; end if;
 if jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>98304 or args ?| array['owner','owner_id','user_id'] then raise invalid_parameter_value; end if;
 -- Bound writes and repeated sensitive report reads per authenticated actor.
 if action in ('report','grant','preview','enable','sync','erase','revoke') and
  (select count(*) from sadhana_private.digital_audit where actor=me and at_time>now()-interval '1 minute')>=120
  and action not in ('revoke','erase') and not (action in ('enable','sync') and args->'on' is not distinct from 'false'::jsonb)
  then raise insufficient_privilege; end if;
 if action='report' then
  role_kind:=args->>'kind';
  if role_kind='mentor' then
   link:=(args->>'id')::uuid;
   select devotee_id into target from public.sadhana_mentor_links where id=link and mentor_id=me and status='approved' and auto_progress;
  elsif role_kind='admin' then target:=(args->>'id')::uuid;
  end if;
  if target is null then return null; end if;
  select * into perm from sadhana_private.digital_permissions p where p.owner_id=target and p.recipient=me
   and p.kind=role_kind and p.link_id is not distinct from link for update;
  if not found then return null; end if;
  d:=(args->>'to')::date;
  if d is null or (args->>'from')::date is distinct from d-perm.span+1 or d<perm.ending or d>perm.expires
   or (not perm.ongoing and d<>perm.ending) or current_date>perm.expires or d>current_date+1
   or not exists(select 1 from sadhana_private.digital_settings where owner_id=target and enabled)
   or not exists(select 1 from sadhana_private.digital_adults where owner_id=target and valid_until>now())
   or not exists(select 1 from public.sadhana_roles where user_id=me and (role=role_kind or role_kind='admin' and role='super_admin'))
   then return null; end if;
  result:=sadhana_private.digital_projection(perm,d);
  if result is null then return null; end if;
  insert into sadhana_private.digital_audit values(target,me,'read-'||role_kind,me,now());
  if not perm.ongoing then delete from sadhana_private.digital_permissions where owner_id=target and recipient=me and kind=role_kind; end if;
  return result;
 end if;
 if action='status' then
  return jsonb_build_object('enabled',exists(select 1 from sadhana_private.digital_settings where owner_id=me and enabled));
 end if;
 if action='enable' then insert into sadhana_private.digital_settings(owner_id) values(me) on conflict do nothing; end if;
 select * into settings from sadhana_private.digital_settings where owner_id=me for update;
 if not found then
  if action='state' then return '{"enabled":false,"syncing":false,"devices":[],"permissions":[],"options":{},"eligible":false}'; end if;
  raise insufficient_privilege;
 end if;
 eligible:=exists(select 1 from sadhana_private.digital_adults where owner_id=me and valid_until>now());
 if action='state' then
  return jsonb_build_object('enabled',settings.enabled,'syncing',settings.syncing,'options',settings.options,'eligible',eligible,
   'devices',coalesce((select jsonb_agg(to_jsonb(v)-'owner_id' order by synced desc nulls last) from sadhana_private.digital_devices v where owner_id=me),'[]'),
   'permissions',coalesce((select jsonb_agg(to_jsonb(p)-'owner_id') from sadhana_private.digital_permissions p where owner_id=me),'[]'),
   'recipients',case when settings.enabled and eligible then coalesce((select jsonb_agg(to_jsonb(q)) from (
    select distinct r.user_id as id,coalesce(nullif(r.display_name,''),'Admin') as name,'admin' as kind from public.sadhana_roles r where role in ('admin','super_admin') and user_id<>me
    union select r.user_id,r.display_name,'mentor' from public.sadhana_roles r join public.sadhana_mentor_links l on l.mentor_id=r.user_id
     where r.role='mentor' and l.devotee_id=me and l.status='approved' and l.auto_progress
   ) q),'[]') else '[]'::jsonb end);
 end if;
 if action in ('enable','sync') then
  if jsonb_typeof(args->'on') is distinct from 'boolean' or (action='sync' and not settings.enabled) then raise invalid_parameter_value; end if;
  if (action='enable' and settings.enabled=(args->>'on')::boolean) or (action='sync' and settings.syncing=(args->>'on')::boolean) then return 'true'; end if;
  if action='enable' then
   update sadhana_private.digital_settings set enabled=(args->>'on')::boolean, syncing=syncing and (args->>'on')::boolean,changed=now() where owner_id=me;
   if not (args->>'on')::boolean then delete from sadhana_private.digital_permissions where owner_id=me; end if;
  else update sadhana_private.digital_settings set syncing=(args->>'on')::boolean,changed=now() where owner_id=me;
  end if;
  insert into sadhana_private.digital_audit values(me,me,action||'-'||(args->>'on'),null,now());
  return 'true';
 end if;
 if action='erase' and args->'confirm'='true'::jsonb then
  if not settings.syncing and settings.options='{}'::jsonb and not exists(select 1 from sadhana_private.digital_devices where owner_id=me) then return 'true'; end if;
  delete from sadhana_private.digital_devices where owner_id=me;
  update sadhana_private.digital_settings set syncing=false,options='{}',changed=now() where owner_id=me;
  insert into sadhana_private.digital_audit values(me,me,'erase',null,now());
  return 'true';
 end if;
 if not settings.enabled then raise insufficient_privilege; end if;
 if action='options' then
  opts:=args->'options';
  if jsonb_typeof(opts) is distinct from 'object' or octet_length(opts::text)>24000 then raise invalid_parameter_value; end if;
  for k,item in select * from jsonb_each(opts) loop
   if k in ('categories','limits') then
    if jsonb_typeof(item)<>'object' or exists(select 1 from jsonb_each_text(item) a where a.key !~ '^[a-zA-Z0-9_.]{1,160}$' or a.value is null or
     case when k='categories' then a.value not in ('Spiritual','Education','Productivity','Communication','Social media','Entertainment','Other')
     else a.value !~ '^[1-9][0-9]{0,3}$' or a.value::int>1440 end) then raise invalid_parameter_value; end if;
   elsif k not in ('limit','morning','bedtime','social') or jsonb_typeof(item)<>'number' or item::text !~ '^[1-9][0-9]{0,3}$' or item::int>1440 then raise invalid_parameter_value;
   end if;
  end loop;
  update sadhana_private.digital_settings set options=opts,changed=now() where owner_id=me;
  return 'true';
 end if;
 if action='revoke' then
  delete from sadhana_private.digital_permissions where owner_id=me and recipient=(args->>'recipient')::uuid and kind=args->>'kind';
  return 'true';
 end if;
 if action='register' then
  if not settings.syncing or args->>'version' is distinct from '1' or coalesce(length(trim(args->>'label')),0) not between 1 and 48
    or (select count(*) from sadhana_private.digital_devices where owner_id=me)>=12 then raise invalid_parameter_value; end if;
  insert into sadhana_private.digital_devices(owner_id,label) values(me,trim(args->>'label')) returning device into dev;
  return jsonb_build_object('device',dev);
 end if;
 dev:=(args->>'device')::uuid;
 if not exists(select 1 from sadhana_private.digital_devices where owner_id=me and device=dev) then raise insufficient_privilege; end if;
 if action='disconnect' then
  update sadhana_private.digital_devices set connected=false where owner_id=me and device=dev;
  delete from sadhana_private.digital_permissions where owner_id=me and device=dev;
  return 'true';
 end if;
 if action='ingest' then
  if not settings.syncing or not exists(select 1 from sadhana_private.digital_devices where owner_id=me and device=dev and connected) then raise insufficient_privilege; end if;
  d:=(args->>'date')::date; tz:=args->>'zone'; rev:=(args->>'revision')::bigint;
  m:=args->'metrics'; apps:=coalesce(args->'apps','[]');
  if args-array['device','version','revision','metrics','apps','date','zone']<>'{}'::jsonb or args->>'version' is distinct from '1' or rev is null or rev not between 1 and 9007199254740991
    or d is null or not exists(select 1 from pg_catalog.pg_timezone_names where name=tz)
    or d not between (now() at time zone tz)::date-730 and (now() at time zone tz)::date
    or jsonb_typeof(m) is distinct from 'object' or jsonb_typeof(m->'complete') is distinct from 'boolean'
    or jsonb_typeof(apps)<>'array' or jsonb_array_length(apps)>300 then raise invalid_parameter_value; end if;
  for k,item in select * from jsonb_each(m-'complete') loop
   if k not in ('screen','morning','bedtime','late','unlocks','openings') or jsonb_typeof(item)<>'number' or item::text !~ '^[0-9]{1,5}$'
    or item::int>(case when k in ('unlocks','openings') then 50000 else 1560 end) then raise invalid_parameter_value; end if;
  end loop;
  if jsonb_array_length(apps)<>(select count(distinct j->>'id') from jsonb_array_elements(apps) j) then raise invalid_parameter_value; end if;
  for item in select value from jsonb_array_elements(apps) loop
   if jsonb_typeof(item)<>'object' or item-array['id','name','minutes']<>'{}'::jsonb
    or jsonb_typeof(item->'id') is distinct from 'string' or item->>'id' !~ '^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$' or length(item->>'id')>160
    or jsonb_typeof(item->'name') is distinct from 'string' or length(trim(item->>'name')) not between 1 and 80
    or jsonb_typeof(item->'minutes') is distinct from 'number' or item->>'minutes' !~ '^[0-9]{1,4}$' or (item->>'minutes')::int>1560 then raise invalid_parameter_value; end if;
  end loop;
  insert into sadhana_private.digital_days as old values(me,dev,d,tz,rev,m,apps,now())
   on conflict(owner_id,device,local_day) do update set zone=excluded.zone,revision=excluded.revision,metrics=excluded.metrics,applications=excluded.applications,synced=now()
    where old.revision<excluded.revision;
  get diagnostics rows_written=row_count;
  if rows_written>0 then update sadhana_private.digital_devices set synced=now() where owner_id=me and device=dev; end if;
  return jsonb_build_object('updated',rows_written=1);
 end if;
 if action='days' then
  d:=(args->>'to')::date;
  if d is null or (args->>'from')::date is null or d-(args->>'from')::date not between 0 and 61 then raise invalid_parameter_value; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('date',local_day,'zone',zone,'metrics',metrics,'apps',applications,'synced',synced) order by local_day)
   from sadhana_private.digital_days where owner_id=me and device=dev and local_day between (args->>'from')::date and d),'[]');
 end if;
 if action in ('preview','grant') then
  role_kind:=args->>'kind'; who:=(args->>'recipient')::uuid;
  if not eligible or who=me or not exists(select 1 from public.sadhana_roles where user_id=who and (role=role_kind or role_kind='admin' and role='super_admin'))
   or not exists(select 1 from sadhana_private.digital_devices where owner_id=me and device=dev and connected) then raise insufficient_privilege; end if;
  perform 1 from public.sadhana_roles where user_id=who and (role=role_kind or role_kind='admin' and role='super_admin') for share;
  if not found then raise insufficient_privilege; end if;
  if role_kind='mentor' then
   select id into link from public.sadhana_mentor_links where devotee_id=me and mentor_id=who and status='approved' and auto_progress for share;
   if not found then raise insufficient_privilege; end if;
  elsif role_kind is distinct from 'admin' then raise insufficient_privilege; end if;
  perm.owner_id:=me; perm.recipient:=who; perm.kind:=role_kind; perm.link_id:=link; perm.device:=dev;
  perm.span:=(args->>'span')::int; perm.ending:=(args->>'ending')::date; perm.expires:=(args->>'expires')::date;
  perm.ongoing:=(args->>'ongoing')::boolean;
  perm.fields:=array(select jsonb_array_elements_text(args->'fields'));
  perm.apps:=array(select jsonb_array_elements_text(args->'apps'));
  if perm.span not in (7,30) or perm.span is null or perm.ending is null or perm.ending>current_date+1 or perm.expires is null
   or perm.expires not between greatest(current_date,perm.ending) and current_date+366 or perm.ongoing is null
   or cardinality(perm.fields)=0 or array_position(perm.fields,null) is not null or cardinality(perm.apps)>300
   or not perm.fields<@array['screen','average','goal','daily','morning','bedtime','unlocks','apps','category']
   or ('category'=any(perm.fields) and not 'apps'=any(perm.fields))
   or ('apps'=any(perm.fields))<>(cardinality(perm.apps)>0)
   or exists(select 1 from unnest(perm.apps) a where a is null or not exists(
    select 1 from sadhana_private.digital_days u cross join lateral jsonb_array_elements(u.applications) j where u.owner_id=me and u.device=dev
    and u.local_day between perm.ending-perm.span+1 and perm.ending and j->>'id'=a))
   then raise invalid_parameter_value; end if;
  result:=sadhana_private.digital_projection(perm,perm.ending);
  if result is null then raise invalid_parameter_value; end if;
  if action='preview' then return result; end if;
  if args->'preview' is distinct from result then raise invalid_parameter_value; end if;
  delete from sadhana_private.digital_permissions where owner_id=me and recipient=who and kind=role_kind;
  insert into sadhana_private.digital_permissions select (perm).*;
  insert into sadhana_private.digital_audit values(me,me,'grant-'||role_kind,who,now());
  return 'true';
 end if;
 raise invalid_parameter_value;
end $$;
revoke all on function public.sadhana_digital(text,jsonb) from public,anon;
grant execute on function public.sadhana_digital(text,jsonb) to authenticated;
commit;

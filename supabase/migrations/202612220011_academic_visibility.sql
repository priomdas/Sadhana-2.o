begin;

-- Retain 009 role and consent checks. Scope sessions before any totals or record-presence flags.
-- Archive markers are independent of preference revisions and cannot be overwritten by stale clients.
create function sadhana_private.guard_activity_archive() returns trigger language plpgsql set search_path='' as $$
begin
 if old.key like 'archive-activity:%' and new.value is distinct from old.value then raise insufficient_privilege; end if;
 return new;
end $$;
revoke all on function sadhana_private.guard_activity_archive() from public,anon,authenticated;
create trigger keep_activity_archive before update on public.sadhana_documents
 for each row when (old.key like 'archive-activity:%') execute function sadhana_private.guard_activity_archive();

create function sadhana_private.study_scope(subject uuid)
returns table(tracking boolean, management boolean) language sql stable set search_path='' as $$
 with settings as (select (select value from public.sadhana_documents where user_id=subject and key='prefs:main') as p)
 select coalesce(p->>'profile'='Student Devotee' and p->'academicTracking'='true'::jsonb,false),
  coalesce(p->'modules'->'study'='true'::jsonb,
    coalesce(p->>'interfaceMode','') not in ('simple','advanced') and
    (coalesce(p->>'profile'='Student Devotee',false) or exists(select 1 from public.sadhana_documents d
     where d.user_id=subject and d.key like 'session:%' and d.value->>'kind'='study'
      and d.value->>'trackingOnly' is distinct from 'true' and d.value->>'deleted' is distinct from 'true')))
 from settings
$$;
revoke all on function sadhana_private.study_scope(uuid) from public,anon,authenticated;

create or replace function sadhana_private.progress(subject uuid, days integer)
returns jsonb language sql stable set search_path='' as $$
 with scope as (select * from sadhana_private.study_scope(subject)), dates as (
   select to_char(current_date - offset_day, 'YYYY-MM-DD') as day
   from generate_series(0, days-1) as offset_day
 ), activity as (
   select split_part(d.key, ':', 1) as kind, d.value
   from public.sadhana_documents d
   join dates on dates.day=case when d.key like 'day:%' then substr(d.key,5) else d.value->>'date' end
   where d.user_id=subject and split_part(d.key, ':', 1) in ('day','round','session')
     and d.value->>'deleted' is distinct from 'true'
     and (d.value->>'kind' is distinct from 'study' or (select tracking or (management and d.value->>'trackingOnly' is distinct from 'true') from scope))
 ), measures as (
   select kind, value,
     case when coalesce(value->>'count','') ~ '^[0-9]{1,6}$' then (value->>'count')::integer else 0 end as rounds,
     case when coalesce(value->>'minutes','') ~ '^[0-9]{1,6}([.][0-9]{1,6})?$' then (value->>'minutes')::numeric else 0 end as minutes
   from activity
 )
 select jsonb_build_object(
   'from',current_date-days+1,'to',current_date,
   'rounds',coalesce(sum(rounds) filter (where kind='round'),0),
   'arati',count(*) filter(where kind='day' and value->>'arati' in ('Attended','Attended at temple','Attended at home','Attended online')),
   'study',coalesce(sum(minutes) filter(where kind='session' and value->>'kind'='study'),0)
 ) - (case when (select tracking or management from scope) then '_none' else 'study' end) from measures
$$;

create or replace function sadhana_private.practice_report(subject uuid, days integer, args jsonb)
returns jsonb language plpgsql stable set search_path='' as $$
declare
 preferences jsonb;
 fallback_goal numeric;
 zone text;
 today date;
 last_day date;
 track boolean;
 manage boolean;
begin
 select tracking,management into track,manage from sadhana_private.study_scope(subject);
 select value into preferences from public.sadhana_documents where user_id=subject and key='prefs:main';
 fallback_goal := coalesce(nullif(sadhana_private.report_number(preferences->>'goal'),0),16);
 select name into zone from pg_catalog.pg_timezone_names
 where name in (preferences->>'zone',left(args->>'zone',60))
 order by (name=preferences->>'zone') desc nulls last limit 1;
 today := (now() at time zone coalesce(zone,'UTC'))::date;
 last_day := today;
 if args ? 'end' then
  if coalesce(args->>'end','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise invalid_parameter_value; end if;
  last_day := least((args->>'end')::date,today);
 end if;

 return (with dates as (
  select to_char(last_day-day_offset,'YYYY-MM-DD') as day from generate_series(0,days-1) as day_offset
 ), entries as (
  select dates.day, split_part(d.key,':',1) as kind, d.value,
   case when d.value->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
     case when d.value->>'time'<'12:00' then 'Morning' when d.value->>'time'<'17:00' then 'Afternoon' else 'Evening' end
     when d.value->>'before7'='true' then 'Morning' else d.value->>'period' end as band,
   sadhana_private.report_number(d.value->>'count') as rounds,
   sadhana_private.report_number(d.value->>'minutes') as minutes
  from public.sadhana_documents d join dates on dates.day=case when d.key like 'day:%' then substr(d.key,5) else d.value->>'date' end
  where d.user_id=subject and d.value->>'deleted' is distinct from 'true'
    and (d.key like 'day:%' or d.key like 'round:%' or (d.key like 'session:%' and (d.value->>'kind'='reading' or (d.value->>'kind'='study' and (track or (manage and d.value->>'trackingOnly' is distinct from 'true')))))
     or (d.key like 'seva:%' and coalesce(d.value->>'scheduled','false') not in ('true','1')))
 ), totals as (
  select day, coalesce(sum(rounds) filter(where kind='round'),0) as rounds,
   coalesce(sum(rounds) filter(where kind='round' and band='Morning'),0) as morning,
   coalesce(sum(rounds) filter(where kind='round' and band='Afternoon'),0) as afternoon,
   coalesce(sum(rounds) filter(where kind='round' and band='Evening'),0) as evening,
   coalesce(sum(rounds*sadhana_private.report_number(value->>'duration')) filter(where kind='round'),0)/60000 as chanting,
   coalesce(sum(minutes) filter(where kind='session' and value->>'kind'='reading'),0) as reading,
   coalesce(sum(minutes) filter(where kind='session' and value->>'kind'='study'),0) as study,
   coalesce(sum(minutes) filter(where kind='seva'),0) as seva,
   bool_or(kind<>'day' or value ?| array['rest','arati','tulasi','guru','sandhya','reading','hearing','seva','class','kirtan','association','pages']) as recorded
  from entries group by day
 ), metrics as (
  select d.day as date, coalesce(t.rounds,0) as count, coalesce(nullif(sadhana_private.report_number(e.value->>'target'),0),
    (select nullif(sadhana_private.report_number(g.value->>'goal'),0)
     from public.sadhana_documents g where g.user_id=subject
      and g.key ~ '^goal-target:[0-9]{4}-[0-9]{2}-[0-9]{2}$' and g.key<=('goal-target:'||d.day)
      and g.value->>'deleted' is distinct from 'true' order by g.key desc limit 1),
    case when d.day=today::text then fallback_goal end) as target,
   coalesce(t.morning,0) as morning, coalesce(t.afternoon,0) as afternoon, coalesce(t.evening,0) as evening, coalesce(t.chanting,0) as chanting,
   coalesce(t.recorded,false) as recorded, coalesce(t.study,0) as study,
   coalesce(t.reading,0)+sadhana_private.report_number(e.value->>'reading') as reading,
   coalesce(t.seva,0)+sadhana_private.report_number(e.value->>'seva') as seva,
   sadhana_private.report_number(e.value->>'hearing') as hearing,
   sadhana_private.report_number(e.value->>'class') as "classMinutes",
   sadhana_private.report_number(e.value->>'kirtan') as kirtan,
   sadhana_private.report_number(e.value->>'association') as association,
   sadhana_private.report_number(e.value->>'pages') as pages,
   e.value->>'rest' is not distinct from 'true' as rest,
   case when e.value->>'arati' in ('Attended','Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable') then e.value->>'arati' end as "aratiStatus",
   case when e.value->>'tulasi' in ('Complete','Attended','Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable') then e.value->>'tulasi' end as tulasi,
   case when e.value->>'guru' in ('Complete','Attended','Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable') then e.value->>'guru' end as guru,
   case when e.value->>'sandhya' in ('Complete','Attended','Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable') then e.value->>'sandhya' end as sandhya
  from dates d left join totals t on t.day=d.day left join entries e on e.day=d.day and e.kind='day'
 )
 select jsonb_build_object('from',last_day-days+1,'to',last_day,'today',today,'rows',jsonb_agg(
  case when track or manage then to_jsonb(m) else to_jsonb(m)-'study' end order by date))
  || case when track then jsonb_build_object('academic',jsonb_build_object('goal',nullif(sadhana_private.report_number(preferences->>'academicGoal'),0))) else '{}'::jsonb end
  from metrics m);
end;
$$;

create or replace function public.sadhana_connected(action text, args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 target uuid;
 subject uuid;
 result jsonb;
 detailed boolean;
 enabled boolean;
 search_text text;
 page_offset integer;
begin
 if actor is null then raise insufficient_privilege; end if;
 if jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>10000 then raise invalid_parameter_value; end if;

 if action='view' then
  result := sadhana_private.sadhana_connected(action,args);
  return jsonb_set(result,'{links}',coalesce((
   select jsonb_agg(item.value||jsonb_build_object('detailedProgress',l.detailed_progress))
   from jsonb_array_elements(result->'links') item join public.sadhana_mentor_links l on l.id=(item.value->>'id')::uuid
  ),'[]'::jsonb));
 end if;
 if action in ('report-members','admin-practice-report') then
  if not exists(select 1 from public.sadhana_roles where user_id=actor and role in ('admin','super_admin')) then raise insufficient_privilege; end if;
  if action='report-members' then
   search_text := lower(left(btrim(coalesce(args->>'search','')),254));
   page_offset := case when coalesce(args->>'offset','') ~ '^[0-9]{1,8}$' then (args->>'offset')::integer else 0 end;
   return (select coalesce(jsonb_agg(to_jsonb(q) order by id),'[]'::jsonb) from (
    select id,email from auth.users
    where search_text='' or strpos(lower(coalesce(email,'')),search_text)>0 or id::text=search_text
    order by id offset page_offset limit 26
   ) q);
  end if;
  target := nullif(args->>'id','')::uuid;
  if not exists(select 1 from auth.users where id=target) then raise invalid_parameter_value; end if;
  insert into public.sadhana_connected_audit(actor_id,activity,subject_id) values(actor,action,target);
  return sadhana_private.practice_report(target,case when args->>'days'='30' then 30 else 7 end,args);
 end if;
 if action='mentor-practice-report' then
  if not exists(select 1 from public.sadhana_roles where user_id=actor and role='mentor') then raise insufficient_privilege; end if;
  select l.devotee_id,l.detailed_progress into subject,detailed from public.sadhana_mentor_links l
   where l.id=(args->>'id')::uuid and l.mentor_id=actor and l.status='approved' and l.auto_progress;
  if not found then raise insufficient_privilege; end if;
  if not detailed then
   result := sadhana_private.practice_report(subject,7,args - 'end');
   return (select jsonb_strip_nulls(jsonb_build_object('from',result->'from','to',result->'to','rounds',sum((row->>'count')::numeric),
    'arati',count(*) filter(where row->>'aratiStatus' in ('Attended','Attended at temple','Attended at home','Attended online')),
    'study',sum((row->>'study')::numeric))) from jsonb_array_elements(result->'rows') as row);
  end if;
  insert into public.sadhana_connected_audit(actor_id,activity,subject_id) values(actor,action,subject);
  return sadhana_private.practice_report(subject,case when args->>'days'='30' then 30 else 7 end,args);
 end if;
 if action='mentor-detail' then
  if jsonb_typeof(args->'enabled') is distinct from 'boolean' then raise invalid_parameter_value; end if;
  target := (args->>'id')::uuid;
  enabled := (args->>'enabled')::boolean;
  perform 1 from public.sadhana_roles r join public.sadhana_mentor_links l on l.mentor_id=r.user_id
   where r.role='mentor' and l.id=target and l.devotee_id=actor for key share of r;
  if not found then raise insufficient_privilege; end if;
  update public.sadhana_mentor_links set detailed_progress=enabled,auto_progress=enabled or auto_progress
   where id=target and devotee_id=actor and status='approved';
  if not found then raise insufficient_privilege; end if;
  insert into public.sadhana_connected_audit(actor_id,activity,subject_id) values(actor,action,target);
  return jsonb_build_object('ok',true);
 end if;
 result := sadhana_private.sadhana_connected(action,args);
 if action='request' and args->'detailedProgress'='true'::jsonb then
  update public.sadhana_mentor_links set detailed_progress=true
   where devotee_id=actor and mentor_id=(args->>'id')::uuid and status='pending' and auto_progress;
 end if;
 return result;
end;
$$;

commit;

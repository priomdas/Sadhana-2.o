begin;
-- Same private function and callers as 011. No new role, RLS policy or grant.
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
 -- The limited weekly mentor path removes end before calling this function.
 smart boolean := args ? 'end' and coalesce(args->>'smart','')='true';
begin
 if smart then
  if coalesce(args->>'span','') !~ '^[1-9][0-9]{0,2}$' or (args->>'span')::int>366 then raise invalid_parameter_value; end if;
  days:=(args->>'span')::int;
 end if;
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

 if smart and (last_day::text<>args->>'end' or last_day-days+1<date '1900-01-01') then raise invalid_parameter_value; end if;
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
    and (d.key like 'day:%' or d.key like 'round:%' or (d.key like 'session:%' and (d.value->>'kind'='reading' or (d.value->>'kind'='study' and (track or (not smart and manage and d.value->>'trackingOnly' is distinct from 'true')))))
     or (d.key like 'seva:%' and coalesce(d.value->>'scheduled','false') not in ('true','1')))
 ), totals as (
  select day,
   bool_or(kind='round') as has_round,
   bool_or(kind='round' and sadhana_private.report_number(value->>'duration')>0) as has_duration,
   bool_or(kind='session' and value->>'kind'='study' and nullif(value->>'minutes','') is not null) as has_study,
   bool_or(kind='session' and value->>'kind'='reading' and nullif(value->>'minutes','') is not null) as has_reading,
   bool_or(kind='seva' and nullif(value->>'minutes','') is not null) as has_seva,
   coalesce(sum(rounds) filter(where kind='round'),0) as rounds,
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
  select d.day as date, case when not smart or t.has_round then coalesce(t.rounds,0) end as count, coalesce(nullif(sadhana_private.report_number(e.value->>'target'),0),
    (select nullif(sadhana_private.report_number(g.value->>'goal'),0)
     from public.sadhana_documents g where g.user_id=subject
      and g.key ~ '^goal-target:[0-9]{4}-[0-9]{2}-[0-9]{2}$' and g.key<=('goal-target:'||d.day)
      and g.value->>'deleted' is distinct from 'true' order by g.key desc limit 1),
    case when d.day=today::text then fallback_goal end) as target,
   coalesce(t.morning,0) as morning, coalesce(t.afternoon,0) as afternoon, coalesce(t.evening,0) as evening, case when not smart or t.has_duration then coalesce(t.chanting,0) end as chanting,
   coalesce(t.recorded,false) as recorded, case when not smart or t.has_study then coalesce(t.study,0) end as study,
   case when smart and track then nullif(sadhana_private.report_number(coalesce(
    (select coalesce(h.value->>'academicGoal','0') from public.sadhana_documents h
     where h.user_id=subject and h.key ~ '^report-goal:[0-9]{4}-[0-9]{2}-[0-9]{2}$' and h.key<=('report-goal:'||d.day)
     and h.value->>'deleted' is distinct from 'true' order by h.key desc limit 1),preferences->>'academicGoal')),0) end as "studyGoal",
   case when smart and e.value->>'readingStatus' in ('Not applicable','Not scheduled','Missed','Skipped today') and not coalesce(t.has_reading,false) then to_jsonb(e.value->>'readingStatus') when not smart or t.has_reading or nullif(e.value->>'reading','') is not null then to_jsonb(coalesce(t.reading,0)+sadhana_private.report_number(e.value->>'reading')) end as reading,
   case when smart and e.value->>'sevaStatus' in ('Not applicable','Not scheduled','Missed','Skipped today') and not coalesce(t.has_seva,false) then to_jsonb(e.value->>'sevaStatus') when not smart or t.has_seva or nullif(e.value->>'seva','') is not null then to_jsonb(coalesce(t.seva,0)+sadhana_private.report_number(e.value->>'seva')) end as seva,
   case when smart and e.value->>'hearingStatus' in ('Not applicable','Not scheduled','Missed','Skipped today') then to_jsonb(e.value->>'hearingStatus') when not smart or nullif(e.value->>'hearing','') is not null then to_jsonb(sadhana_private.report_number(e.value->>'hearing')) end as hearing,
   case when not smart or nullif(e.value->>'class','') is not null then to_jsonb(sadhana_private.report_number(e.value->>'class')) end as "classMinutes",
   case when not smart or nullif(e.value->>'kirtan','') is not null then to_jsonb(sadhana_private.report_number(e.value->>'kirtan')) end as kirtan,
   case when not smart or nullif(e.value->>'association','') is not null then to_jsonb(sadhana_private.report_number(e.value->>'association')) end as association,
   case when not smart or nullif(e.value->>'pages','') is not null then to_jsonb(sadhana_private.report_number(e.value->>'pages')) end as pages,
   e.value->>'rest' is not distinct from 'true' as rest,
   case when e.value->>'arati' in ('Attended','Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable') then e.value->>'arati' end as "aratiStatus",
   case when e.value->>'tulasi' in ('Complete','Attended','Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable') then e.value->>'tulasi' end as tulasi,
   case when e.value->>'guru' in ('Complete','Attended','Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable') then e.value->>'guru' end as guru,
   case when e.value->>'sandhya' in ('Complete','Attended','Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable') then e.value->>'sandhya' end as sandhya
  from dates d left join totals t on t.day=d.day left join entries e on e.day=d.day and e.kind='day'
 )
 select jsonb_build_object('from',last_day-days+1,'to',last_day,'today',today,'rows',jsonb_agg(
  (to_jsonb(m) - (case when track or (not smart and manage) then '_none' else 'study' end)
    - (case when smart and track then '_none' else 'studyGoal' end)) order by date))
  || case when smart then '{"schema":36}'::jsonb else '{}'::jsonb end
  || case when track then jsonb_build_object('academic',jsonb_build_object('goal',nullif(sadhana_private.report_number(preferences->>'academicGoal'),0))) else '{}'::jsonb end
  from metrics m);
end;
$$;
revoke all on function sadhana_private.practice_report(uuid,integer,jsonb) from public,anon,authenticated;
commit;

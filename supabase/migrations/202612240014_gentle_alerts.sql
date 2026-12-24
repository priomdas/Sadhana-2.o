begin;
create table sadhana_private.push_devices(
 device uuid primary key, owner_id uuid not null references auth.users(id) on delete cascade,
 token text unique not null check(length(token) between 32 and 4096),
 mentor boolean not null, admin boolean not null, updated_at timestamptz not null default now()
);
create index on sadhana_private.push_devices(owner_id);
create table sadhana_private.broadcasts(
 id uuid primary key, actor uuid references auth.users(id) on delete set null,
 audience text not null, recipients int not null, created_at timestamptz not null default now(),
 due timestamptz not null, expires timestamptz not null
);
create index on sadhana_private.broadcasts(actor,created_at);
alter table sadhana_private.notifications add column archived boolean not null default false,
 add column title text,add column destination text,
 add column broadcast uuid references sadhana_private.broadcasts(id) on delete cascade,
 add column link uuid references public.sadhana_mentor_links(id) on delete cascade,
 add column expires timestamptz;
create index on sadhana_private.notifications(link);
create index on sadhana_private.notifications(expires);
create table sadhana_private.push_jobs(
 id bigint generated always as identity primary key,
 event bigint not null references sadhana_private.notifications(id) on delete cascade,
 device uuid not null references sadhana_private.push_devices(device) on delete cascade,
 due timestamptz not null,expires timestamptz not null,attempts int not null default 0,
 state text not null default 'queued',lease uuid,changed_at timestamptz default now(),
 unique(event,device)
);
create index on sadhana_private.push_jobs(due) where state in ('queued','claimed');
create index on sadhana_private.push_jobs(device);
alter table sadhana_private.push_jobs enable row level security;
alter table sadhana_private.push_devices enable row level security;
alter table sadhana_private.broadcasts enable row level security;
revoke all on sadhana_private.push_devices,sadhana_private.push_jobs,sadhana_private.broadcasts from public,anon,authenticated;

create function public.sadhana_push(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); dev uuid; audience text:=args->>'audience'; ids uuid[]; request_id uuid;
 scheduled timestamptz; until_at timestamptz;
begin
 if u is null then raise insufficient_privilege;end if;
 if action in ('register','remove') then
  dev:=(args->>'device')::uuid;
  if action='remove' then
   delete from sadhana_private.push_devices where owner_id=u and device=dev;
  else
   if (select count(*) from sadhana_private.push_devices where owner_id=u and device<>dev)>=10 then raise invalid_parameter_value;end if;
   insert into sadhana_private.push_devices as d(device,owner_id,token,mentor,admin)
    values(dev,u,args->>'token',(args->>'mentor')::boolean,(args->>'admin')::boolean)
    on conflict(device) do update set token=excluded.token,mentor=excluded.mentor,admin=excluded.admin,updated_at=now()
    where d.owner_id=u;
   if not found then raise insufficient_privilege;end if;
  end if;
  return '{"ok":true}';
 end if;
 if action not in ('preview','announce') or not exists(select 1 from public.sadhana_roles where user_id=u and role in ('admin','super_admin')) then raise insufficient_privilege;end if;
 if audience is null or audience not in ('members','mentors') then raise invalid_parameter_value;end if;
 select array_agg(id order by id) into ids from auth.users a where a.email is not null and
  (audience='members' or exists(select 1 from public.sadhana_roles r where r.user_id=a.id and role='mentor'));
 if action='preview' then return jsonb_build_object('count',cardinality(ids),'audience',audience);end if;
 if args->>'confirmed' is distinct from 'true' or cardinality(ids) is null or (args->>'count')::int is distinct from cardinality(ids)
  or coalesce(length(trim(args->>'title')),0) not between 1 and 90 or coalesce(length(trim(args->>'message')),0) not between 1 and 450
  or coalesce(args->>'destination','') not in ('notifications','home','calendar','analysis') then raise invalid_parameter_value;end if;
 scheduled:=coalesce((args->>'due')::timestamptz,now());
 until_at:=(args->>'expires')::timestamptz;
 if scheduled<now()-interval '2 minutes' or scheduled>now()+interval '60 days' or until_at is null or until_at<=greatest(scheduled,now()) or until_at>scheduled+interval '30 days' then raise invalid_parameter_value;end if;
 request_id:=(args->>'id')::uuid;
 perform pg_advisory_xact_lock(72940014);
 if exists(select 1 from sadhana_private.broadcasts where actor=u and id=request_id) then return '{"ok":true}';end if;
 if exists(select 1 from sadhana_private.broadcasts due_time where abs(extract(epoch from (due_time.due-scheduled)))<3600) then raise invalid_parameter_value;end if;
 insert into sadhana_private.broadcasts values(request_id,u,audience,cardinality(ids),now(),scheduled,until_at);
 insert into sadhana_private.notifications(recipient,kind,title,detail,destination,created_at,expires,broadcast)
 select person,'announcement',trim(args->>'title'),trim(args->>'message'),args->>'destination',scheduled,until_at,request_id from unnest(ids) person;
 return jsonb_build_object('ok',true,'count',cardinality(ids));
end;$$;
revoke all on function public.sadhana_push(text,jsonb) from public,anon;
grant execute on function public.sadhana_push(text,jsonb) to authenticated;

create or replace function sadhana_private.notify_connection()
returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
  insert into sadhana_private.notifications(recipient,kind,detail,link) values(new.mentor_id,'mentor_request',new.devotee_label,new.id);
 elsif old.status='pending' and new.status='approved' then
  insert into sadhana_private.notifications(recipient,kind,detail,link)
   select new.devotee_id,'mentor_accepted',display_name,new.id from public.sadhana_roles where user_id=new.mentor_id and role='mentor';
 elsif new.status='approved' and new.feedback is not null and old.feedback is distinct from new.feedback then
  insert into sadhana_private.notifications(recipient,kind,link) values(new.devotee_id,'mentor_feedback',new.id);
 end if;
 return new;
end;$$;
drop trigger notify_connection on public.sadhana_mentor_links;
create trigger notify_connection after insert or update of status,feedback on public.sadhana_mentor_links for each row execute function sadhana_private.notify_connection();

create function sadhana_private.alert_allowed(n sadhana_private.notifications)
returns boolean language sql stable set search_path='' as $$
 select not n.archived and n.created_at<=now() and (n.expires is null or n.expires>now())
 and (n.link is null or exists(
  select 1 from public.sadhana_mentor_links l join public.sadhana_roles r on r.user_id=l.mentor_id and r.role='mentor'
  where l.id=n.link and (n.kind='mentor_request' and l.mentor_id=n.recipient and l.status='pending'
    or n.kind in ('mentor_feedback','mentor_accepted') and l.devotee_id=n.recipient and l.status='approved')))
 and (n.broadcast is null or exists(
  select 1 from sadhana_private.broadcasts b join public.sadhana_roles r on r.user_id=b.actor and r.role in ('admin','super_admin')
  where b.id=n.broadcast and (b.audience='members' or exists(select 1 from public.sadhana_roles where user_id=n.recipient and role='mentor'))))
$$;
create or replace function public.sadhana_inbox(action text,notification_id bigint default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null then raise insufficient_privilege;end if;
 if action in ('notification-read','notification-all','notification-archive') then
  update sadhana_private.notifications n set read_at=coalesce(read_at,now()),archived=action='notification-archive'
   where recipient=actor and (action='notification-all' or id=notification_id) and sadhana_private.alert_allowed(n);
 elsif action<>'notifications' then raise invalid_parameter_value;end if;
 return jsonb_build_object('unread',(select count(*) from sadhana_private.notifications n where n.recipient=actor and read_at is null and sadhana_private.alert_allowed(n)),
  'items',coalesce((select jsonb_agg(to_jsonb(x) order by created_at desc,id desc) from (
    select id,kind,title,detail,destination,created_at,read_at from sadhana_private.notifications n where recipient=actor and sadhana_private.alert_allowed(n)
    order by created_at desc,id desc limit 50) x),'[]'::jsonb));
end;$$;

create function sadhana_private.queue_alert() returns trigger language plpgsql set search_path='' as $$
begin
 insert into sadhana_private.push_jobs(event,device,due,expires)
 select new.id,d.device,new.created_at,least(coalesce(new.expires,'infinity'),new.created_at+interval '6 hours')
 from sadhana_private.push_devices d where d.owner_id=new.recipient and
 (case when new.kind like 'mentor_%' then d.mentor else d.admin end) on conflict do nothing;
 return new;
end;$$;
create trigger queue_alert after insert on sadhana_private.notifications for each row execute function sadhana_private.queue_alert();
revoke all on function sadhana_private.queue_alert(),sadhana_private.alert_allowed(sadhana_private.notifications) from public,anon,authenticated;

create function public.sadhana_dispatch(action text,args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare job sadhana_private.push_jobs; result jsonb; outcome text:=args->>'outcome';
begin
 if action='claim' then
  delete from sadhana_private.push_devices where updated_at<now()-interval '45 days';
  delete from sadhana_private.push_jobs where expires<now()-interval '14 days';
  delete from sadhana_private.notifications where (expires<now()-interval '7 days' or created_at<now()-interval '90 days');
  delete from sadhana_private.broadcasts where expires<now()-interval '180 days';
  with batch as (select id from sadhana_private.push_jobs where state in ('queued','claimed') and due<=now() and expires>now() and attempts<5
     order by due,id limit 20 for update skip locked),
  changed as (update sadhana_private.push_jobs j set state='claimed',attempts=attempts+1,due=now()+interval '3 minutes',lease=gen_random_uuid(),changed_at=now()
    from batch where j.id=batch.id returning j.id,j.lease)
  select coalesce(jsonb_agg(to_jsonb(changed)),'[]'::jsonb) into result from changed;
  return result;
 end if;
 select * into job from sadhana_private.push_jobs where id=(args->>'id')::bigint and lease=(args->>'lease')::uuid and state='claimed' and due>now() for update;
 if not found then return null;end if;
 if action='get' then
  select jsonb_build_object('token',d.token,'device',d.device,'event',n.id,'category',case when n.kind like 'mentor_%' then 'mentor' else 'admin' end,'expires',floor(extract(epoch from job.expires)*1000))
  into result from sadhana_private.notifications n join sadhana_private.push_devices d on d.owner_id=n.recipient and d.device=job.device
  where n.id=job.event and (n.kind<>'role_granted' or exists(select 1 from public.sadhana_roles where user_id=n.recipient and role=n.detail)) and n.read_at is null and job.expires>now() and sadhana_private.alert_allowed(n)
   and case when n.kind like 'mentor_%' then d.mentor else d.admin end;
  if result is null then update sadhana_private.push_jobs set state='skipped',changed_at=now() where id=job.id;end if;
  return result;
 elsif action='finish' and outcome in ('accepted','invalid','retry','failed') then
  if outcome='invalid' then
   delete from sadhana_private.push_devices where device=job.device and token=args->>'token';
  end if;
  update sadhana_private.push_jobs set state=case when outcome='retry' then case when attempts<5 then 'queued' else 'failed' end else outcome end,
   due=now()+make_interval(mins=>least(60,2^attempts)::int),changed_at=now() where id=job.id;
  return '{"ok":true}';
 end if;
 raise invalid_parameter_value;
end;$$;
revoke all on function public.sadhana_dispatch(text,jsonb) from public,anon,authenticated;
grant execute on function public.sadhana_dispatch(text,jsonb) to service_role;
commit;

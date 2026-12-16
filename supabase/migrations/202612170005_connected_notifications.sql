begin;

create table sadhana_private.notifications (
 id bigint generated always as identity primary key,
 recipient uuid not null references auth.users(id) on delete cascade,
 kind text not null,
 detail text,
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index on sadhana_private.notifications(recipient,id desc);

create function sadhana_private.notify_connection()
returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
  insert into sadhana_private.notifications(recipient,kind,detail)
  values(new.mentor_id,'mentor_request',new.devotee_label);
 elsif old.status='pending' and new.status='approved' then
  insert into sadhana_private.notifications(recipient,kind,detail)
  select new.devotee_id,'mentor_accepted',display_name from public.sadhana_roles
  where user_id=new.mentor_id and role='mentor';
 end if;
 return new;
end;
$$;
create trigger notify_connection after insert or update of status on public.sadhana_mentor_links
for each row execute function sadhana_private.notify_connection();

create function sadhana_private.notify_role()
returns trigger language plpgsql set search_path='' as $$
begin
 insert into sadhana_private.notifications(recipient,kind,detail) values(new.user_id,'role_granted',new.role);
 return new;
end;
$$;
create trigger notify_role after insert on public.sadhana_roles
for each row execute function sadhana_private.notify_role();

create function public.sadhana_inbox(action text, notification_id bigint default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
 if actor is null then raise insufficient_privilege; end if;
 if action='notification-read' then
  update sadhana_private.notifications set read_at=now()
   where recipient=actor and id=notification_id and read_at is null;
 elsif action<>'notifications' then
  raise invalid_parameter_value;
 end if;
 return jsonb_build_object(
  'unread',(select count(*) from sadhana_private.notifications where recipient=actor and read_at is null),
  'items',coalesce((select jsonb_agg(to_jsonb(n) order by n.id desc) from (
   select id,kind,detail,created_at,read_at from sadhana_private.notifications where recipient=actor
   order by id desc limit 50
  ) n),'[]'::jsonb)
 );
end;
$$;
revoke all on function public.sadhana_inbox(text,bigint) from public,anon;
grant execute on function public.sadhana_inbox(text,bigint) to authenticated;
revoke all on function sadhana_private.notify_connection(),sadhana_private.notify_role() from public,anon,authenticated;
commit;

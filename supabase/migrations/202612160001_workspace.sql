begin;
create table public.sadhana_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  key text not null check (key ~ '^[a-z][a-z0-9-]{0,24}:[a-zA-Z0-9_-]{1,80}$'),
  value jsonb not null check (jsonb_typeof(value) = 'object' and octet_length(value::text) <= 400000),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,key)
);
alter table public.sadhana_documents enable row level security;
alter table public.sadhana_documents force row level security;
revoke all on public.sadhana_documents from anon, authenticated;
grant select on public.sadhana_documents to authenticated;
create policy own_document_reads on public.sadhana_documents for select to authenticated using ((select auth.uid()) = user_id);

create function public.save_sadhana_document(entry_key text, entry_value jsonb, base_revision integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  row_data public.sadhana_documents;
begin
  if actor is null then raise insufficient_privilege; end if;
  if base_revision = 0 then
    insert into public.sadhana_documents(user_id,key,value) values(actor,entry_key,entry_value)
    on conflict(user_id,key) do nothing returning * into row_data;
  else
    update public.sadhana_documents set value=entry_value, revision=revision+1, updated_at=now()
      where user_id=actor and key=entry_key and revision=base_revision returning * into row_data;
  end if;
  if found then return jsonb_build_object('value',row_data.value,'revision',row_data.revision,'conflict',false); end if;
  select * into row_data from public.sadhana_documents where user_id=actor and key=entry_key;
  return jsonb_build_object('value',row_data.value,'revision',coalesce(row_data.revision,0),'conflict',true);
end;
$$;
revoke all on function public.save_sadhana_document(text,jsonb,integer) from public,anon;
grant execute on function public.save_sadhana_document(text,jsonb,integer) to authenticated;
commit;

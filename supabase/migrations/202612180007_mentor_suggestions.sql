begin;

create function public.sadhana_mentor_view()
returns jsonb language sql stable security definer set search_path='' as $$
 with workspace as materialized (
  select public.sadhana_connected('view') as data
 )
 select jsonb_set(workspace.data,'{mentors}',coalesce((
  select jsonb_agg(suggestion.value order by suggestion.ordinality)
  from jsonb_array_elements(workspace.data->'mentors') with ordinality as suggestion(value,ordinality)
  where not exists (
   select 1 from public.sadhana_mentor_links link
   where link.devotee_id=(select auth.uid())
    and link.mentor_id=(suggestion.value->>'id')::uuid
  )
 ),'[]'::jsonb)) from workspace;
$$;

revoke all on function public.sadhana_mentor_view() from public,anon;
grant execute on function public.sadhana_mentor_view() to authenticated;

commit;

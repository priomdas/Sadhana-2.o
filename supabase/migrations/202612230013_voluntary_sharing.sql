-- Apply after 012. Keep prior tables and data. No permission is created.
begin;
-- Keep a previously inaccessible grant from becoming readable on cutover.
-- Only do this on the first application, before retiring the legacy trigger.
do $cutover$
begin
 if exists(select 1 from pg_trigger where tgrelid='sadhana_private.digital_adults'::regclass and tgname='digital_age') then
  update sadhana_private.digital_permissions p set expires=current_date-1
   where expires>=current_date and not exists (
    select 1 from sadhana_private.digital_adults a where a.owner_id=p.owner_id and a.valid_until>now()
   );
 end if;
end $cutover$;
drop trigger if exists digital_age on sadhana_private.digital_adults;

-- Preserve the installed function bodies and their grants except for the named
-- conditions. Abort atomically if a different installation still checks age.
do $change$
declare
 f text;
begin
 f:=pg_get_functiondef('sadhana_private.sadhana_connected(text,jsonb)'::regprocedure);
 f:=replace(f,$old$if args->>'adult' is distinct from 'true' or not found then$old$,'if not found then');
 if position('adult' in f)>0 or position('role=''mentor'' for key share' in f)=0 then
  raise exception 'Unexpected mentor function. Review the installed migrations.';
 end if;
 execute f;

 f:=pg_get_functiondef('public.sadhana_digital(text,jsonb)'::regprocedure);
 f:=replace(f,'eligible boolean;','');
 f:=replace(f,'eligible:=exists(select 1 from sadhana_private.digital_adults where owner_id=me and valid_until>now());','');
 f:=replace(f,'or not exists(select 1 from sadhana_private.digital_adults where owner_id=target and valid_until>now())','');
 f:=replace(f,'settings.enabled and eligible then','settings.enabled then');
 f:=replace(f,'if not eligible or who=me','if who=me');
 -- Earlier APKs use this property to decide whether to render sharing controls.
 f:=replace(f,'''eligible'',eligible,','''eligible'',settings.enabled,');
 if position('digital_adults' in f)>0 or position('if who=me' in f)=0
    or position('''eligible'',settings.enabled,' in f)=0 or position('if not eligible' in f)>0 then
  raise exception 'Unexpected digital function. Review the installed migrations.';
 end if;
 execute f;
end $change$;
commit;

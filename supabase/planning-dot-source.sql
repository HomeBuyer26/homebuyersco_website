begin;

alter table public.planning_leads add column planner_stage text
  check (planner_stage in ('new', 'pending_confirmation', 'contacted', 'offer', 'under_contract', 'closed', 'passed'));

update public.planning_leads set planner_stage = stage
where source = 'Dot' and updated_at > created_at;

create role planning_context_reader nologin noinherit nobypassrls;
grant planning_context_reader to postgres;
grant usage on schema business_context, public, auth to planning_context_reader;
grant select (entry_key, category, title, summary, status, as_of_date, updated_at)
  on business_context.entries to planning_context_reader;
grant select on public.planning_leads to planning_context_reader;

create policy "Planning view reads deal entries only"
  on business_context.entries for select to planning_context_reader
  using (
    category = 'deal'
    and (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
  );

create policy "Planning view reads edits for Dot deals"
  on public.planning_leads for select to planning_context_reader
  using (
    source = 'Dot'
    and (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
  );

create view public.planning_dot_deals with (security_barrier = true) as
select
  coalesce(edit.id, md5(entry.entry_key)::uuid) as id,
  entry.entry_key as source_ref,
  entry.title,
  'Dot'::text as source,
  entry.status as source_status,
  edit.market,
  coalesce(edit.planner_stage, case entry.status
    when 'active' then 'new'
    when 'superseded' then 'passed'
    else 'pending_confirmation'
  end) as stage,
  edit.property_address,
  edit.contact_name,
  edit.contact_email,
  edit.contact_phone,
  edit.next_action,
  edit.follow_up_on,
  entry.summary as notes,
  edit.owner_notes,
  entry.as_of_date as recorded_on,
  greatest(entry.updated_at, edit.updated_at) as updated_at
from business_context.entries as entry
left join public.planning_leads as edit
  on edit.source = 'Dot' and edit.source_ref = entry.entry_key
where entry.category = 'deal';

revoke all on public.planning_dot_deals from public, anon, authenticated, service_role;
grant select on public.planning_dot_deals to authenticated;
grant create on schema public to planning_context_reader;
alter view public.planning_dot_deals owner to planning_context_reader;
revoke create on schema public from planning_context_reader;

commit;

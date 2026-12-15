begin;

create view public.planning_lead_queue with (security_invoker = true) as
select
  id, 'dot'::text as source, stage, title,
  coalesce(nullif(property_address, ''), nullif(market, '')) as context,
  left(notes, 360) as synopsis, next_action, follow_up_on, updated_at as activity_at,
  null::text as grade, null::text as temperature, null::text as group_name
from public.planning_dot_deals
union all
select
  id, 'facebook'::text as source, status as stage,
  coalesce(
    nullif(property_address, ''),
    nullif(left(split_part(ai_enrichment ->> 'summary', '. ', 1), 120), ''),
    nullif(group_name, ''), 'Facebook lead'
  ) as title,
  nullif(concat_ws(' · ', nullif(market, ''), nullif(group_name, '')), '') as context,
  left(coalesce(nullif(owner_summary, ''), ai_enrichment ->> 'summary', nullif(summary, '')), 360) as synopsis,
  next_action, follow_up_on, greatest(received_at, status_updated_at) as activity_at,
  grade, temperature, nullif(group_name, '') as group_name
from public.planning_facebook_leads;

create view public.planning_pipeline_totals with (security_invoker = true) as
select source, stage, count(*)::integer as total
from public.planning_lead_queue
group by source, stage;

revoke all on public.planning_lead_queue, public.planning_pipeline_totals
  from public, anon, authenticated, service_role;
grant select on public.planning_lead_queue, public.planning_pipeline_totals to authenticated;

commit;

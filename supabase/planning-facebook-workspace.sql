begin;

alter table public.planning_facebook_leads
  add column if not exists source_email text not null default '',
  add column if not exists source_phone text not null default '',
  add column if not exists source_profile_url text not null default '',
  add column if not exists suggested_grade text not null default 'C' check (suggested_grade in ('A','B','C','D','E','F')),
  add column if not exists owner_grade text check (owner_grade in ('A','B','C','D','E','F')),
  add column if not exists grade text generated always as (coalesce(owner_grade, suggested_grade)) stored,
  add column if not exists owner_summary text not null default '',
  add column if not exists contact_name text not null default '',
  add column if not exists contact_email text not null default '',
  add column if not exists contact_phone text not null default '',
  add column if not exists contact_profile_url text not null default '',
  add column if not exists suppress_source_contact boolean not null default false,
  add column if not exists property_address text not null default '',
  add column if not exists follow_up_on date,
  add column if not exists next_action text not null default '',
  add column if not exists owner_notes text not null default '',
  add column if not exists asking_price integer check (asking_price between 0 and 100000000),
  add column if not exists resale_value integer check (resale_value between 0 and 100000000),
  add column if not exists repair_budget integer check (repair_budget between 0 and 100000000),
  add column if not exists deal_costs integer check (deal_costs between 0 and 100000000),
  add column if not exists target_profit integer check (target_profit between 0 and 100000000),
  add column if not exists ai_enrichment jsonb,
  add column if not exists ai_enriched_at timestamptz,
  add column if not exists ai_attempted_at timestamptz;

alter table public.planning_facebook_leads drop constraint if exists planning_facebook_leads_status_check;
alter table public.planning_facebook_leads add constraint planning_facebook_leads_status_check
  check (status in ('new', 'contacted', 'evaluating', 'offer', 'under_contract', 'closed', 'passed'));

grant update (owner_grade, owner_summary, contact_name, contact_email, contact_phone, contact_profile_url,
  suppress_source_contact, property_address, follow_up_on, next_action, owner_notes, market, asking_price,
  resale_value, repair_budget, deal_costs, target_profit) on public.planning_facebook_leads to authenticated;
grant select (id, ai_enrichment, ai_enriched_at, ai_attempted_at) on public.planning_facebook_leads to service_role;
grant update (ai_enrichment, ai_enriched_at, ai_attempted_at) on public.planning_facebook_leads to service_role;

create table if not exists public.planning_facebook_scan_events (
  scan_id text primary key,
  reported_at timestamptz not null,
  received_at timestamptz not null default now(),
  matches integer not null check (matches between 0 and 250),
  valid_leads integer not null check (valid_leads between 0 and matches),
  reporting_groups integer not null check (reporting_groups between 0 and matches)
);

create table if not exists public.planning_facebook_groups (
  name text primary key,
  verified_at timestamptz not null,
  scanned_posts_at_check integer not null default 0 check (scanned_posts_at_check >= 0)
);

create table if not exists public.planning_facebook_vm (
  observed_at timestamptz primary key,
  received_at timestamptz not null default now(),
  chrome_running boolean not null
);

alter table public.planning_facebook_scan_events enable row level security;
alter table public.planning_facebook_groups enable row level security;
alter table public.planning_facebook_vm enable row level security;
revoke all on public.planning_facebook_scan_events, public.planning_facebook_groups, public.planning_facebook_vm
  from public, anon, authenticated, service_role;
grant select on public.planning_facebook_scan_events, public.planning_facebook_groups, public.planning_facebook_vm to authenticated;
grant insert, select (scan_id) on public.planning_facebook_scan_events to service_role;
grant insert, select (observed_at) on public.planning_facebook_vm to service_role;

-- Match the Planning queue's existing password-session authorization.
do $$
declare relation text;
begin
  foreach relation in array array['planning_facebook_scan_events', 'planning_facebook_groups', 'planning_facebook_vm'] loop
    execute format('drop policy if exists "Planning owner reads monitoring data" on public.%I', relation);
    execute format($policy$
      create policy "Planning owner reads monitoring data" on public.%I for select to authenticated using (
        (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
        and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
        and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
      )
    $policy$, relation);
  end loop;
end $$;

create or replace view public.planning_facebook_group_performance with (security_invoker = true) as
with recent as (
  select group_name,
    count(*)::integer as leads,
    count(*) filter (where grade in ('A','B'))::integer as strong,
    count(*) filter (where grade in ('D','E','F'))::integer as low_priority,
    count(*) filter (where status in ('offer','under_contract','closed'))::integer as advanced
  from public.planning_facebook_leads
  where coalesce(posted_at, received_at) >= now() - interval '30 days' and group_name <> ''
  group by group_name
)
select coalesce(g.name, r.group_name) as name, g.verified_at,
  coalesce(r.leads, 0) as leads, coalesce(r.strong, 0) as strong,
  coalesce(r.low_priority, 0) as low_priority, coalesce(r.advanced, 0) as advanced,
  g.scanned_posts_at_check
from public.planning_facebook_groups g
full join recent r on r.group_name = g.name;

revoke all on public.planning_facebook_group_performance from public, anon, authenticated, service_role;
grant select on public.planning_facebook_group_performance to authenticated;

commit;

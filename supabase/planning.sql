begin;

create table public.planning_leads (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'Dot' check (char_length(source) between 1 and 80),
  source_ref text not null check (char_length(source_ref) between 1 and 250),
  title text not null check (char_length(title) between 1 and 240),
  contact_name text,
  contact_email text,
  contact_phone text,
  property_address text,
  market text,
  stage text not null default 'new'
    check (stage in ('new', 'pending_confirmation', 'contacted', 'offer', 'under_contract', 'closed', 'passed')),
  next_action text,
  follow_up_on date,
  notes text,
  owner_notes text,
  recorded_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, source_ref)
);
create index planning_leads_follow_up_idx on public.planning_leads (follow_up_on) where follow_up_on is not null;
create index planning_leads_stage_updated_idx on public.planning_leads (stage, updated_at desc);

alter table public.planning_leads enable row level security;
revoke all on public.planning_leads from public, anon, authenticated;
grant select on public.planning_leads to authenticated;
grant update (stage, owner_notes, next_action, follow_up_on, updated_at) on public.planning_leads to authenticated;
grant select, insert, update on public.planning_leads to service_role;

create policy "Chris reads leads after password sign-in"
  on public.planning_leads for select to authenticated
  using (
    (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
  );

create policy "Chris updates leads after password sign-in"
  on public.planning_leads for update to authenticated
  using (
    (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
  );

insert into public.planning_leads (source, source_ref, title, stage, notes, recorded_on)
select 'Dot', entry_key, title, 'pending_confirmation', summary, as_of_date
from business_context.entries
where entry_key = 'deals.zelica_grotto' and category = 'deal' and status = 'pending_confirmation'
on conflict (source, source_ref) do nothing;

create table public.planning_auth_limits (
  action text primary key,
  last_requested_at timestamptz not null
);
alter table public.planning_auth_limits enable row level security;
revoke all on public.planning_auth_limits from public, anon, authenticated;
grant select, insert, update on public.planning_auth_limits to service_role;

create function public.claim_planning_setup_email() returns boolean
  language sql security invoker set search_path = ''
as $function$
  with claimed as (
    insert into public.planning_auth_limits (action, last_requested_at)
    values ('password_setup', now())
    on conflict (action) do update set last_requested_at = excluded.last_requested_at
    where planning_auth_limits.last_requested_at <= excluded.last_requested_at - interval '3 minutes'
    returning 1
  )
  select exists (select 1 from claimed);
$function$;
revoke all on function public.claim_planning_setup_email() from public, anon, authenticated;
grant execute on function public.claim_planning_setup_email() to service_role;

commit;

begin;

create table if not exists public.planning_facebook_leads (
  id uuid primary key default gen_random_uuid(),
  source_ref text not null unique check (source_ref ~ '^[a-f0-9]{64}$'),
  post_url text not null check (char_length(post_url) <= 2048 and post_url like 'https://www.facebook.com/%'),
  post_text text not null default '' check (char_length(post_text) <= 8000),
  comment_text text not null default '' check (char_length(comment_text) <= 4000),
  author_name text not null default '' check (char_length(author_name) <= 120),
  group_name text not null default '' check (char_length(group_name) <= 160),
  market text not null default '' check (char_length(market) <= 120),
  summary text not null default '' check (char_length(summary) <= 500),
  temperature text not null check (temperature in ('hot', 'warm', 'cold')),
  temperature_reason text not null,
  priority smallint generated always as ((case temperature when 'hot' then 3 when 'warm' then 2 else 1 end)::smallint) stored,
  status text not null default 'new' check (status in ('new', 'contacted', 'passed')),
  received_at timestamptz not null default now(),
  posted_at timestamptz,
  status_updated_at timestamptz,
  check (post_text <> '' or comment_text <> '')
);

create index if not exists planning_facebook_queue_idx
  on public.planning_facebook_leads (status, priority desc, received_at desc, id desc);

alter table public.planning_facebook_leads enable row level security;
revoke all on public.planning_facebook_leads from public, anon, authenticated, service_role;
grant select on public.planning_facebook_leads to authenticated;
grant update (status, status_updated_at) on public.planning_facebook_leads to authenticated;
grant insert, select (source_ref) on public.planning_facebook_leads to service_role;

drop policy if exists "Planning owner reads Facebook leads" on public.planning_facebook_leads;
create policy "Planning owner reads Facebook leads"
  on public.planning_facebook_leads for select to authenticated using (
    (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
  );

drop policy if exists "Planning owner updates Facebook lead status" on public.planning_facebook_leads;
create policy "Planning owner updates Facebook lead status"
  on public.planning_facebook_leads for update to authenticated using (
    (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
  ) with check (
    (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
  );

commit;

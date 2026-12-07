begin;

create function public.is_chris_inbox_owner() returns boolean
  language sql stable security invoker set search_path = ''
as $$
  select (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb;
$$;
revoke all on function public.is_chris_inbox_owner() from public, anon, authenticated, service_role;
grant execute on function public.is_chris_inbox_owner() to authenticated;

alter table public.website_questions
  add column inbox_status text not null default 'waiting'
    check (inbox_status in ('waiting', 'replied', 'closed')),
  add column request_kind text not null default 'question' check (request_kind in ('question', 'live', 'meeting')),
  add column visitor_hash text check (visitor_hash ~ '^[a-f0-9]{64}$'),
  alter column email drop not null;
grant select (inbox_status, request_kind), update (inbox_status) on public.website_questions to authenticated;
grant update (inbox_status) on public.website_questions to service_role;
create policy "Chris updates question status" on public.website_questions
  for update to authenticated
  using ((select public.is_chris_inbox_owner()))
  with check ((select public.is_chris_inbox_owner()));
create index website_questions_inbox_status_idx on public.website_questions (inbox_status, created_at desc, id desc);

create table public.chris_inbox_replies (
  id uuid primary key,
  question_id uuid not null references public.website_questions(id),
  message text not null check (char_length(btrim(message)) between 1 and 4000),
  channel text not null default 'email' check (channel in ('email', 'web')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  resend_id text,
  check (
    (channel = 'web' and accepted_at is not null and resend_id is null)
    or (channel = 'email' and ((accepted_at is null) = (resend_id is null)))
  )
);
create index chris_inbox_replies_question_idx on public.chris_inbox_replies (question_id, created_at, id);

create table public.chris_inbox_live_messages (
  id uuid primary key,
  question_id uuid not null references public.website_questions(id),
  message text not null check (char_length(btrim(message)) between 1 and 1200),
  created_at timestamptz not null default now()
);
create index chris_inbox_live_messages_question_idx on public.chris_inbox_live_messages (question_id, created_at, id);

create table public.chris_inbox_appointments (
  id uuid primary key,
  question_id uuid references public.website_questions(id),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  contact_email text check (char_length(contact_email) <= 254),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  meeting_url text check (char_length(meeting_url) <= 500),
  notes text check (char_length(notes) <= 1500),
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  exclude using gist (tstzrange(starts_at, ends_at, '[)') with &&) where (status = 'scheduled')
);
create index chris_inbox_appointments_start_idx on public.chris_inbox_appointments (starts_at);
create index chris_inbox_appointments_question_idx on public.chris_inbox_appointments (question_id);

create table public.chris_inbox_preferences (
  id smallint primary key check (id = 1),
  timezone text not null default 'America/Chicago'
    check (timezone in ('America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'Pacific/Honolulu')),
  duration_minutes smallint not null default 30 check (duration_minutes between 15 and 120),
  booking_enabled boolean not null default false,
  public_context text not null default '' check (char_length(public_context) <= 4000),
  weekly_hours jsonb not null default '{}'::jsonb check (jsonb_typeof(weekly_hours) = 'object')
);
insert into public.chris_inbox_preferences (id) values (1);

alter table public.chris_inbox_replies enable row level security;
alter table public.chris_inbox_live_messages enable row level security;
alter table public.chris_inbox_appointments enable row level security;
alter table public.chris_inbox_preferences enable row level security;
revoke all on public.chris_inbox_replies, public.chris_inbox_live_messages, public.chris_inbox_appointments, public.chris_inbox_preferences
  from public, anon, authenticated, service_role;
grant select, insert on public.chris_inbox_replies to authenticated;
grant update (accepted_at, resend_id) on public.chris_inbox_replies to authenticated;
grant select on public.chris_inbox_live_messages to authenticated;
grant select, insert on public.chris_inbox_appointments to authenticated;
grant update (title, contact_email, starts_at, ends_at, meeting_url, notes, status) on public.chris_inbox_appointments to authenticated;
grant select on public.chris_inbox_preferences to authenticated;
grant update (timezone, duration_minutes, booking_enabled, weekly_hours, public_context) on public.chris_inbox_preferences to authenticated;
grant select on public.chris_inbox_replies, public.chris_inbox_preferences to service_role;
grant select, insert on public.chris_inbox_live_messages, public.chris_inbox_appointments to service_role;

create policy "Chris manages inbox replies" on public.chris_inbox_replies
  for all to authenticated using ((select public.is_chris_inbox_owner())) with check ((select public.is_chris_inbox_owner()));
create policy "Chris reads live inbox messages" on public.chris_inbox_live_messages
  for select to authenticated using ((select public.is_chris_inbox_owner()));
create policy "Chris manages inbox appointments" on public.chris_inbox_appointments
  for all to authenticated using ((select public.is_chris_inbox_owner())) with check ((select public.is_chris_inbox_owner()));
create policy "Chris manages inbox preferences" on public.chris_inbox_preferences
  for all to authenticated using ((select public.is_chris_inbox_owner())) with check ((select public.is_chris_inbox_owner()));

create table public.chris_public_chat_limits (
  bucket text primary key check (bucket ~ '^[a-f0-9]{64}$'),
  attempts integer not null default 1,
  created_at timestamptz not null default now()
);
create index chris_public_chat_limits_created_idx on public.chris_public_chat_limits (created_at);
alter table public.chris_public_chat_limits enable row level security;
revoke all on public.chris_public_chat_limits from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.chris_public_chat_limits to service_role;

create function public.claim_chris_chat_rate(request_bucket text, max_attempts integer) returns boolean
  language plpgsql security invoker set search_path = ''
as $$
declare allowed boolean;
begin
  delete from public.chris_public_chat_limits where created_at < now() - interval '1 day';
  insert into public.chris_public_chat_limits (bucket) values (request_bucket)
  on conflict (bucket) do update set attempts = chris_public_chat_limits.attempts + 1
  where chris_public_chat_limits.attempts < max_attempts
  returning true into allowed;
  return coalesce(allowed, false);
end;
$$;
revoke all on function public.claim_chris_chat_rate(text, integer) from public, anon, authenticated;
grant execute on function public.claim_chris_chat_rate(text, integer) to service_role;

create function public.post_chris_live_message(
  session_id uuid, session_hash text, message_id uuid, visitor_message text
) returns boolean
  language plpgsql security invoker set search_path = ''
as $$
declare conversation uuid;
begin
  select id into conversation from public.website_questions
    where id = session_id and visitor_hash = session_hash and request_kind = 'live' and inbox_status <> 'closed'
    for update;
  if not found then return false; end if;
  insert into public.chris_inbox_live_messages (id, question_id, message)
  values (message_id, conversation, visitor_message)
  on conflict (id) do nothing;
  if found then update public.website_questions set inbox_status = 'waiting' where id = conversation; end if;
  return exists (
    select 1 from public.chris_inbox_live_messages
    where id = message_id and question_id = conversation and message = visitor_message
  );
end;
$$;
revoke all on function public.post_chris_live_message(uuid, text, uuid, text) from public, anon, authenticated;
grant execute on function public.post_chris_live_message(uuid, text, uuid, text) to service_role;

create function public.book_chris_appointment(
  booking_id uuid, guest_email text, guest_note text, start_time timestamptz, request_bucket text
) returns timestamptz
  language plpgsql security invoker set search_path = ''
as $$
declare
  prefs public.chris_inbox_preferences%rowtype;
  chosen timestamp;
  hours jsonb;
  booked_end timestamptz;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('chris-booking:' || booking_id::text, 0));
  select ends_at into booked_end from public.chris_inbox_appointments
    where id = booking_id and contact_email = guest_email and starts_at = start_time;
  if found then return booked_end; end if;

  select * into prefs from public.chris_inbox_preferences where id = 1;
  chosen := start_time at time zone prefs.timezone;
  hours := prefs.weekly_hours -> extract(dow from chosen)::integer::text;
  booked_end := start_time + make_interval(mins => prefs.duration_minutes);
  if not prefs.booking_enabled or hours is null or start_time < now() + interval '24 hours'
      or start_time > now() + interval '14 days'
      or chosen::time < (hours->>0)::time
      or (booked_end at time zone prefs.timezone)::date <> chosen::date
      or (booked_end at time zone prefs.timezone)::time > (hours->>1)::time
      or mod(extract(epoch from chosen::time - (hours->>0)::time)::integer, prefs.duration_minutes * 60) <> 0 then
    return null;
  end if;
  begin
    insert into public.website_questions (id, email, question, rate_bucket, request_kind)
    values (booking_id, guest_email, guest_note, request_bucket, 'meeting');
    insert into public.chris_inbox_appointments (id, question_id, title, contact_email, starts_at, ends_at, notes)
    values (booking_id, booking_id, 'Website appointment', guest_email, start_time, booked_end, guest_note);
  exception when exclusion_violation or unique_violation then
    return null;
  end;
  return booked_end;
end;
$$;
revoke all on function public.book_chris_appointment(uuid, text, text, timestamptz, text) from public, anon, authenticated;
grant execute on function public.book_chris_appointment(uuid, text, text, timestamptz, text) to service_role;

commit;

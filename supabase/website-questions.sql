begin;

create table public.website_questions (
  id uuid primary key,
  email text not null check (
    char_length(email) between 3 and 254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ),
  question text not null check (char_length(btrim(question)) between 3 and 1200),
  rate_bucket text not null check (rate_bucket ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now()
);
create index website_questions_recency_idx on public.website_questions (created_at desc, id desc);
create index website_questions_rate_idx on public.website_questions (rate_bucket, created_at desc);

alter table public.website_questions enable row level security;
revoke all on public.website_questions from public, anon, authenticated, service_role;
grant select (id, email, question, created_at) on public.website_questions to authenticated;
grant select, insert on public.website_questions to service_role;

create policy "Chris reads website questions after password sign-in"
  on public.website_questions for select to authenticated
  using (
    (select auth.jwt() ->> 'email') = 'thehomebuyerscompany@gmail.com'
    and (select auth.jwt() -> 'app_metadata' ->> 'planning_owner') = 'true'
    and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"password"}]'::jsonb
  );

create function public.submit_website_question(
  question_id uuid, reply_email text, message text, request_bucket text
) returns text
  language plpgsql security invoker set search_path = ''
as $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('website-questions:' || request_bucket, 0));

  if not exists (select 1 from public.website_questions where id = question_id) then
    if (select count(*) from public.website_questions
        where rate_bucket = request_bucket and created_at >= now() - interval '1 hour') >= 5 then
      return 'limited';
    end if;

    insert into public.website_questions (id, email, question, rate_bucket)
    values (question_id, reply_email, message, request_bucket)
    on conflict (id) do nothing;
  end if;

  if exists (
    select 1 from public.website_questions
    where id = question_id and email = reply_email and question = message
  ) then
    return 'saved';
  end if;
  return 'conflict';
end;
$function$;

revoke all on function public.submit_website_question(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_website_question(uuid, text, text, text) to service_role;

commit;

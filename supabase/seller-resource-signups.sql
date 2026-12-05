begin;

create table if not exists public.seller_resource_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (char_length(email) between 3 and 254),
  consent_version text not null,
  created_at timestamptz not null default now(),
  rate_bucket text not null,
  last_attempt_at timestamptz,
  sent_at timestamptz,
  resend_id text
);

create index if not exists seller_resource_signups_rate_bucket_idx
  on public.seller_resource_signups (rate_bucket);

alter table public.seller_resource_signups enable row level security;
revoke all on public.seller_resource_signups from public, anon, authenticated;
grant select, insert, update on public.seller_resource_signups to service_role;

create or replace function public.register_seller_resource_signup(
  signup_email text, signup_consent text, signup_bucket text
)
returns table (signup_id uuid, state text)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  signup public.seller_resource_signups%rowtype;
begin
  -- Serialize submissions for the same address and new addresses within the same daily bucket.
  perform pg_catalog.pg_advisory_xact_lock(701, pg_catalog.hashtext(signup_email));
  select s.* into signup from public.seller_resource_signups s where s.email = signup_email;

  if not found then
    perform pg_catalog.pg_advisory_xact_lock(702, pg_catalog.hashtext(signup_bucket));
    if (select count(*) from public.seller_resource_signups s where s.rate_bucket = signup_bucket) >= 8 then
      return query select null::uuid, 'limited'::text;
      return;
    end if;
    insert into public.seller_resource_signups (email, consent_version, rate_bucket)
    values (signup_email, signup_consent, signup_bucket)
    returning * into signup;
  end if;

  if signup.sent_at is not null then
    return query select signup.id, 'sent'::text;
  elsif signup.last_attempt_at > now() - interval '45 seconds' then
    return query select signup.id, 'pending'::text;
  else
    update public.seller_resource_signups
    set last_attempt_at = now()
    where id = signup.id;
    return query select signup.id, 'send'::text;
  end if;
end;
$$;

revoke all on function public.register_seller_resource_signup(text, text, text) from public, anon, authenticated;
grant execute on function public.register_seller_resource_signup(text, text, text) to service_role;

commit;

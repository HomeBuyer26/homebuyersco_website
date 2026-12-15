begin;

alter table public.planning_facebook_leads
  add column ai_input text check (char_length(ai_input) <= 2300);

comment on column public.planning_facebook_leads.ai_input is
  'Pending enrichment input from the webhook with directly identified contact details removed. Cleared when enrichment is saved.';

create index planning_facebook_enrichment_pending_idx
  on public.planning_facebook_leads (ai_attempted_at asc nulls first, id)
  where ai_input is not null and ai_enriched_at is null;

-- The queue reads only the text prepared for OpenAI and the existing claim fields.
grant select (ai_input), update (ai_input)
  on public.planning_facebook_leads to service_role;

commit;

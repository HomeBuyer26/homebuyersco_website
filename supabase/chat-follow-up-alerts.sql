begin;

alter table public.website_questions
  drop constraint website_questions_request_kind_check,
  add constraint website_questions_request_kind_check
    check (request_kind in ('question', 'live', 'meeting', 'follow_up')),
  add column owner_alert_id text check (char_length(owner_alert_id) between 1 and 200);

grant select (owner_alert_id) on public.website_questions to authenticated;
grant update (owner_alert_id) on public.website_questions to service_role;

commit;

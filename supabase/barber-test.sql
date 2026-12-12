-- Test only. Run as database owner. No access to bookings.
create table if not exists public.barber_test_dispatch (
 event_id text primary key,
 state text not null default 'claimed',
 created_at timestamptz not null default now()
);
alter table public.barber_test_dispatch enable row level security;
revoke all on public.barber_test_dispatch from anon, authenticated, public;
grant select,insert,update on public.barber_test_dispatch to service_role;
-- Deploy barber-test with index.js as entrypoint. Use Supabase Cron every minute.
-- Send x-cron-secret from Vault and the function's JWT authorization.
-- No customer data in the request. Keep WA_TEST_SEND unset during preview.
-- hello_world is a connectivity test only. For actual reminder copy, approve
-- a pt_BR utility template: "BARBER CLUB: faltam {{1}} para seu atendimento
-- em {{2}}. Se precisar remarcar, fale com a equipe."
-- Stop the cron after the test. Never commit tokens or phone numbers.
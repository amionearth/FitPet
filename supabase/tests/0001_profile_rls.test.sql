begin;
select plan(12);

insert into auth.users(id, email, aud, role, created_at, updated_at)
values
  ('10000000-0000-0000-0000-000000000001', 'owner@example.test', 'authenticated', 'authenticated', now(), now()),
  ('10000000-0000-0000-0000-000000000002', 'other@example.test', 'authenticated', 'authenticated', now(), now())
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is((select count(*)::integer from public.profiles), 1, 'authenticated user sees only own profile');
select lives_ok($$update public.profiles set display_name = 'Owner' where id = '10000000-0000-0000-0000-000000000001'$$, 'owner can update own profile');
select is((select display_name from public.profiles where id = '10000000-0000-0000-0000-000000000001'), 'Owner', 'own profile update is visible');
select throws_ok($$insert into public.profiles(id, display_name) values ('10000000-0000-0000-0000-000000000002', 'Imposter')$$, '42501', null, 'owner cannot insert another user profile');
select throws_ok($$delete from public.profiles where id = '10000000-0000-0000-0000-000000000001'$$, '42501', null, 'clients cannot delete profiles directly');
select lives_ok($$select public.import_guest_snapshot('20000000-0000-0000-0000-000000000001', '{"profile":{"displayName":"Owner"},"activities":[]}'::jsonb)$$, 'authenticated owner can import a snapshot through the RPC');
select is((select public.import_guest_snapshot('20000000-0000-0000-0000-000000000001', '{"profile":{"displayName":"Owner"},"activities":[]}'::jsonb)), 'already_imported', 'snapshot migration is idempotent');
select is((select count(*)::integer from public.guest_import_snapshots), 1, 'owner sees only own guest snapshot');
select throws_ok($$update public.guest_import_snapshots set payload = '{}'::jsonb$$, '42501', null, 'guest snapshots are immutable to clients');
select throws_ok($$select public.import_guest_snapshot('20000000-0000-0000-0000-000000000002', null)$$, '22023', null, 'invalid snapshots are rejected');

reset role;
set local role anon;
select throws_ok($$select count(*) from public.profiles$$, '42501', null, 'anonymous users cannot read profiles');
select throws_ok($$select public.import_guest_snapshot('20000000-0000-0000-0000-000000000003', '{}'::jsonb)$$, '42501', null, 'anonymous users cannot import guest data');
reset role;

select * from finish();
rollback;

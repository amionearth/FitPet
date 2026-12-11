begin;
select plan(17);

insert into auth.users(id,email,aud,role,created_at,updated_at)
values
  ('30000000-0000-0000-0000-000000000001','progression-owner@example.test','authenticated','authenticated',now(),now()),
  ('30000000-0000-0000-0000-000000000002','progression-other@example.test','authenticated','authenticated',now(),now())
on conflict(id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claim.role','authenticated',true);

select is((select count(*)::integer from public.profiles),1,'owner sees only their profile');
select throws_ok($$update public.profiles set coins=999999$$,'42501',null,'client cannot write the cloud wallet');
select is((public.create_starter_pet('40000000-0000-0000-0000-000000000001','Pip','fox')->>'status'),'created','server creates a starter pet');
select is((select count(*)::integer from public.player_pets),1,'owner can read the new pet');
select is((public.create_starter_pet('40000000-0000-0000-0000-000000000002','Other name','bear')->>'status'),'already_created','starter creation cannot replace an existing pet');
select is((select species from public.player_pets where is_active),'fox'::text,'retry preserves the original species');

select is((public.award_activity('50000000-0000-0000-0000-000000000001',(select id from public.player_pets where is_active),'pushup',10,600,'manual')->>'session_xp')::integer,15,'server computes session XP from its exercise rules');
select is((select growth_xp from public.progression_awards),'16'::integer,'server applies duration bonus and rounding');
select is((public.award_activity('50000000-0000-0000-0000-000000000001',(select id from public.player_pets where is_active),'pushup',10,600,'manual')->>'status'),'already_awarded'::text,'retries return the existing award');
select is((select count(*)::integer from public.activity_sessions),1,'retry does not create a duplicate activity');
select is((select count(*)::integer from public.progression_awards),1,'retry does not duplicate XP or coins');
select is((select trust_level from public.activity_sessions limit 1),'client_reported'::text,'device reports are not represented as verified');

select is((public.award_activity('50000000-0000-0000-0000-000000000002',(select id from public.player_pets where is_active),'squat',20,600,'manual')->>'challenge_coins')::integer,25,'server grants the daily challenge reward once');
select is((select coins from public.profiles),'28'::integer,'wallet reflects server calculated activity and challenge rewards');
select is((public.purchase_cosmetic('60000000-0000-0000-0000-000000000001','mint-coat')->>'status'),'insufficient_coins'::text,'purchase refuses an unaffordable item without changing coins');

select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-000000000002',true);
select is((select count(*)::integer from public.player_pets),0,'other user cannot see the owner pet');

reset role;
set local role anon;
select throws_ok($$select public.create_starter_pet('40000000-0000-0000-0000-000000000003','Nope','dog')$$,'42501',null,'anonymous callers cannot create pets');
reset role;

select * from finish();
rollback;

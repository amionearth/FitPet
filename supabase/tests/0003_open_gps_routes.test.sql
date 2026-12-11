begin;
select plan(12);

insert into auth.users(id,email,aud,role,created_at,updated_at)
values
  ('70000000-0000-0000-0000-000000000001','gps-owner@example.test','authenticated','authenticated',now(),now()),
  ('70000000-0000-0000-0000-000000000002','gps-other@example.test','authenticated','authenticated',now(),now())
on conflict(id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claim.role','authenticated',true);
select public.create_starter_pet('71000000-0000-0000-0000-000000000001','Pip','fox');

select is((public.record_gps_activity(
  '72000000-0000-0000-0000-000000000001',
  (select id from public.player_pets where is_active),
  'walk',0.05559754,60,
  '[{"latitude":0,"longitude":0,"accuracy":5,"timestamp":1000},{"latitude":0.0005,"longitude":0,"accuracy":5,"timestamp":61000}]'::jsonb
)->>'status'),'awarded'::text,'valid GPS route is awarded');
select is((select source from public.activity_sessions where source='gps'),'gps'::text,'saved activity is identified as GPS');
select is((select jsonb_array_length(route) from public.activity_sessions where source='gps'),2,'route points are saved on the activity');
select is((select amount from public.activity_sessions where source='gps'),0.05559754::numeric,'saved distance is the server-calculated Haversine distance');
select ok((select average_speed_kmh>0 and max_speed_kmh>0 and pace_seconds_per_km>0 from public.activity_sessions where source='gps'),'route metrics are stored');
select is((public.record_gps_activity(
  '72000000-0000-0000-0000-000000000001',
  (select id from public.player_pets where is_active),
  'walk',0.05559754,60,
  '[{"latitude":0,"longitude":0,"accuracy":5,"timestamp":1000},{"latitude":0.0005,"longitude":0,"accuracy":5,"timestamp":61000}]'::jsonb
)->>'status'),'already_awarded'::text,'route retries reuse the original server award');
select is((public.record_gps_activity(
  '72000000-0000-0000-0000-000000000001',
  (select id from public.player_pets where is_active),
  'walk',0.05559754,60,
  '[{"latitude":0,"longitude":0,"accuracy":5,"timestamp":1000},{"latitude":0.0005,"longitude":0,"accuracy":5,"timestamp":61000}]'::jsonb
)->>'trust_level'),'client_reported'::text,'route retry keeps the response trust metadata');
select is((select count(*)::integer from public.activity_sessions where source='gps'),1,'retry does not create another GPS activity');
select throws_ok($$select public.record_gps_activity('72000000-0000-0000-0000-000000000002',(select id from public.player_pets where is_active),'walk',1,60,'[{"latitude":300,"longitude":0,"accuracy":5,"timestamp":1000},{"latitude":300.001,"longitude":0,"accuracy":5,"timestamp":61000}]'::jsonb)$$,'22023',null,'invalid GPS coordinates are rejected');
select throws_ok($$select public.award_activity('72000000-0000-0000-0000-000000000003',(select id from public.player_pets where is_active),'run',1,600,'gps')$$,'22023',null,'direct GPS awards without routes are rejected');

select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-000000000002',true);
select is((select count(*)::integer from public.activity_sessions where source='gps'),0,'another user cannot see the saved route');
reset role;
set local role anon;
select throws_ok($$select public.record_gps_activity('72000000-0000-0000-0000-000000000004',null,'walk',1,60,'[]'::jsonb)$$,'42501',null,'anonymous users cannot save GPS routes');
reset role;

select * from finish();
rollback;


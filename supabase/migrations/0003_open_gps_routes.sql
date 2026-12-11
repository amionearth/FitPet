-- Persist only real device routes. GPS activities are created and rewarded in
-- one server transaction, and the server checks the route against its distance.
alter table public.activity_sessions
  alter column amount type numeric(14,8) using amount::numeric(14,8),
  add column if not exists route jsonb not null default '[]'::jsonb,
  add column if not exists average_speed_kmh numeric(7,2),
  add column if not exists max_speed_kmh numeric(7,2),
  add column if not exists pace_seconds_per_km numeric(10,2),
  add column if not exists average_gps_accuracy_m numeric(7,2);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'activity_sessions_route_array_check') then
    alter table public.activity_sessions add constraint activity_sessions_route_array_check
      check (jsonb_typeof(route) = 'array' and jsonb_array_length(route) <= 7200);
  end if;
end $$;

create table if not exists public.gps_activity_requests (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  client_request_id uuid not null,
  activity_id uuid references public.activity_sessions(id) on delete cascade,
  exercise_id text not null check (exercise_id in ('walk','run','cycle')),
  amount numeric not null check (amount > 0),
  duration_seconds integer not null check (duration_seconds between 1 and 7200),
  route jsonb not null check (jsonb_typeof(route) = 'array'),
  award_result jsonb,
  created_at timestamptz not null default now(),
  primary key (owner_id, client_request_id)
);
alter table public.gps_activity_requests enable row level security;
revoke all on public.gps_activity_requests from public, anon, authenticated;

-- Keep the normal workout RPC, but make GPS use the route-validating RPC below.
alter function public.award_activity(uuid,uuid,text,numeric,integer,text,numeric)
  rename to award_activity_internal;
revoke all on function public.award_activity_internal(uuid,uuid,text,numeric,integer,text,numeric) from public, anon, authenticated;

create function public.award_activity(
  p_client_request_id uuid,
  p_pet_id uuid,
  p_exercise_id text,
  p_amount numeric,
  p_duration_seconds integer,
  p_source text,
  p_weight_kg numeric default null
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_source = 'gps' then
    raise exception 'GPS awards require a recorded route' using errcode='22023';
  end if;
  return public.award_activity_internal(p_client_request_id,p_pet_id,p_exercise_id,p_amount,p_duration_seconds,p_source,p_weight_kg);
end;
$$;
revoke all on function public.award_activity(uuid,uuid,text,numeric,integer,text,numeric) from public, anon;
grant execute on function public.award_activity(uuid,uuid,text,numeric,integer,text,numeric) to authenticated;

create function public.record_gps_activity(
  p_client_request_id uuid,
  p_pet_id uuid,
  p_exercise_id text,
  p_amount numeric,
  p_duration_seconds integer,
  p_route jsonb
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  current_user_id uuid := auth.uid();
  request_row public.gps_activity_requests%rowtype;
  route_point jsonb;
  point_count integer;
  latitude double precision;
  longitude double precision;
  accuracy double precision;
  timestamp_ms double precision;
  previous_latitude double precision;
  previous_longitude double precision;
  previous_timestamp_ms double precision;
  delta_latitude double precision;
  delta_longitude double precision;
  haversine_value double precision;
  segment_meters double precision;
  elapsed_seconds double precision;
  route_meters double precision := 0;
  accuracy_total double precision := 0;
  route_max_kmh double precision := 0;
  max_speed_mps double precision;
  route_km double precision;
  expected_kmh double precision;
  expected_pace double precision;
  award jsonb;
  awarded_activity_id uuid;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_client_request_id is null or p_pet_id is null or p_exercise_id not in ('walk','run','cycle')
    or p_amount is null or p_duration_seconds not between 1 and 7200 then
    raise exception 'Invalid GPS activity request' using errcode='22023';
  end if;
  if p_route is null or jsonb_typeof(p_route) <> 'array' then
    raise exception 'A GPS route is required' using errcode='22023';
  end if;
  point_count := jsonb_array_length(p_route);
  if point_count < 2 or point_count > 7200 then
    raise exception 'GPS routes must contain between 2 and 7200 points' using errcode='22023';
  end if;
  max_speed_mps := case p_exercise_id when 'walk' then 4.5 when 'run' then 12 else 28 end;

  for route_point in select value from jsonb_array_elements(p_route) loop
    if jsonb_typeof(route_point) <> 'object'
      or jsonb_typeof(route_point->'latitude') <> 'number'
      or jsonb_typeof(route_point->'longitude') <> 'number'
      or jsonb_typeof(route_point->'accuracy') <> 'number'
      or jsonb_typeof(route_point->'timestamp') <> 'number' then
      raise exception 'GPS route points have invalid fields' using errcode='22023';
    end if;
    latitude := (route_point->>'latitude')::double precision;
    longitude := (route_point->>'longitude')::double precision;
    accuracy := (route_point->>'accuracy')::double precision;
    timestamp_ms := (route_point->>'timestamp')::double precision;
    if latitude not between -90 and 90 or longitude not between -180 and 180
      or accuracy not between 0 and 35 or timestamp_ms < 0 then
      raise exception 'GPS coordinates or accuracy are outside allowed limits' using errcode='22023';
    end if;
    accuracy_total := accuracy_total + accuracy;
    if previous_timestamp_ms is not null then
      if timestamp_ms <= previous_timestamp_ms then raise exception 'GPS timestamps must increase' using errcode='22023'; end if;
      elapsed_seconds := (timestamp_ms - previous_timestamp_ms) / 1000.0;
      delta_latitude := radians(latitude - previous_latitude);
      delta_longitude := radians(longitude - previous_longitude);
      haversine_value := power(sin(delta_latitude / 2), 2)
        + cos(radians(previous_latitude)) * cos(radians(latitude)) * power(sin(delta_longitude / 2), 2);
      segment_meters := 2 * 6371000 * asin(sqrt(least(1, haversine_value)));
      if segment_meters / greatest(elapsed_seconds, 0.001) > max_speed_mps then
        raise exception 'GPS route contains an implausible speed jump' using errcode='22023';
      end if;
      route_meters := route_meters + segment_meters;
      route_max_kmh := greatest(route_max_kmh, segment_meters / greatest(elapsed_seconds, 0.001) * 3.6);
    end if;
    previous_latitude := latitude;
    previous_longitude := longitude;
    previous_timestamp_ms := timestamp_ms;
  end loop;

  if route_meters < 30 then raise exception 'Record at least 30 m of GPS movement' using errcode='22023'; end if;
  route_km := route_meters / 1000.0;
  if abs(p_amount - route_km) > greatest(0.02, route_km * 0.01) then
    raise exception 'Reported distance does not match the recorded route' using errcode='22023';
  end if;

  insert into public.gps_activity_requests(owner_id,client_request_id,exercise_id,amount,duration_seconds,route)
  values(current_user_id,p_client_request_id,p_exercise_id,p_amount,p_duration_seconds,p_route)
  on conflict(owner_id,client_request_id) do nothing;
  select * into request_row from public.gps_activity_requests
    where owner_id=current_user_id and client_request_id=p_client_request_id for update;
  if request_row.exercise_id <> p_exercise_id or request_row.amount <> p_amount
    or request_row.duration_seconds <> p_duration_seconds or request_row.route <> p_route then
    raise exception 'This request id already belongs to a different GPS activity' using errcode='22023';
  end if;
  if request_row.award_result is not null then
    return jsonb_set(request_row.award_result,'{status}',to_jsonb('already_awarded'::text),true);
  end if;

  -- The internal transaction computes all progression; its source is rewritten
  -- to GPS only after the route has passed server validation.
  award := public.award_activity_internal(gen_random_uuid(),p_pet_id,p_exercise_id,route_km,p_duration_seconds,'manual',null);
  awarded_activity_id := (award->>'activity_id')::uuid;
  expected_kmh := route_km / (p_duration_seconds / 3600.0);
  expected_pace := p_duration_seconds / route_km;
  update public.activity_sessions set source='gps', route=p_route,
    average_speed_kmh=expected_kmh, max_speed_kmh=route_max_kmh,
    pace_seconds_per_km=expected_pace, average_gps_accuracy_m=accuracy_total / point_count
  where id=awarded_activity_id and owner_id=current_user_id and source='manual';
  if not found then raise exception 'GPS activity could not be attached to its saved route' using errcode='P0002'; end if;

  award := award || jsonb_build_object('source','gps','trust_level','client_reported');
  update public.gps_activity_requests set activity_id=awarded_activity_id, award_result=award
    where owner_id=current_user_id and client_request_id=p_client_request_id;
  return award;
end;
$$;
revoke all on function public.record_gps_activity(uuid,uuid,text,numeric,integer,jsonb) from public, anon;
grant execute on function public.record_gps_activity(uuid,uuid,text,numeric,integer,jsonb) to authenticated;


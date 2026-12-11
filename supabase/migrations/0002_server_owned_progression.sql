-- Server owned account progression. Device measurements remain explicitly
-- client reported; only this transaction may change cloud XP, stats, coins,
-- streaks, challenge rewards, or cosmetic inventory.

alter table public.profiles
  add column if not exists coins integer not null default 0 check (coins >= 0),
  add column if not exists server_streak integer not null default 0 check (server_streak >= 0),
  add column if not exists server_streak_last_day date,
  add column if not exists active_pet_id uuid;

-- Replace broad row writes with profile-field-only grants. Wallet, streak,
-- and active-pet fields are changed by security-definer functions below.
revoke insert, update on public.profiles from authenticated;
grant insert (id, display_name, avatar_url, age, height_cm, weight_kg,
  fitness_goal, fitness_level, preferred_activities, daily_step_target,
  preferred_workout_days, onboarding_complete) on public.profiles to authenticated;
grant update (display_name, avatar_url, age, height_cm, weight_kg,
  fitness_goal, fitness_level, preferred_activities, daily_step_target,
  preferred_workout_days, onboarding_complete) on public.profiles to authenticated;

create table if not exists public.player_pets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  client_create_id uuid not null,
  name text not null check (char_length(name) between 1 and 24),
  species text not null check (species in ('dog','cat','fox','rabbit','bear','bird')),
  stage text not null default 'Egg' check (stage in ('Egg','Baby','Teen','Adult','Legend')),
  total_xp integer not null default 0 check (total_xp >= 0),
  growth_xp integer not null default 0 check (growth_xp >= 0),
  stats jsonb not null,
  hunger numeric(5,2) not null default 100 check (hunger between 0 and 100),
  alive boolean not null default true,
  last_active_at timestamptz not null default now(),
  critical_until timestamptz,
  died_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (owner_id, id),
  unique (owner_id, client_create_id),
  check (jsonb_typeof(stats) = 'object')
);
create unique index if not exists player_pets_one_active_per_owner
  on public.player_pets(owner_id) where is_active;
alter table public.profiles drop constraint if exists profiles_active_pet_owner_fk;
alter table public.profiles add constraint profiles_active_pet_owner_fk
  foreign key (id, active_pet_id) references public.player_pets(owner_id, id);
alter table public.player_pets enable row level security;
revoke all on public.player_pets from anon, authenticated;
grant select on public.player_pets to authenticated;
drop policy if exists player_pets_select_own on public.player_pets;
create policy player_pets_select_own on public.player_pets for select to authenticated
  using ((select auth.uid()) = owner_id);

create table if not exists public.activity_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  client_request_id uuid not null,
  pet_id uuid not null,
  exercise_id text not null,
  amount numeric(10,2) not null check (amount > 0),
  unit text not null check (unit in ('reps','seconds','km')),
  duration_seconds integer not null check (duration_seconds between 1 and 7200),
  source text not null check (source in ('camera','gps','manual')),
  weight_kg numeric(6,2),
  trust_level text not null default 'client_reported' check (trust_level = 'client_reported'),
  created_at timestamptz not null default now(),
  unique (owner_id, client_request_id),
  unique (owner_id, id),
  foreign key (owner_id, pet_id) references public.player_pets(owner_id, id)
);
create index if not exists activity_sessions_owner_recent on public.activity_sessions(owner_id, created_at desc);
alter table public.activity_sessions enable row level security;
revoke all on public.activity_sessions from anon, authenticated;
grant select on public.activity_sessions to authenticated;
drop policy if exists activity_sessions_select_own on public.activity_sessions;
create policy activity_sessions_select_own on public.activity_sessions for select to authenticated
  using ((select auth.uid()) = owner_id);

create table if not exists public.progression_awards (
  activity_id uuid primary key references public.activity_sessions(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  ruleset_version integer not null default 1 check (ruleset_version = 1),
  session_xp integer not null check (session_xp between 0 and 2000),
  growth_xp integer not null check (growth_xp >= 0),
  coins_awarded integer not null default 0 check (coins_awarded >= 0),
  challenge_coins integer not null default 0 check (challenge_coins in (0,25)),
  awarded_at timestamptz not null default now()
);
create index if not exists progression_awards_owner_recent on public.progression_awards(owner_id, awarded_at desc);
alter table public.progression_awards enable row level security;
revoke all on public.progression_awards from anon, authenticated;
grant select on public.progression_awards to authenticated;
drop policy if exists progression_awards_select_own on public.progression_awards;
create policy progression_awards_select_own on public.progression_awards for select to authenticated
  using ((select auth.uid()) = owner_id);

create table if not exists public.server_daily_challenges (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  challenge_day date not null,
  exercise_id text not null,
  title text not null,
  target numeric(10,2) not null check (target > 0),
  progress numeric(10,2) not null default 0 check (progress >= 0),
  reward_coins integer not null default 25 check (reward_coins = 25),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(owner_id, challenge_day)
);
alter table public.server_daily_challenges enable row level security;
revoke all on public.server_daily_challenges from anon, authenticated;
grant select on public.server_daily_challenges to authenticated;
drop policy if exists server_daily_challenges_select_own on public.server_daily_challenges;
create policy server_daily_challenges_select_own on public.server_daily_challenges for select to authenticated
  using ((select auth.uid()) = owner_id);

create table if not exists public.cosmetic_catalog (
  item_id text primary key,
  name text not null,
  item_type text not null check (item_type in ('color','background','trail','accessory')),
  price integer not null check (price >= 0),
  enabled boolean not null default true
);
insert into public.cosmetic_catalog(item_id,name,item_type,price) values
  ('mint-coat','Mint coat','color',50),
  ('sunset-coat','Sunset coat','color',80),
  ('violet-coat','Violet coat','color',120),
  ('sunset-sky','Sunset scene','background',80),
  ('forest-home','Forest home','background',120),
  ('star-trail','Stardust trail','trail',150),
  ('leaf-pin','Leaf pin','accessory',100),
  ('comet-crown','Comet crown','accessory',180)
on conflict (item_id) do update set name=excluded.name,item_type=excluded.item_type,price=excluded.price,enabled=true;
alter table public.cosmetic_catalog enable row level security;
grant select on public.cosmetic_catalog to anon, authenticated;
drop policy if exists cosmetic_catalog_read_enabled on public.cosmetic_catalog;
create policy cosmetic_catalog_read_enabled on public.cosmetic_catalog for select to anon, authenticated using (enabled);

create table if not exists public.cosmetic_inventory (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  item_id text not null references public.cosmetic_catalog(item_id),
  purchased_at timestamptz not null default now(),
  primary key(owner_id,item_id)
);
alter table public.cosmetic_inventory enable row level security;
revoke all on public.cosmetic_inventory from anon, authenticated;
grant select on public.cosmetic_inventory to authenticated;
drop policy if exists cosmetic_inventory_select_own on public.cosmetic_inventory;
create policy cosmetic_inventory_select_own on public.cosmetic_inventory for select to authenticated
  using ((select auth.uid()) = owner_id);

create table if not exists public.cosmetic_purchases (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  client_request_id uuid not null,
  item_id text not null references public.cosmetic_catalog(item_id),
  price_paid integer not null check (price_paid >= 0),
  purchased_at timestamptz not null default now(),
  unique(owner_id,client_request_id),
  unique(owner_id,item_id)
);
alter table public.cosmetic_purchases enable row level security;
revoke all on public.cosmetic_purchases from anon, authenticated;
grant select on public.cosmetic_purchases to authenticated;
drop policy if exists cosmetic_purchases_select_own on public.cosmetic_purchases;
create policy cosmetic_purchases_select_own on public.cosmetic_purchases for select to authenticated
  using ((select auth.uid()) = owner_id);

create or replace function public.create_starter_pet(p_client_create_id uuid, p_name text, p_species text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  current_user_id uuid := auth.uid();
  current_pet public.player_pets%rowtype;
  new_pet public.player_pets%rowtype;
  starter_stats jsonb;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_client_create_id is null or p_name is null or char_length(trim(p_name)) not between 1 and 24
    or p_species not in ('dog','cat','fox','rabbit','bear','bird') then
    raise exception 'Invalid starter pet' using errcode='22023';
  end if;
  perform 1 from public.profiles where id=current_user_id for update;
  if not found then raise exception 'Profile not found' using errcode='P0002'; end if;
  select * into current_pet from public.player_pets where owner_id=current_user_id and is_active for update;
  if found then
    update public.profiles set active_pet_id=current_pet.id where id=current_user_id;
    return jsonb_build_object('status','already_created','pet',to_jsonb(current_pet));
  end if;
  starter_stats := case p_species
    when 'dog' then '{"strength":15,"speed":10,"stamina":15,"defense":15,"agility":10,"health":10}'::jsonb
    when 'cat' then '{"strength":10,"speed":20,"stamina":10,"defense":10,"agility":25,"health":10}'::jsonb
    when 'fox' then '{"strength":10,"speed":25,"stamina":10,"defense":10,"agility":20,"health":10}'::jsonb
    when 'rabbit' then '{"strength":10,"speed":20,"stamina":20,"defense":10,"agility":20,"health":10}'::jsonb
    when 'bear' then '{"strength":20,"speed":10,"stamina":10,"defense":25,"agility":10,"health":10}'::jsonb
    else '{"strength":10,"speed":10,"stamina":20,"defense":10,"agility":25,"health":10}'::jsonb
  end;
  insert into public.player_pets(owner_id,client_create_id,name,species,stats)
  values(current_user_id,p_client_create_id,trim(p_name),p_species,starter_stats)
  returning * into new_pet;
  update public.profiles set active_pet_id=new_pet.id where id=current_user_id;
  return jsonb_build_object('status','created','pet',to_jsonb(new_pet));
end;
$$;
revoke all on function public.create_starter_pet(uuid,text,text) from public,anon;
grant execute on function public.create_starter_pet(uuid,text,text) to authenticated;

create or replace function public.award_activity(
  p_client_request_id uuid,
  p_pet_id uuid,
  p_exercise_id text,
  p_amount numeric,
  p_duration_seconds integer,
  p_source text,
  p_weight_kg numeric default null
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  current_user_id uuid := auth.uid();
  today_utc date := (now() at time zone 'UTC')::date;
  account public.profiles%rowtype;
  companion public.player_pets%rowtype;
  session_row public.activity_sessions%rowtype;
  existing_award public.progression_awards%rowtype;
  daily_challenge public.server_daily_challenges%rowtype;
  unit_name text;
  hardness numeric;
  feed_weights jsonb;
  is_weighted boolean := false;
  form_factor numeric := 1;
  load_factor numeric := 1;
  suspicious_jump numeric := 1;
  work_amount numeric;
  session_value numeric;
  raw_growth numeric;
  duration_bonus numeric;
  streak_bonus numeric;
  growth_value integer;
  daily_growth integer;
  coins_value integer;
  challenge_coins integer := 0;
  new_streak integer;
  next_total_xp integer;
  next_stage text;
  next_stats jsonb;
  challenge_progress numeric;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_client_request_id is null or p_pet_id is null or p_exercise_id is null or p_amount is null
    or p_duration_seconds is null or p_source is null or p_source not in ('camera','gps','manual') then
    raise exception 'Invalid activity request' using errcode='22023';
  end if;

  -- One account lock serializes daily caps, streaks, challenge progress, and wallet awards.
  select * into account from public.profiles where id=current_user_id for update;
  if not found then raise exception 'Profile not found' using errcode='P0002'; end if;
  select * into companion from public.player_pets
    where id=p_pet_id and owner_id=current_user_id and is_active for update;
  if not found then raise exception 'Active pet not found' using errcode='42501'; end if;

  select * into session_row from public.activity_sessions
    where owner_id=current_user_id and client_request_id=p_client_request_id;
  if found then
    select * into existing_award from public.progression_awards where activity_id=session_row.id;
    return jsonb_build_object('status','already_awarded','activity_id',session_row.id,
      'session_xp',existing_award.session_xp,'growth_xp',existing_award.growth_xp,
      'coins_awarded',existing_award.coins_awarded,'coins_balance',account.coins,
      'streak',account.server_streak,'pet',to_jsonb(companion));
  end if;

  if p_amount <= 0 or p_duration_seconds not between 1 and 7200 then
    raise exception 'Amount and duration are outside allowed limits' using errcode='22023';
  end if;
  case p_exercise_id
    when 'pushup' then unit_name:='reps'; hardness:=1.5; feed_weights:='{"strength":1}'::jsonb;
    when 'squat' then unit_name:='reps'; hardness:=1.2; feed_weights:='{"strength":0.6,"stamina":0.4}'::jsonb;
    when 'burpee' then unit_name:='reps'; hardness:=2.5; feed_weights:='{"strength":0.5,"stamina":0.5}'::jsonb;
    when 'pullup' then unit_name:='reps'; hardness:=3; feed_weights:='{"strength":1}'::jsonb;
    when 'plank' then unit_name:='seconds'; hardness:=1.3; feed_weights:='{"defense":1}'::jsonb;
    when 'lunge' then unit_name:='reps'; hardness:=1.3; feed_weights:='{"strength":0.5,"agility":0.5}'::jsonb;
    when 'curl' then unit_name:='reps'; hardness:=1.4; feed_weights:='{"strength":1}'::jsonb; is_weighted:=true;
    when 'shoulder_press' then unit_name:='reps'; hardness:=1.8; feed_weights:='{"strength":0.6,"defense":0.4}'::jsonb; is_weighted:=true;
    when 'lateral_raise' then unit_name:='reps'; hardness:=1.3; feed_weights:='{"agility":0.5,"defense":0.5}'::jsonb; is_weighted:=true;
    when 'triceps_ext' then unit_name:='reps'; hardness:=1.4; feed_weights:='{"strength":1}'::jsonb; is_weighted:=true;
    when 'rdl' then unit_name:='reps'; hardness:=2.5; feed_weights:='{"strength":0.6,"defense":0.4}'::jsonb; is_weighted:=true;
    when 'bench' then unit_name:='reps'; hardness:=2.2; feed_weights:='{"strength":1}'::jsonb; is_weighted:=true;
    when 'run' then unit_name:='km'; hardness:=2; feed_weights:='{"speed":0.6,"stamina":0.4}'::jsonb;
    when 'cycle' then unit_name:='km'; hardness:=1.2; feed_weights:='{"stamina":1}'::jsonb;
    when 'walk' then unit_name:='km'; hardness:=0.5; feed_weights:='{"health":1}'::jsonb;
    else raise exception 'Unsupported exercise' using errcode='22023';
  end case;
  if p_amount > case unit_name when 'reps' then 500 when 'seconds' then 7200 else 100 end then
    raise exception 'Activity amount is outside allowed limits' using errcode='22023';
  end if;
  if is_weighted and (p_weight_kg is null or p_weight_kg <= 0 or p_weight_kg > 250) then
    raise exception 'A valid lift weight is required' using errcode='22023';
  end if;
  if not is_weighted and p_weight_kg is not null then raise exception 'This exercise does not use weight' using errcode='22023'; end if;
  if (select count(*) from public.activity_sessions where owner_id=current_user_id and created_at>now()-interval '1 hour')>=12
    or (select count(*) from public.activity_sessions where owner_id=current_user_id and (created_at at time zone 'UTC')::date=today_utc)>=30 then
    raise exception 'Activity logging limit reached. Try again later.' using errcode='P0001';
  end if;

  if p_source='camera' then form_factor:=0.85; end if;
  if is_weighted then
    load_factor:=least(3.5,1+(p_weight_kg/greatest(1,coalesce(account.weight_kg,65))));
    select max(weight_kg) into work_amount from public.activity_sessions
      where owner_id=current_user_id and exercise_id=p_exercise_id and weight_kg is not null;
    if work_amount is not null and p_weight_kg > work_amount*1.5 then suspicious_jump:=0.5; end if;
  end if;
  work_amount := case unit_name when 'km' then p_amount*20 when 'seconds' then p_amount/3 else p_amount end;
  session_value:=least(2000,greatest(0,work_amount*hardness*form_factor*load_factor*suspicious_jump));
  duration_bonus:=least((p_duration_seconds::numeric/3600)*0.2,0.3);
  streak_bonus:=least(account.server_streak*0.05,0.5);
  raw_growth:=round(session_value,0)*(1+duration_bonus+streak_bonus);
  select coalesce(sum(growth_xp),0)::integer into daily_growth from public.progression_awards
    where owner_id=current_user_id and (awarded_at at time zone 'UTC')::date=today_utc;
  growth_value:=round(least(raw_growth,greatest(0,1000-daily_growth))+greatest(0,raw_growth-greatest(0,1000-daily_growth))*0.5)::integer;

  insert into public.activity_sessions(owner_id,client_request_id,pet_id,exercise_id,amount,unit,duration_seconds,source,weight_kg)
  values(current_user_id,p_client_request_id,p_pet_id,p_exercise_id,p_amount,unit_name,p_duration_seconds,p_source,p_weight_kg)
  returning * into session_row;

  -- Server creates the daily challenge and grants its reward at most once.
  insert into public.server_daily_challenges(owner_id,challenge_day,exercise_id,title,target)
  values(current_user_id,today_utc,'squat','Complete 20 squats today',20)
  on conflict(owner_id,challenge_day) do nothing;
  select * into daily_challenge from public.server_daily_challenges
    where owner_id=current_user_id and challenge_day=today_utc for update;
  if daily_challenge.exercise_id=p_exercise_id and daily_challenge.completed_at is null then
    challenge_progress:=least(daily_challenge.target,daily_challenge.progress+p_amount);
    if challenge_progress >= daily_challenge.target then
      challenge_coins:=daily_challenge.reward_coins;
      update public.server_daily_challenges set progress=challenge_progress,completed_at=now() where id=daily_challenge.id;
    else
      update public.server_daily_challenges set progress=challenge_progress where id=daily_challenge.id;
    end if;
    daily_challenge.progress:=challenge_progress;
    if challenge_coins>0 then daily_challenge.completed_at:=now(); end if;
  end if;

  coins_value:=floor(growth_value/10.0)::integer+challenge_coins;
  next_total_xp:=companion.total_xp+growth_value;
  next_stage:=case when next_total_xp>=8000 then 'Legend' when next_total_xp>=2000 then 'Adult'
    when next_total_xp>=500 then 'Teen' when next_total_xp>=1 then 'Baby' else 'Egg' end;
  next_stats:=companion.stats||jsonb_build_object(
    'strength',least(100,coalesce((companion.stats->>'strength')::numeric,0)+growth_value*0.1*coalesce((feed_weights->>'strength')::numeric,0)),
    'speed',least(100,coalesce((companion.stats->>'speed')::numeric,0)+growth_value*0.1*coalesce((feed_weights->>'speed')::numeric,0)),
    'stamina',least(100,coalesce((companion.stats->>'stamina')::numeric,0)+growth_value*0.1*coalesce((feed_weights->>'stamina')::numeric,0)),
    'defense',least(100,coalesce((companion.stats->>'defense')::numeric,0)+growth_value*0.1*coalesce((feed_weights->>'defense')::numeric,0)),
    'agility',least(100,coalesce((companion.stats->>'agility')::numeric,0)+growth_value*0.1*coalesce((feed_weights->>'agility')::numeric,0)),
    'health',least(100,coalesce((companion.stats->>'health')::numeric,0)+growth_value*0.1*coalesce((feed_weights->>'health')::numeric,0))
  );
  update public.player_pets set total_xp=next_total_xp,growth_xp=growth_xp+growth_value,
    stage=next_stage,stats=next_stats,hunger=least(100,hunger+growth_value*0.5),
    last_active_at=now(),alive=true,critical_until=null,died_at=null
  where id=companion.id returning * into companion;

  new_streak:=case when account.server_streak_last_day=today_utc then account.server_streak
    when account.server_streak_last_day=today_utc-1 then account.server_streak+1 else 1 end;
  insert into public.progression_awards(activity_id,owner_id,session_xp,growth_xp,coins_awarded,challenge_coins)
    values(session_row.id,current_user_id,round(session_value)::integer,growth_value,coins_value,challenge_coins);
  update public.profiles set coins=coins+coins_value,server_streak=new_streak,server_streak_last_day=today_utc
    where id=current_user_id returning * into account;
  return jsonb_build_object('status','awarded','activity_id',session_row.id,
    'session_xp',round(session_value)::integer,'growth_xp',growth_value,'coins_awarded',coins_value,
    'challenge_coins',challenge_coins,'coins_balance',account.coins,'streak',account.server_streak,
    'pet',to_jsonb(companion),'challenge',to_jsonb(daily_challenge),'trust_level','client_reported','ruleset_version',1);
end;
$$;
revoke all on function public.award_activity(uuid,uuid,text,numeric,integer,text,numeric) from public,anon;
grant execute on function public.award_activity(uuid,uuid,text,numeric,integer,text,numeric) to authenticated;

create or replace function public.purchase_cosmetic(p_client_request_id uuid, p_item_id text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  current_user_id uuid := auth.uid();
  account public.profiles%rowtype;
  item public.cosmetic_catalog%rowtype;
  existing_purchase public.cosmetic_purchases%rowtype;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
  if p_client_request_id is null or p_item_id is null then raise exception 'Invalid purchase request' using errcode='22023'; end if;
  select * into account from public.profiles where id=current_user_id for update;
  if not found then raise exception 'Profile not found' using errcode='P0002'; end if;
  select * into existing_purchase from public.cosmetic_purchases
    where owner_id=current_user_id and client_request_id=p_client_request_id;
  if found then return jsonb_build_object('status','already_purchased','item_id',existing_purchase.item_id,'coins_balance',account.coins); end if;
  select * into item from public.cosmetic_catalog where item_id=p_item_id and enabled;
  if not found then raise exception 'Cosmetic is unavailable' using errcode='22023'; end if;
  if exists(select 1 from public.cosmetic_inventory where owner_id=current_user_id and item_id=p_item_id) then
    return jsonb_build_object('status','already_owned','item_id',p_item_id,'coins_balance',account.coins);
  end if;
  if account.coins<item.price then return jsonb_build_object('status','insufficient_coins','coins_balance',account.coins,'price',item.price); end if;
  update public.profiles set coins=coins-item.price where id=current_user_id returning * into account;
  insert into public.cosmetic_inventory(owner_id,item_id) values(current_user_id,p_item_id);
  insert into public.cosmetic_purchases(owner_id,client_request_id,item_id,price_paid)
    values(current_user_id,p_client_request_id,p_item_id,item.price);
  return jsonb_build_object('status','purchased','item_id',p_item_id,'price',item.price,'coins_balance',account.coins);
end;
$$;
revoke all on function public.purchase_cosmetic(uuid,text) from public,anon;
grant execute on function public.purchase_cosmetic(uuid,text) to authenticated;

-- =====================================================================
-- FamJam: sign-up demographics, usage tracking and the admin dashboard.
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Run it once, after 20261209000000_init.sql.
--
-- Privacy: tracking records WHAT kind of thing happened and WHEN (e.g.
-- "a photo was shared at 7pm"), never the content (no photos, captions or
-- messages). The admin dashboard only shows totals, never individual people.
-- =====================================================================

-- ---------------------------------------------------------------------
-- About-you answers (asked once, right after sign-in) + location/timezone
-- ---------------------------------------------------------------------
create table public.user_profiles (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  age_range        text not null check (age_range in ('18-29', '30-44', '45-59', '60-74', '75+')),
  family_role      text not null check (family_role in ('parent', 'grandparent', 'aunt_uncle', 'cousin', 'sibling', 'other')),
  gender           text not null check (gender in ('woman', 'man', 'nonbinary', 'prefer_not')),
  referral_source  text not null check (referral_source in ('family_invite', 'social_media', 'friend', 'search', 'other')),
  country          text check (char_length(country) <= 2),
  region           text check (char_length(region) <= 60),
  city             text check (char_length(city) <= 80),
  timezone         text check (char_length(timezone) <= 64),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table public.user_profiles enable row level security;
revoke all on public.user_profiles from anon;
create policy "people see their own profile" on public.user_profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "people create their own profile" on public.user_profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "people update their own profile" on public.user_profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Ignore timezones Postgres doesn't recognise (so time-of-day math never fails).
create function public.clean_profile_timezone()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.timezone is not null
     and not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    new.timezone := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger user_profiles_clean_tz
  before insert or update on public.user_profiles
  for each row execute function public.clean_profile_timezone();

-- ---------------------------------------------------------------------
-- Who can open the admin dashboard (add yourself with the SQL in README)
-- ---------------------------------------------------------------------
create table public.app_admins (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  added_at  timestamptz not null default now()
);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;

create function public.is_app_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_admins where user_id = (select auth.uid()));
$$;

-- ---------------------------------------------------------------------
-- Activity log and app sessions (written only by the functions below)
-- ---------------------------------------------------------------------
create table public.analytics_events (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users (id) on delete set null,
  family_id   uuid references public.families (id) on delete set null,
  name        text not null check (char_length(name) <= 60),
  props       jsonb not null default '{}'::jsonb,
  local_hour  smallint,   -- 0–23 in the person's own timezone
  local_dow   smallint,   -- 0 = Sunday … 6 = Saturday
  created_at  timestamptz not null default now()
);
create index analytics_events_created_idx on public.analytics_events (created_at);
create index analytics_events_name_created_idx on public.analytics_events (name, created_at);
create index analytics_events_user_idx on public.analytics_events (user_id, created_at);

create table public.app_sessions (
  id            uuid primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  started_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  device        text check (device in ('mobile', 'tablet', 'desktop')),
  platform      text check (platform in ('ios', 'android', 'mac', 'windows', 'other')),
  standalone    boolean not null default false, -- opened from the home-screen icon
  screens       int not null default 0,
  local_hour    smallint,
  local_dow     smallint
);
create index app_sessions_user_idx on public.app_sessions (user_id, started_at);
create index app_sessions_started_idx on public.app_sessions (started_at);

alter table public.analytics_events enable row level security;
alter table public.app_sessions enable row level security;
revoke all on public.analytics_events, public.app_sessions from anon, authenticated;

-- The person's local timezone (Central time if we don't know it).
create function public.user_tz(uid uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select timezone from public.user_profiles where user_id = uid), 'America/Chicago');
$$;

create function public.log_event(uid uuid, fid uuid, ev text, ev_props jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  local_ts timestamp := now() at time zone public.user_tz(uid);
begin
  insert into public.analytics_events (user_id, family_id, name, props, local_hour, local_dow)
  values (uid, fid, ev, coalesce(ev_props, '{}'::jsonb),
          extract(hour from local_ts)::smallint, extract(dow from local_ts)::smallint);
end;
$$;
revoke execute on function public.log_event(uuid, uuid, text, jsonb) from public, anon, authenticated;
revoke execute on function public.user_tz(uuid) from public, anon, authenticated;

-- Events the app itself can report (everything else is logged by triggers).
create function public.track(p_name text, p_props jsonb default '{}'::jsonb, p_family uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return; end if;
  if p_name not in ('screen_view', 'invite_sent', 'locked_feature_tapped', 'upgrade_viewed') then return; end if;
  if p_props is null or jsonb_typeof(p_props) <> 'object' or octet_length(p_props::text) > 1000 then
    p_props := '{}'::jsonb;
  end if;
  if p_family is not null and not public.is_member(p_family) then p_family := null; end if;
  perform public.log_event(uid, p_family, p_name, p_props);
end;
$$;

-- Called about once a minute while the app is open, to measure time in app.
create function public.session_ping(
  p_session uuid, p_device text, p_platform text, p_standalone boolean, p_new_screen boolean default false
) returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  local_ts timestamp;
begin
  if uid is null or p_session is null then return; end if;
  local_ts := now() at time zone public.user_tz(uid);
  insert into public.app_sessions (id, user_id, device, platform, standalone, screens, local_hour, local_dow)
  values (p_session, uid,
          case when p_device in ('mobile', 'tablet', 'desktop') then p_device end,
          case when p_platform in ('ios', 'android', 'mac', 'windows') then p_platform else 'other' end,
          coalesce(p_standalone, false),
          case when p_new_screen then 1 else 0 end,
          extract(hour from local_ts)::smallint, extract(dow from local_ts)::smallint)
  on conflict (id) do update
    set last_seen_at = now(),
        screens = public.app_sessions.screens + case when p_new_screen then 1 else 0 end
    where public.app_sessions.user_id = uid
      -- a session that went quiet for 30+ minutes is over; don't stretch it
      and public.app_sessions.last_seen_at > now() - interval '30 minutes';
end;
$$;

revoke execute on function public.track(text, jsonb, uuid) from public, anon;
revoke execute on function public.session_ping(uuid, text, text, boolean, boolean) from public, anon;
grant execute on function public.track(text, jsonb, uuid) to authenticated;
grant execute on function public.session_ping(uuid, text, text, boolean, boolean) to authenticated;
grant execute on function public.is_app_admin() to authenticated;

-- ---------------------------------------------------------------------
-- Log feature use automatically whenever something is created
-- ---------------------------------------------------------------------
create function public.log_activity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  case tg_table_name
    when 'families' then
      if tg_op = 'INSERT' then
        perform public.log_event(coalesce(uid, new.created_by), new.id, 'family_created', '{}'::jsonb);
      elsif new.plan is distinct from old.plan then
        perform public.log_event(uid, new.id, 'plan_changed', jsonb_build_object('from', old.plan, 'to', new.plan));
      end if;
    when 'family_members' then
      if new.role = 'kid' then
        perform public.log_event(uid, new.family_id, 'kid_profile_added', '{}'::jsonb);
      elsif new.role = 'member' then
        perform public.log_event(coalesce(uid, new.user_id), new.family_id, 'family_joined', '{}'::jsonb);
      end if;
    when 'posts' then
      perform public.log_event(uid, new.family_id, 'post_created', jsonb_build_object('has_text', new.body <> ''));
    when 'post_media' then
      perform public.log_event(uid, new.family_id, case new.kind when 'video' then 'video_shared' else 'photo_shared' end, '{}'::jsonb);
    when 'comments' then
      perform public.log_event(uid, new.family_id, 'comment_added', '{}'::jsonb);
    when 'hearts' then
      perform public.log_event(uid, new.family_id, 'heart_added', '{}'::jsonb);
    when 'messages' then
      perform public.log_event(uid, new.family_id, 'message_sent', '{}'::jsonb);
    else
      null;
  end case;
  return new;
end;
$$;

create trigger log_families after insert or update of plan on public.families
  for each row execute function public.log_activity();
create trigger log_family_members after insert on public.family_members
  for each row execute function public.log_activity();
create trigger log_posts after insert on public.posts
  for each row execute function public.log_activity();
create trigger log_post_media after insert on public.post_media
  for each row execute function public.log_activity();
create trigger log_comments after insert on public.comments
  for each row execute function public.log_activity();
create trigger log_hearts after insert on public.hearts
  for each row execute function public.log_activity();
create trigger log_messages after insert on public.messages
  for each row execute function public.log_activity();

-- =====================================================================
-- Admin reports (only work for people listed in app_admins)
-- All dates are reported in Central time.
-- =====================================================================
create function public.require_app_admin()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_app_admin() then raise exception 'NOT_APP_ADMIN'; end if;
end;
$$;

-- Headline numbers for a date range.
create function public.admin_overview(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  perform public.require_app_admin();
  with
  users as (select id, created_at from auth.users),
  sess as (
    select user_id, started_at, last_seen_at, standalone,
           extract(epoch from (last_seen_at - started_at)) / 60.0 as minutes
    from public.app_sessions
  ),
  ev as (select name, user_id, family_id from public.analytics_events where created_at >= p_from and created_at < p_to),
  fam_size as (
    select f.id, f.created_at, count(m.id) as members,
           count(m.id) filter (where m.role <> 'kid') as adults
    from public.families f left join public.family_members m on m.family_id = f.id
    group by f.id
  ),
  activated as (
    -- a family is "activated" if, within 7 days, it has 3+ adults and at least one post
    select f.id from public.families f
    where f.created_at >= p_from and f.created_at < p_to
      and (select count(*) from public.family_members m
           where m.family_id = f.id and m.role <> 'kid' and m.created_at < f.created_at + interval '7 days') >= 3
      and exists (select 1 from public.posts p where p.family_id = f.id and p.created_at < f.created_at + interval '7 days')
  )
  select jsonb_build_object(
    'total_users',          (select count(*) from users),
    'new_users',            (select count(*) from users where created_at >= p_from and created_at < p_to),
    'profiles_completed',   (select count(*) from public.user_profiles),
    'total_families',       (select count(*) from public.families),
    'new_families',         (select count(*) from public.families where created_at >= p_from and created_at < p_to),
    'avg_family_size',      (select round(avg(members)::numeric, 1) from fam_size),
    'avg_adults_per_family',(select round(avg(adults)::numeric, 1) from fam_size),
    'dau',                  (select count(distinct user_id) from sess where last_seen_at >= now() - interval '1 day'),
    'wau',                  (select count(distinct user_id) from sess where last_seen_at >= now() - interval '7 days'),
    'mau',                  (select count(distinct user_id) from sess where last_seen_at >= now() - interval '30 days'),
    'active_users',         (select count(distinct user_id) from sess where last_seen_at >= p_from and started_at < p_to),
    'sessions',             (select count(*) from sess where started_at >= p_from and started_at < p_to),
    'avg_session_minutes',  (select round(avg(minutes)::numeric, 1) from sess where started_at >= p_from and started_at < p_to),
    'median_session_minutes',(select round((percentile_cont(0.5) within group (order by minutes))::numeric, 1)
                              from sess where started_at >= p_from and started_at < p_to),
    'home_screen_pct',      (select round(100.0 * count(distinct user_id) filter (where standalone)
                                   / nullif(count(distinct user_id), 0), 0)
                             from sess where started_at >= p_from and started_at < p_to),
    'posts',                (select count(*) from ev where name = 'post_created'),
    'photos',               (select count(*) from ev where name = 'photo_shared'),
    'videos',               (select count(*) from ev where name = 'video_shared'),
    'comments',             (select count(*) from ev where name = 'comment_added'),
    'hearts',               (select count(*) from ev where name = 'heart_added'),
    'messages',             (select count(*) from ev where name = 'message_sent'),
    'invites_sent',         (select count(*) from ev where name = 'invite_sent'),
    'joins',                (select count(*) from ev where name = 'family_joined'),
    'invite_conversion_pct',(select round(100.0 * count(*) filter (where name = 'family_joined')
                                   / nullif(count(*) filter (where name = 'invite_sent'), 0), 0) from ev),
    'activation_pct',       (select round(100.0 * (select count(*) from activated)
                                   / nullif(count(*), 0), 0)
                             from public.families where created_at >= p_from and created_at < p_to),
    'grandparent_family_pct',(select round(100.0 * count(*) filter (where exists (
                                     select 1 from public.family_members m
                                     join public.user_profiles up on up.user_id = m.user_id
                                     where m.family_id = f.id and up.family_role = 'grandparent'))
                                   / nullif(count(*), 0), 0)
                              from public.families f),
    'plans',                (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb)
                             from (select plan, count(*) n from public.families group by plan) x),
    'upgrades',             (select count(*) from public.analytics_events
                             where name = 'plan_changed' and props->>'to' in ('plus', 'premium')
                               and created_at >= p_from and created_at < p_to)
  ) into result;
  return result;
end;
$$;

-- New sign-ups per day / week / month / year (with a running total).
create function public.admin_signups(p_from timestamptz, p_to timestamptz, p_grain text default 'day')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  grain text := case when p_grain in ('day', 'week', 'month', 'year') then p_grain else 'day' end;
  step interval := ('1 ' || case when p_grain in ('day', 'week', 'month', 'year') then p_grain else 'day' end)::interval;
  result jsonb;
begin
  perform public.require_app_admin();
  with
  periods as (
    select generate_series(
      date_trunc(grain, p_from at time zone 'America/Chicago'),
      date_trunc(grain, (p_to - interval '1 second') at time zone 'America/Chicago'),
      step) as period
  ),
  counts as (
    select date_trunc(grain, created_at at time zone 'America/Chicago') as period, count(*) as n
    from auth.users where created_at >= p_from and created_at < p_to group by 1
  ),
  before_range as (select count(*) as n from auth.users where created_at < p_from),
  series as (
    select p.period, coalesce(c.n, 0) as signups,
           (select n from before_range) + sum(coalesce(c.n, 0)) over (order by p.period) as cumulative
    from periods p left join counts c using (period)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'period', to_char(period, 'YYYY-MM-DD'),
           'signups', signups,
           'cumulative', cumulative
         ) order by period), '[]'::jsonb)
  into result
  from series;
  return result;
end;
$$;

-- Who is signing up, and what each group does: one row per group.
-- p_dim: age_range | family_role | gender | referral_source | region | device
create function public.admin_breakdown(p_from timestamptz, p_to timestamptz, p_dim text default 'age_range')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  perform public.require_app_admin();
  with
  people as (
    select u.id as user_id, u.created_at,
      case p_dim
        when 'age_range'       then coalesce(p.age_range, 'Not answered')
        when 'family_role'     then coalesce(p.family_role, 'Not answered')
        when 'gender'          then coalesce(p.gender, 'Not answered')
        when 'referral_source' then coalesce(p.referral_source, 'Not answered')
        when 'region'          then coalesce(nullif(p.region, ''), 'Unknown')
        when 'device'          then coalesce((select s.platform from public.app_sessions s
                                              where s.user_id = u.id order by s.last_seen_at desc limit 1), 'Unknown')
        else 'All'
      end as grp
    from auth.users u left join public.user_profiles p on p.user_id = u.id
  ),
  per_user as (
    select pe.grp, pe.user_id, pe.created_at, se.sessions, se.minutes, ev.*
    from people pe
    left join lateral (
      select count(*) as sessions,
             coalesce(sum(extract(epoch from (s.last_seen_at - s.started_at)) / 60.0), 0) as minutes
      from public.app_sessions s
      where s.user_id = pe.user_id and s.started_at >= p_from and s.started_at < p_to
    ) se on true
    left join lateral (
      select count(*) as events,
             count(*) filter (where e.name = 'post_created')  as posts,
             count(*) filter (where e.name = 'photo_shared')  as photos,
             count(*) filter (where e.name = 'video_shared')  as videos,
             count(*) filter (where e.name = 'comment_added') as comments,
             count(*) filter (where e.name = 'heart_added')   as hearts,
             count(*) filter (where e.name = 'message_sent')  as messages,
             count(*) filter (where e.name = 'invite_sent')   as invites,
             count(*) filter (where e.name = 'plan_changed' and e.props->>'to' in ('plus', 'premium')) as upgrades,
             count(*) filter (where e.name = 'locked_feature_tapped') as locked_taps
      from public.analytics_events e
      where e.user_id = pe.user_id and e.created_at >= p_from and e.created_at < p_to
    ) ev on true
  ),
  grouped as (
    select grp,
      count(*) as users,
      count(*) filter (where created_at >= p_from and created_at < p_to) as new_users,
      count(*) filter (where sessions > 0 or events > 0) as active_users,
      sum(sessions) as sessions,
      round((sum(minutes) / nullif(sum(sessions), 0))::numeric, 1) as avg_session_minutes,
      round((sum(minutes) / nullif(count(*) filter (where sessions > 0), 0))::numeric, 1) as minutes_per_active_user,
      sum(posts) as posts, sum(photos) as photos, sum(videos) as videos, sum(comments) as comments,
      sum(hearts) as hearts, sum(messages) as messages, sum(invites) as invites,
      sum(upgrades) as upgrades, sum(locked_taps) as locked_taps
    from per_user group by grp
  )
  select coalesce(jsonb_agg(to_jsonb(g) order by g.users desc, g.grp), '[]'::jsonb) into result from grouped g;
  return result;
end;
$$;

-- When people use FamJam: activity by hour of day and day of week (their local time).
create function public.admin_time_of_day(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  perform public.require_app_admin();
  select coalesce(jsonb_agg(jsonb_build_object('dow', d, 'hour', h, 'events', coalesce(n, 0)) order by d, h), '[]'::jsonb)
  into result
  from generate_series(0, 6) d
  cross join generate_series(0, 23) h
  left join (
    select local_dow, local_hour, count(*) as n
    from public.analytics_events
    where created_at >= p_from and created_at < p_to and local_hour is not null
    group by 1, 2
  ) x on x.local_dow = d and x.local_hour = h;
  return result;
end;
$$;

-- Every tracked action with totals and how many different people did it.
create function public.admin_feature_totals(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  perform public.require_app_admin();
  select coalesce(jsonb_agg(jsonb_build_object('feature', name, 'total', n, 'people', people) order by n desc), '[]'::jsonb)
  into result
  from (
    select name, count(*) as n, count(distinct user_id) as people
    from public.analytics_events
    where created_at >= p_from and created_at < p_to and name <> 'screen_view'
    group by name
  ) x;
  return result;
end;
$$;

-- Retention: of the people who signed up in a given week, what share came back
-- in each of the following weeks.
create function public.admin_retention(p_weeks int default 8)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  perform public.require_app_admin();
  with
  cohorts as (
    select id as user_id, created_at,
           date_trunc('week', created_at at time zone 'America/Chicago') as cohort
    from auth.users
    where created_at >= now() - make_interval(weeks => greatest(1, least(p_weeks, 26)))
  ),
  activity as (
    select distinct c.user_id, c.cohort,
           floor(extract(epoch from (s.started_at - c.created_at)) / 604800)::int as week_n
    from cohorts c join public.app_sessions s on s.user_id = c.user_id
    where s.started_at >= c.created_at
  )
  select coalesce(jsonb_agg(row_data order by cohort desc), '[]'::jsonb) into result
  from (
    select c.cohort,
      jsonb_build_object(
        'cohort', to_char(c.cohort, 'YYYY-MM-DD'),
        'size', count(distinct c.user_id),
        'weeks_elapsed', floor(extract(epoch from (now() at time zone 'America/Chicago' - c.cohort)) / 604800)::int,
        'w1', round(100.0 * count(distinct a.user_id) filter (where a.week_n = 1) / count(distinct c.user_id), 0),
        'w2', round(100.0 * count(distinct a.user_id) filter (where a.week_n = 2) / count(distinct c.user_id), 0),
        'w3', round(100.0 * count(distinct a.user_id) filter (where a.week_n = 3) / count(distinct c.user_id), 0),
        'w4', round(100.0 * count(distinct a.user_id) filter (where a.week_n = 4) / count(distinct c.user_id), 0)
      ) as row_data
    from cohorts c left join activity a on a.user_id = c.user_id
    group by c.cohort
  ) t;
  return result;
end;
$$;

revoke execute on function public.require_app_admin() from public, anon;
revoke execute on function public.admin_overview(timestamptz, timestamptz) from public, anon;
revoke execute on function public.admin_signups(timestamptz, timestamptz, text) from public, anon;
revoke execute on function public.admin_breakdown(timestamptz, timestamptz, text) from public, anon;
revoke execute on function public.admin_time_of_day(timestamptz, timestamptz) from public, anon;
revoke execute on function public.admin_feature_totals(timestamptz, timestamptz) from public, anon;
revoke execute on function public.admin_retention(int) from public, anon;
grant execute on function public.admin_overview(timestamptz, timestamptz) to authenticated;
grant execute on function public.admin_signups(timestamptz, timestamptz, text) to authenticated;
grant execute on function public.admin_breakdown(timestamptz, timestamptz, text) to authenticated;
grant execute on function public.admin_time_of_day(timestamptz, timestamptz) to authenticated;
grant execute on function public.admin_feature_totals(timestamptz, timestamptz) to authenticated;
grant execute on function public.admin_retention(int) to authenticated;
grant execute on function public.require_app_admin() to authenticated;

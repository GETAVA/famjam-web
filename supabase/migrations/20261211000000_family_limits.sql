-- =====================================================================
-- FamJam: free accounts can be in up to 2 families (started or joined).
-- A third family needs an "Unlimited" membership.
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Run it once, after the analytics file.
--
-- Give someone Unlimited by hand (until payments exist):
--   insert into public.account_plans (user_id, plan)
--   select id, 'unlimited' from auth.users where email = 'person@example.com'
--   on conflict (user_id) do update set plan = 'unlimited', updated_at = now();
-- =====================================================================

create table public.account_plans (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  plan        text not null default 'free' check (plan in ('free', 'unlimited')),
  updated_at  timestamptz not null default now()
);
alter table public.account_plans enable row level security;
-- Nobody can change their own plan from the app; only the database owner (you) or billing later.
revoke all on public.account_plans from anon, authenticated;

create function public.free_family_limit()
returns int language sql immutable as $$ select 2 $$;

create function public.is_unlimited(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.account_plans where user_id = uid and plan = 'unlimited');
$$;

create function public.family_limit_reached(uid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select not public.is_unlimited(uid)
     and (select count(*) from public.family_members where user_id = uid) >= public.free_family_limit();
$$;
revoke execute on function public.is_unlimited(uuid) from public, anon, authenticated;
revoke execute on function public.family_limit_reached(uuid) from public, anon, authenticated;

-- What the app shows: how many families you're in, your limit, your plan.
create function public.my_family_allowance()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'families', (select count(*) from public.family_members where user_id = (select auth.uid())),
    'limit', case when public.is_unlimited((select auth.uid())) then null else public.free_family_limit() end,
    'plan', case when public.is_unlimited((select auth.uid())) then 'unlimited' else 'free' end
  );
$$;
revoke execute on function public.my_family_allowance() from public, anon;
grant execute on function public.my_family_allowance() to authenticated;

-- Same as before, plus the 2-family check.
create or replace function public.create_family(p_name text, p_display_name text, p_relationship text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fid uuid;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if public.family_limit_reached(uid) then raise exception 'FAMILY_LIMIT'; end if;
  insert into public.families (name, created_by)
    values (btrim(p_name), uid) returning id into fid;
  insert into public.family_members (family_id, user_id, display_name, relationship, role)
    values (fid, uid, btrim(p_display_name), nullif(btrim(p_relationship), ''), 'admin');
  return fid;
end;
$$;

create or replace function public.join_family(p_code text, p_display_name text, p_relationship text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fid uuid;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  select id into fid from public.families where invite_code = p_code;
  if fid is null then raise exception 'INVITE_NOT_FOUND'; end if;
  if exists (select 1 from public.family_members where family_id = fid and user_id = uid) then
    return fid;
  end if;
  if public.family_limit_reached(uid) then raise exception 'FAMILY_LIMIT'; end if;
  insert into public.family_members (family_id, user_id, display_name, relationship, role)
    values (fid, uid, btrim(p_display_name), nullif(btrim(p_relationship), ''), 'member');
  return fid;
end;
$$;

-- Allow the app to record interest in Unlimited.
create or replace function public.track(p_name text, p_props jsonb default '{}'::jsonb, p_family uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then return; end if;
  if p_name not in ('screen_view', 'invite_sent', 'locked_feature_tapped', 'upgrade_viewed', 'unlimited_requested') then
    return;
  end if;
  if p_props is null or jsonb_typeof(p_props) <> 'object' or octet_length(p_props::text) > 1000 then
    p_props := '{}'::jsonb;
  end if;
  if p_family is not null and not public.is_member(p_family) then p_family := null; end if;
  perform public.log_event(uid, p_family, p_name, p_props);
end;
$$;

-- Log when someone becomes Unlimited (shows up as an upgrade in the dashboard).
create function public.log_account_plan()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.plan = 'unlimited' and (tg_op = 'INSERT' or old.plan is distinct from new.plan) then
    perform public.log_event(new.user_id, null, 'plan_changed',
      jsonb_build_object('from', case when tg_op = 'INSERT' then 'free' else old.plan end, 'to', 'unlimited', 'level', 'account'));
  end if;
  return new;
end;
$$;
create trigger account_plans_log after insert or update on public.account_plans
  for each row execute function public.log_account_plan();

-- Count Unlimited upgrades alongside family plan upgrades.
create or replace function public.admin_unlimited_summary(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_app_admin();
  return jsonb_build_object(
    'unlimited_members', (select count(*) from public.account_plans where plan = 'unlimited'),
    'people_at_limit', (select count(*) from (
        select user_id from public.family_members where user_id is not null
        group by user_id having count(*) >= public.free_family_limit()) x),
    'requests', (select count(*) from public.analytics_events
                 where name = 'unlimited_requested' and created_at >= p_from and created_at < p_to),
    'requesters', (select count(distinct user_id) from public.analytics_events
                   where name = 'unlimited_requested' and created_at >= p_from and created_at < p_to),
    'limit_hits', (select count(*) from public.analytics_events
                   where name = 'locked_feature_tapped' and props->>'feature' = 'third_family'
                     and created_at >= p_from and created_at < p_to)
  );
end;
$$;
revoke execute on function public.admin_unlimited_summary(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_unlimited_summary(timestamptz, timestamptz) to authenticated;

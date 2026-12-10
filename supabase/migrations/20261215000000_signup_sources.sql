-- =====================================================================
-- FamJam: where sign-ups come from (TikTok, Instagram, Facebook, invites…).
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Run it once, after the free member limit file.
--
-- Links posted on social media carry a tag, e.g. joinfamjam.com/?src=tiktok&c=whatis
-- The app counts a visit for each tagged link (once per browser) and saves the
-- tag on the account when that person signs up. Only the tag is stored with a
-- visit: no name, email, IP address or device ID.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Visits from tagged links (counted before anyone signs up)
-- ---------------------------------------------------------------------
create table public.campaign_visits (
  id          bigint generated always as identity primary key,
  source      text not null check (source ~ '^[a-z0-9_-]{1,40}$'),
  campaign    text check (campaign ~ '^[a-z0-9_-]{1,60}$'),
  content     text check (content ~ '^[a-z0-9_-]{1,60}$'),
  created_at  timestamptz not null default now()
);
create index campaign_visits_created_idx on public.campaign_visits (created_at);
alter table public.campaign_visits enable row level security;
revoke all on public.campaign_visits from anon, authenticated;

create function public.track_visit(p_source text, p_campaign text default null, p_content text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_source is null or p_source !~ '^[a-z0-9_-]{1,40}$' then return; end if;
  if p_campaign is not null and p_campaign !~ '^[a-z0-9_-]{1,60}$' then p_campaign := null; end if;
  if p_content is not null and p_content !~ '^[a-z0-9_-]{1,60}$' then p_content := null; end if;
  insert into public.campaign_visits (source, campaign, content) values (p_source, p_campaign, p_content);
end;
$$;
revoke execute on function public.track_visit(text, text, text) from public;
grant execute on function public.track_visit(text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Each account's source, fixed at the moment the account is created
-- ---------------------------------------------------------------------
create table public.signup_sources (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  source      text not null,
  campaign    text,
  content     text,
  created_at  timestamptz not null default now()
);
alter table public.signup_sources enable row level security;
revoke all on public.signup_sources from anon, authenticated;

create function public.record_signup_source()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  src text := lower(coalesce(new.raw_user_meta_data->>'signup_source', ''));
begin
  if src !~ '^[a-z0-9_-]{1,40}$' then src := 'direct'; end if;
  -- Never let tracking get in the way of someone signing up.
  begin
    insert into public.signup_sources (user_id, source, campaign, content, created_at)
    values (
      new.id, src,
      nullif(substr(lower(coalesce(new.raw_user_meta_data->>'signup_campaign', '')), 1, 60), ''),
      nullif(substr(lower(coalesce(new.raw_user_meta_data->>'signup_content', '')), 1, 60), ''),
      new.created_at
    )
    on conflict (user_id) do nothing;
  exception when others then
    null;
  end;
  return new;
end;
$$;
create trigger on_auth_user_created_record_source
  after insert on auth.users
  for each row execute function public.record_signup_source();

-- Everyone who signed up before tracking started.
insert into public.signup_sources (user_id, source, created_at)
select id, 'unknown', created_at from auth.users
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------
-- Admin report: link visits, sign-ups and how many got into a family,
-- by source and campaign, for a date range.
-- ---------------------------------------------------------------------
create function public.admin_signup_sources(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
begin
  perform public.require_app_admin();
  with
  visits as (
    select source, coalesce(campaign, '') as campaign, count(*) as visits
    from public.campaign_visits
    where created_at >= p_from and created_at < p_to
    group by 1, 2
  ),
  signups as (
    select s.source, coalesce(s.campaign, '') as campaign,
           count(*) as signups,
           count(*) filter (where exists (select 1 from public.family_members m where m.user_id = s.user_id)) as in_family,
           count(*) filter (where exists (select 1 from public.app_sessions a
                                          where a.user_id = s.user_id and a.started_at > s.created_at + interval '1 day')) as came_back
    from public.signup_sources s
    where s.created_at >= p_from and s.created_at < p_to
    group by 1, 2
  ),
  joined as (
    select coalesce(v.source, g.source) as source,
           coalesce(v.campaign, g.campaign) as campaign,
           coalesce(v.visits, 0) as visits,
           coalesce(g.signups, 0) as signups,
           coalesce(g.in_family, 0) as in_family,
           coalesce(g.came_back, 0) as came_back
    from visits v full join signups g on g.source = v.source and g.campaign = v.campaign
  )
  select coalesce(jsonb_agg(to_jsonb(j) order by j.signups desc, j.visits desc, j.source, j.campaign), '[]'::jsonb)
  into result from joined j;
  return result;
end;
$$;
revoke execute on function public.admin_signup_sources(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_signup_sources(timestamptz, timestamptz) to authenticated;

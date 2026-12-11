-- =====================================================================
-- FamJam: friend groups (a girls' chat, the guys…) next to families,
-- fun titles for members ("The Planner", "BFF", "Always Late"…), custom
-- titles per group, and separate free limits: 2 families + 2 friend groups.
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Run it once, after the notifications file.
-- =====================================================================

-- A space is either a family or a friend group.
alter table public.families
  add column kind text not null default 'family' check (kind in ('family', 'friends'));

-- Each member's fun title: 't:<key>' for one from the built-in list
-- (the app shows it in each person's language), or 'c:<words>' for a custom one.
alter table public.family_members
  add column title text check (title is null or (char_length(title) <= 42 and title ~ '^(t:[a-z_]{1,30}|c:.+)$'));

-- Titles a group invents for itself (inside jokes).
create table public.group_titles (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families (id) on delete cascade,
  label       text not null check (char_length(btrim(label)) between 1 and 30),
  created_by  uuid references public.family_members (id) on delete set null,
  created_at  timestamptz not null default now()
);
create unique index group_titles_unique_label on public.group_titles (family_id, lower(btrim(label)));
alter table public.group_titles enable row level security;
revoke all on public.group_titles from anon;
create policy "members see their group's titles" on public.group_titles
  for select to authenticated using (public.is_member(family_id));
create policy "members add titles" on public.group_titles
  for insert to authenticated with check (created_by = public.my_member_id(family_id));
create policy "makers or admins delete titles" on public.group_titles
  for delete to authenticated using (created_by = public.my_member_id(family_id) or public.is_admin(family_id));
revoke update on public.group_titles from authenticated;

-- Anyone in a family or group can set a title, their own or someone else's
-- ("pick your own, friends can change it"). Former members can't be re-titled.
create function public.set_title(p_member uuid, p_title text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  fid uuid;
  k text;
  t text := nullif(btrim(coalesce(p_title, '')), '');
begin
  select m.family_id, f.kind into fid, k
  from public.family_members m join public.families f on f.id = m.family_id
  where m.id = p_member and m.role in ('admin', 'member', 'kid');
  if fid is null or not public.is_member(fid) then raise exception 'NOT_ALLOWED'; end if;
  if t is null and k = 'friends' then t := 't:friend'; end if;
  if t is not null and (char_length(t) > 42 or t !~ '^(t:[a-z_]{1,30}|c:.+)$') then raise exception 'BAD_TITLE'; end if;
  update public.family_members set title = t where id = p_member;
end;
$$;
revoke execute on function public.set_title(uuid, text) from public, anon;
grant execute on function public.set_title(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- Separate free limits: 2 families and 2 friend groups.
-- ---------------------------------------------------------------------
drop function public.family_limit_reached(uuid);
create function public.family_limit_reached(uid uuid, p_kind text)
returns boolean language sql stable security definer set search_path = '' as $$
  select not public.is_unlimited(uid)
     and (select count(*) from public.family_members m join public.families f on f.id = m.family_id
          where m.user_id = uid and f.kind = p_kind) >= public.free_family_limit();
$$;
revoke execute on function public.family_limit_reached(uuid, text) from public, anon, authenticated;

create or replace function public.my_family_allowance()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'families', (select count(*) from public.family_members m join public.families f on f.id = m.family_id
                 where m.user_id = (select auth.uid()) and f.kind = 'family'),
    'groups', (select count(*) from public.family_members m join public.families f on f.id = m.family_id
               where m.user_id = (select auth.uid()) and f.kind = 'friends'),
    'limit', case when public.is_unlimited((select auth.uid())) then null else public.free_family_limit() end,
    'plan', case when public.is_unlimited((select auth.uid())) then 'unlimited' else 'free' end
  );
$$;

-- Start a family or a friend group.
drop function public.create_family(text, text, text);
create function public.create_family(p_name text, p_display_name text, p_relationship text, p_kind text default 'family')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fid uuid;
  k text := case when p_kind = 'friends' then 'friends' else 'family' end;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if public.family_limit_reached(uid, k) then raise exception 'FAMILY_LIMIT'; end if;
  insert into public.families (name, created_by, kind)
    values (btrim(p_name), uid, k) returning id into fid;
  insert into public.family_members (family_id, user_id, display_name, relationship, role, title)
    values (fid, uid, btrim(p_display_name), nullif(btrim(p_relationship), ''), 'admin',
            case when k = 'friends' then 't:friend' end);
  return fid;
end;
$$;
revoke execute on function public.create_family(text, text, text, text) from public, anon;
grant execute on function public.create_family(text, text, text, text) to authenticated;

create or replace function public.join_family(p_code text, p_display_name text, p_relationship text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fid uuid;
  k text;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  select id, kind into fid, k from public.families where invite_code = p_code;
  if fid is null then raise exception 'INVITE_NOT_FOUND'; end if;
  if exists (select 1 from public.family_members where family_id = fid and user_id = uid) then
    return fid;
  end if;
  if public.family_limit_reached(uid, k) then raise exception 'FAMILY_LIMIT'; end if;
  insert into public.family_members (family_id, user_id, display_name, relationship, role, title)
    values (fid, uid, btrim(p_display_name), nullif(btrim(p_relationship), ''), 'member',
            case when k = 'friends' then 't:friend' end);
  return fid;
end;
$$;

-- What an invite link shows, now including whether it's a family or a group.
drop function public.get_invite(text);
create function public.get_invite(p_code text)
returns table (family_id uuid, family_name text, member_count int, member_limit int, already_member boolean, kind text)
language sql stable security definer set search_path = '' as $$
  select f.id, f.name,
         (select count(*)::int from public.family_members m where m.family_id = f.id and m.role <> 'former'),
         f.member_limit,
         exists (select 1 from public.family_members m
                 where m.family_id = f.id and m.user_id = (select auth.uid())),
         f.kind
  from public.families f
  where f.invite_code = p_code;
$$;
grant execute on function public.get_invite(text) to anon, authenticated;

-- Kid profiles are a family thing, not for friend groups.
drop policy "members add kid profiles" on public.family_members;
create policy "members add kid profiles" on public.family_members
  for insert to authenticated with check (
    role = 'kid' and user_id is null
    and public.is_member(family_id)
    and managed_by = public.my_member_id(family_id)
    and exists (select 1 from public.families f where f.id = family_id and f.kind = 'family')
  );

-- ---------------------------------------------------------------------
-- Admin dashboard: families vs friend groups
-- ---------------------------------------------------------------------
create function public.admin_space_kinds(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_app_admin();
  return jsonb_build_object(
    'families', (select count(*) from public.families where kind = 'family'),
    'groups', (select count(*) from public.families where kind = 'friends'),
    'new_families', (select count(*) from public.families where kind = 'family' and created_at >= p_from and created_at < p_to),
    'new_groups', (select count(*) from public.families where kind = 'friends' and created_at >= p_from and created_at < p_to)
  );
end;
$$;
revoke execute on function public.admin_space_kinds(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_space_kinds(timestamptz, timestamptz) to authenticated;

-- =====================================================================
-- FamJam: notifications, leaving a family, admin handover, deleting an
-- account, and stickers + photos in the family chat.
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Run it once, after the sign-up sources file.
-- =====================================================================

-- =====================================================================
-- 1. Leaving a family while keeping what you shared ("former" members)
-- =====================================================================
-- A former member keeps their name on the posts they left behind, but has no
-- login link to the family any more, so they can't see it.
alter table public.family_members drop constraint family_members_role_check;
alter table public.family_members
  add constraint family_members_role_check check (role in ('admin', 'member', 'kid', 'former'));
alter table public.family_members drop constraint kid_has_no_login;
alter table public.family_members
  add constraint kid_has_no_login check ((role in ('kid', 'former')) = (user_id is null));
alter table public.family_members add column left_at timestamptz;

-- Former members don't count toward the member limit.
create or replace function public.enforce_member_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  lim int;
  cnt int;
begin
  select member_limit into lim from public.families where id = new.family_id for update;
  select count(*) into cnt from public.family_members where family_id = new.family_id and role <> 'former';
  if cnt >= lim then
    raise exception 'FAMILY_FULL' using hint = 'This family has reached its member limit.';
  end if;
  return new;
end;
$$;

create or replace function public.get_invite(p_code text)
returns table (family_id uuid, family_name text, member_count int, member_limit int, already_member boolean)
language sql stable security definer set search_path = '' as $$
  select f.id, f.name,
         (select count(*)::int from public.family_members m where m.family_id = f.id and m.role <> 'former'),
         f.member_limit,
         exists (select 1 from public.family_members m
                 where m.family_id = f.id and m.user_id = (select auth.uid()))
  from public.families f
  where f.invite_code = p_code;
$$;

-- Leave a family. p_keep = true keeps your posts, photos and messages for the
-- family (shown under your name); false removes everything you shared.
-- The admin has to hand over the admin role first (or delete the family if
-- they're the only adult left).
create function public.leave_family(p_family uuid, p_keep boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  mid uuid;
  r text;
  admin_id uuid;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  select id, role into mid, r from public.family_members where family_id = p_family and user_id = uid;
  if mid is null then return; end if;
  if r = 'admin' then
    if exists (select 1 from public.family_members
               where family_id = p_family and role in ('admin', 'member') and id <> mid) then
      raise exception 'ADMIN_MUST_TRANSFER';
    end if;
    raise exception 'LAST_ADULT';
  end if;
  -- Kid profiles this person looked after go to the family admin.
  select id into admin_id from public.family_members where family_id = p_family and role = 'admin' limit 1;
  update public.family_members set managed_by = admin_id where family_id = p_family and managed_by = mid;
  if p_keep then
    update public.family_members set role = 'former', user_id = null, left_at = now() where id = mid;
  else
    delete from public.family_members where id = mid;
  end if;
end;
$$;

-- The admin makes another adult the admin (and becomes a regular member).
create function public.transfer_admin(p_family uuid, p_member uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if not public.is_admin(p_family) then raise exception 'NOT_ADMIN'; end if;
  if not exists (select 1 from public.family_members
                 where id = p_member and family_id = p_family and role = 'member' and user_id is not null) then
    raise exception 'NOT_A_MEMBER';
  end if;
  update public.family_members set role = 'admin' where id = p_member;
  update public.family_members set role = 'member' where family_id = p_family and user_id = uid;
end;
$$;

-- Delete a whole family. Only the admin, and only when no other adult is left.
create function public.delete_family(p_family uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if not public.is_admin(p_family) then raise exception 'NOT_ADMIN'; end if;
  if exists (select 1 from public.family_members
             where family_id = p_family and role in ('admin', 'member') and user_id <> uid) then
    raise exception 'OTHER_ADULTS';
  end if;
  delete from public.families where id = p_family;
end;
$$;

revoke execute on function public.leave_family(uuid, boolean) from public, anon;
revoke execute on function public.transfer_admin(uuid, uuid) from public, anon;
revoke execute on function public.delete_family(uuid) from public, anon;
grant execute on function public.leave_family(uuid, boolean) to authenticated;
grant execute on function public.transfer_admin(uuid, uuid) to authenticated;
grant execute on function public.delete_family(uuid) to authenticated;

-- =====================================================================
-- 2. Deleting an account: a family stays when the person who started it leaves
-- =====================================================================
alter table public.families alter column created_by drop not null;
alter table public.families drop constraint families_created_by_fkey;
alter table public.families
  add constraint families_created_by_fkey foreign key (created_by) references auth.users (id) on delete set null;

-- =====================================================================
-- 3. Notifications
-- =====================================================================
-- One row per phone/browser that turned notifications on.
create table public.push_subscriptions (
  endpoint      text primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  p256dh        text not null,
  auth          text not null,
  lang          text not null default 'en' check (lang in ('en', 'es')),
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
create policy "people manage their own phones" on public.push_subscriptions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Each person's choices. No row = the defaults below.
create table public.notification_prefs (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  mode        text not null default 'always' check (mode in ('always', 'hours', 'off')),
  start_hour  smallint not null default 8 check (start_hour between 0 and 23),
  end_hour    smallint not null default 21 check (end_hour between 0 and 23),
  joins       boolean not null default true,
  posts       boolean not null default true,
  chat        boolean not null default true,
  comments    boolean not null default true,
  hearts      boolean not null default false,
  games       boolean not null default true,
  updated_at  timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;
revoke all on public.notification_prefs from anon;
create policy "people manage their own settings" on public.notification_prefs
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Notifications that arrived outside someone's chosen hours; sent later as one summary.
create table public.held_notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  family_id   uuid not null references public.families (id) on delete cascade,
  kind        text not null check (kind in ('joins', 'posts', 'chat', 'comments', 'hearts', 'games')),
  created_at  timestamptz not null default now()
);
create index held_notifications_user_idx on public.held_notifications (user_id);

-- Scheduled sends that already happened (so a repeated run doesn't send twice),
-- and "Let's play!" taps (so nobody can ping the family over and over).
create table public.notification_runs (
  key         text primary key,
  created_at  timestamptz not null default now()
);
create table public.game_nudges (
  id          bigint generated always as identity primary key,
  family_id   uuid not null references public.families (id) on delete cascade,
  member_id   uuid not null references public.family_members (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index game_nudges_member_idx on public.game_nudges (member_id, created_at);

-- Only the server (with the secret key) touches these three.
alter table public.held_notifications enable row level security;
alter table public.notification_runs enable row level security;
alter table public.game_nudges enable row level security;
revoke all on public.held_notifications, public.notification_runs, public.game_nudges from anon, authenticated;

-- =====================================================================
-- 4. Stickers and photos in the family chat
-- =====================================================================
alter table public.messages alter column body set default '';
alter table public.messages drop constraint messages_body_check;
alter table public.messages
  add column kind text not null default 'text' check (kind in ('text', 'sticker', 'photo')),
  add column sticker text check (char_length(sticker) <= 200),
  add column media_path text;
alter table public.messages
  add constraint messages_body_check check (char_length(body) <= 4000 and (kind <> 'text' or char_length(body) >= 1)),
  add constraint messages_sticker_needed check ((kind = 'sticker') = (sticker is not null)),
  add constraint messages_photo_needed check (kind <> 'photo' or media_path is not null),
  add constraint messages_media_in_family check (media_path is null or media_path like family_id::text || '/%');

-- Stickers a family makes from its own photos. Only that family can see them.
create table public.family_stickers (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families (id) on delete cascade,
  created_by    uuid references public.family_members (id) on delete set null,
  storage_path  text not null,
  label         text check (char_length(label) <= 40),
  created_at    timestamptz not null default now(),
  constraint sticker_in_family_folder check (storage_path like family_id::text || '/stickers/%')
);
create index family_stickers_family_idx on public.family_stickers (family_id, created_at desc);
alter table public.family_stickers enable row level security;
revoke all on public.family_stickers from anon;
create policy "members see their family's stickers" on public.family_stickers
  for select to authenticated using (public.is_member(family_id));
create policy "members make stickers" on public.family_stickers
  for insert to authenticated with check (created_by = public.my_member_id(family_id));
create policy "makers or admins delete stickers" on public.family_stickers
  for delete to authenticated
  using (created_by = public.my_member_id(family_id) or public.is_admin(family_id));
revoke update on public.family_stickers from authenticated;

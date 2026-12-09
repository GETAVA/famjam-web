-- =====================================================================
-- FamJam pilot: database tables, privacy rules and photo storage.
--
-- How to run: Supabase dashboard → SQL Editor → New query → paste this
-- whole file → Run. Run it once, on a new project.
--
-- The core privacy rule: every row belongs to one family, and only people
-- who are members of that family can read or write it. That is enforced
-- here in the database (Row Level Security), not just in the app.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Families
-- ---------------------------------------------------------------------
create table public.families (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 1 and 80),
  invite_code   text not null unique
                  default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16),
  plan          text not null default 'free' check (plan in ('free', 'plus', 'premium')),
  member_limit  int  not null default 10,
  created_by    uuid not null references auth.users (id),
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Family members. A person can belong to several families (Grandma can
-- be in each of her kids' families). Kid profiles have no login: they are
-- managed by a parent, so user_id is null for them.
-- ---------------------------------------------------------------------
create table public.family_members (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families (id) on delete cascade,
  user_id       uuid references auth.users (id) on delete cascade,
  display_name  text not null check (char_length(display_name) between 1 and 60),
  relationship  text check (char_length(relationship) <= 40),
  role          text not null default 'member' check (role in ('admin', 'member', 'kid')),
  managed_by    uuid references public.family_members (id) on delete set null,
  avatar_color  text not null default (
                  (array['#C2410C','#1E5A7A','#7C3A6B','#3F6B3F','#A3521A','#5A4FA0','#B4235A','#2F6F76'])
                  [1 + floor(random() * 8)::int]
                ),
  created_at    timestamptz not null default now(),
  unique (family_id, user_id),
  constraint kid_has_no_login check ((role = 'kid') = (user_id is null))
);
create index family_members_user_idx on public.family_members (user_id);
create index family_members_family_idx on public.family_members (family_id);

-- ---------------------------------------------------------------------
-- Feed: posts, their photos/videos, comments and hearts
-- ---------------------------------------------------------------------
create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families (id) on delete cascade,
  author_id   uuid not null references public.family_members (id) on delete cascade,
  body        text not null default '' check (char_length(body) <= 4000),
  created_at  timestamptz not null default now()
);
create index posts_family_created_idx on public.posts (family_id, created_at desc);

create table public.post_media (
  id            uuid primary key default gen_random_uuid(),
  post_id       uuid not null references public.posts (id) on delete cascade,
  family_id     uuid not null references public.families (id) on delete cascade,
  storage_path  text not null,
  kind          text not null check (kind in ('image', 'video')),
  width         int,
  height        int,
  position      int not null default 0,
  created_at    timestamptz not null default now()
);
create index post_media_post_idx on public.post_media (post_id);

create table public.comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts (id) on delete cascade,
  family_id   uuid not null references public.families (id) on delete cascade,
  author_id   uuid not null references public.family_members (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);

create table public.hearts (
  post_id     uuid not null references public.posts (id) on delete cascade,
  member_id   uuid not null references public.family_members (id) on delete cascade,
  family_id   uuid not null references public.families (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (post_id, member_id)
);

-- ---------------------------------------------------------------------
-- Family chat
-- ---------------------------------------------------------------------
create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families (id) on delete cascade,
  author_id   uuid not null references public.family_members (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 4000),
  created_at  timestamptz not null default now()
);
create index messages_family_created_idx on public.messages (family_id, created_at desc);

-- =====================================================================
-- Helper checks used by the privacy rules
-- =====================================================================
create function public.is_member(fid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.family_members m
    where m.family_id = fid and m.user_id = (select auth.uid())
  );
$$;

create function public.is_admin(fid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.family_members m
    where m.family_id = fid and m.user_id = (select auth.uid()) and m.role = 'admin'
  );
$$;

-- The signed-in person's member id inside a given family (null if not a member).
create function public.my_member_id(fid uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select m.id from public.family_members m
  where m.family_id = fid and m.user_id = (select auth.uid())
  limit 1;
$$;

-- Same-family check for anything attached to a post.
create function public.post_in_family(pid uuid, fid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.posts p where p.id = pid and p.family_id = fid);
$$;

-- Keep families under their plan's member limit (kid profiles count too).
create function public.enforce_member_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  lim int;
  cnt int;
begin
  select member_limit into lim from public.families where id = new.family_id for update;
  select count(*) into cnt from public.family_members where family_id = new.family_id;
  if cnt >= lim then
    raise exception 'FAMILY_FULL' using hint = 'This family has reached its member limit.';
  end if;
  return new;
end;
$$;
create trigger family_members_limit
  before insert on public.family_members
  for each row execute function public.enforce_member_limit();

-- =====================================================================
-- Row Level Security (the privacy rules)
-- =====================================================================
alter table public.families       enable row level security;
alter table public.family_members enable row level security;
alter table public.posts          enable row level security;
alter table public.post_media     enable row level security;
alter table public.comments       enable row level security;
alter table public.hearts         enable row level security;
alter table public.messages       enable row level security;

-- Signed-out visitors get nothing from these tables.
revoke all on public.families, public.family_members, public.posts, public.post_media,
              public.comments, public.hearts, public.messages from anon;

-- Families: members can see their family; admins can rename it.
-- (Families are created only through create_family() below.)
create policy "members see their family" on public.families
  for select to authenticated using (public.is_member(id));
create policy "admins update their family" on public.families
  for update to authenticated using (public.is_admin(id)) with check (public.is_admin(id));
revoke update on public.families from authenticated;
grant update (name) on public.families to authenticated;

-- Members: see everyone in your families; add kid profiles you manage;
-- edit your own name or a kid profile you manage; admins can remove people.
create policy "members see their family members" on public.family_members
  for select to authenticated using (public.is_member(family_id));
create policy "members add kid profiles" on public.family_members
  for insert to authenticated with check (
    role = 'kid' and user_id is null
    and public.is_member(family_id)
    and managed_by = public.my_member_id(family_id)
  );
create policy "edit own or managed profile" on public.family_members
  for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin(family_id)
         or (role = 'kid' and managed_by = public.my_member_id(family_id)))
  with check (user_id = (select auth.uid()) or public.is_admin(family_id)
         or (role = 'kid' and managed_by = public.my_member_id(family_id)));
create policy "leave, or remove managed/any as admin" on public.family_members
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin(family_id)
         or (role = 'kid' and managed_by = public.my_member_id(family_id)));
-- Only these columns can be edited directly; roles can't be self-promoted.
revoke update on public.family_members from authenticated;
grant update (display_name, relationship, avatar_color) on public.family_members to authenticated;

-- Posts
create policy "members see posts" on public.posts
  for select to authenticated using (public.is_member(family_id));
create policy "members create own posts" on public.posts
  for insert to authenticated with check (author_id = public.my_member_id(family_id));
create policy "authors edit posts" on public.posts
  for update to authenticated
  using (author_id = public.my_member_id(family_id))
  with check (author_id = public.my_member_id(family_id));
create policy "authors or admins delete posts" on public.posts
  for delete to authenticated
  using (author_id = public.my_member_id(family_id) or public.is_admin(family_id));
revoke update on public.posts from authenticated;
grant update (body) on public.posts to authenticated;

-- Post photos/videos (rows that point at files in storage)
create policy "members see post media" on public.post_media
  for select to authenticated using (public.is_member(family_id));
create policy "authors attach media" on public.post_media
  for insert to authenticated with check (
    public.post_in_family(post_id, family_id)
    and exists (select 1 from public.posts p
                where p.id = post_id and p.author_id = public.my_member_id(p.family_id))
    and storage_path like family_id::text || '/%'
  );

-- Comments
create policy "members see comments" on public.comments
  for select to authenticated using (public.is_member(family_id));
create policy "members comment" on public.comments
  for insert to authenticated with check (
    author_id = public.my_member_id(family_id) and public.post_in_family(post_id, family_id)
  );
create policy "authors or admins delete comments" on public.comments
  for delete to authenticated
  using (author_id = public.my_member_id(family_id) or public.is_admin(family_id));

-- Hearts
create policy "members see hearts" on public.hearts
  for select to authenticated using (public.is_member(family_id));
create policy "members heart" on public.hearts
  for insert to authenticated with check (
    member_id = public.my_member_id(family_id) and public.post_in_family(post_id, family_id)
  );
create policy "members un-heart" on public.hearts
  for delete to authenticated using (member_id = public.my_member_id(family_id));

-- Chat
create policy "members see messages" on public.messages
  for select to authenticated using (public.is_member(family_id));
create policy "members send messages" on public.messages
  for insert to authenticated with check (author_id = public.my_member_id(family_id));
create policy "authors delete messages" on public.messages
  for delete to authenticated using (author_id = public.my_member_id(family_id));
revoke update on public.messages, public.comments, public.post_media from authenticated;

-- =====================================================================
-- Actions the app calls (run with extra rights, but check who is asking)
-- =====================================================================

-- Start a new family; the creator becomes its admin.
create function public.create_family(p_name text, p_display_name text, p_relationship text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fid uuid;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  insert into public.families (name, created_by)
    values (btrim(p_name), uid) returning id into fid;
  insert into public.family_members (family_id, user_id, display_name, relationship, role)
    values (fid, uid, btrim(p_display_name), nullif(btrim(p_relationship), ''), 'admin');
  return fid;
end;
$$;

-- What an invite link shows before you join (safe to call signed out).
create function public.get_invite(p_code text)
returns table (family_id uuid, family_name text, member_count int, member_limit int, already_member boolean)
language sql stable security definer set search_path = '' as $$
  select f.id, f.name,
         (select count(*)::int from public.family_members m where m.family_id = f.id),
         f.member_limit,
         exists (select 1 from public.family_members m
                 where m.family_id = f.id and m.user_id = (select auth.uid()))
  from public.families f
  where f.invite_code = p_code;
$$;

-- Join a family from an invite link.
create function public.join_family(p_code text, p_display_name text, p_relationship text)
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
  insert into public.family_members (family_id, user_id, display_name, relationship, role)
    values (fid, uid, btrim(p_display_name), nullif(btrim(p_relationship), ''), 'member');
  return fid;
end;
$$;

-- Admins can make a new invite link (the old one stops working).
create function public.reset_invite(p_family uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  code text;
begin
  if not public.is_admin(p_family) then raise exception 'NOT_ADMIN'; end if;
  update public.families
     set invite_code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)
   where id = p_family
   returning invite_code into code;
  return code;
end;
$$;

revoke execute on function public.create_family(text, text, text) from public, anon;
revoke execute on function public.join_family(text, text, text) from public, anon;
revoke execute on function public.reset_invite(uuid) from public, anon;
grant execute on function public.create_family(text, text, text) to authenticated;
grant execute on function public.join_family(text, text, text) to authenticated;
grant execute on function public.reset_invite(uuid) to authenticated;
grant execute on function public.get_invite(text) to anon, authenticated;

-- =====================================================================
-- Photo & video storage (private; files live under <family_id>/...)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'family-media', 'family-media', false, 52428800, -- 50 MB per file
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
        'video/mp4', 'video/quicktime', 'video/webm']
)
on conflict (id) do nothing;

create function public.can_access_media(object_name text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  fid uuid;
begin
  begin
    fid := split_part(object_name, '/', 1)::uuid;
  exception when others then
    return false;
  end;
  return public.is_member(fid);
end;
$$;

create policy "family members view media" on storage.objects
  for select to authenticated
  using (bucket_id = 'family-media' and public.can_access_media(name));
create policy "family members upload media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'family-media' and public.can_access_media(name));

-- =====================================================================
-- Live chat: stream new messages to family members' screens
-- =====================================================================
alter publication supabase_realtime add table public.messages;

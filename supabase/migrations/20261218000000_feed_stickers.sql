-- =====================================================================
-- FamJam: stickers in the home feed — sticker comments, and sticker
-- reactions on posts (one per person per post, next to the hearts).
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Run it once, after the friend groups file.
-- =====================================================================

-- Comments can be a sticker instead of words.
alter table public.comments alter column body set default '';
alter table public.comments drop constraint comments_body_check;
alter table public.comments
  add column sticker text check (char_length(sticker) <= 200),
  add column media_path text;
alter table public.comments
  add constraint comments_body_check check (char_length(body) <= 2000 and (sticker is not null or char_length(body) >= 1)),
  add constraint comments_media_in_family check (media_path is null or media_path like family_id::text || '/%');

-- Sticker reactions: each person can put one sticker on a post (and change it).
create table public.post_reactions (
  post_id     uuid not null references public.posts (id) on delete cascade,
  member_id   uuid not null references public.family_members (id) on delete cascade,
  family_id   uuid not null references public.families (id) on delete cascade,
  sticker     text not null check (char_length(sticker) <= 200),
  media_path  text check (media_path is null or media_path like family_id::text || '/%'),
  created_at  timestamptz not null default now(),
  primary key (post_id, member_id)
);
create index post_reactions_family_idx on public.post_reactions (family_id);
alter table public.post_reactions enable row level security;
revoke all on public.post_reactions from anon;
create policy "members see reactions" on public.post_reactions
  for select to authenticated using (public.is_member(family_id));
create policy "members react" on public.post_reactions
  for insert to authenticated with check (
    member_id = public.my_member_id(family_id) and public.post_in_family(post_id, family_id)
  );
create policy "members remove their reaction" on public.post_reactions
  for delete to authenticated using (member_id = public.my_member_id(family_id));
revoke update on public.post_reactions from authenticated;

-- Count reactions in the admin dashboard's feature list.
create function public.log_reaction()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.log_event(auth.uid(), new.family_id, 'sticker_reaction', '{}'::jsonb);
  return new;
end;
$$;
create trigger log_post_reactions after insert on public.post_reactions
  for each row execute function public.log_reaction();

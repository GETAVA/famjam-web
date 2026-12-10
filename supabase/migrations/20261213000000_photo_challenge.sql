-- =====================================================================
-- FamJam: weekly family photo challenge.
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Run it once, after the avatars file.
--
-- Each week has a prompt (chosen by the app). Entries are normal posts
-- tagged with the week; family members vote for a favorite entry.
-- =====================================================================

alter table public.posts
  add column challenge_week text check (challenge_week ~ '^\d{4}-W\d{2}$'),
  add column challenge_prompt text check (char_length(challenge_prompt) <= 120);
create index posts_family_challenge_idx on public.posts (family_id, challenge_week)
  where challenge_week is not null;

create table public.challenge_votes (
  family_id   uuid not null references public.families (id) on delete cascade,
  week        text not null check (week ~ '^\d{4}-W\d{2}$'),
  voter_id    uuid not null references public.family_members (id) on delete cascade,
  post_id     uuid not null references public.posts (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (family_id, week, voter_id)  -- one vote per person per week
);
create index challenge_votes_post_idx on public.challenge_votes (post_id);

alter table public.challenge_votes enable row level security;
revoke all on public.challenge_votes from anon;

-- A vote must be for an entry from the same family and week, and not your own.
create function public.valid_challenge_vote(pid uuid, fid uuid, wk text, voter uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.posts p
    where p.id = pid and p.family_id = fid and p.challenge_week = wk and p.author_id <> voter
  );
$$;

create policy "members see votes" on public.challenge_votes
  for select to authenticated using (public.is_member(family_id));
create policy "members vote" on public.challenge_votes
  for insert to authenticated with check (
    voter_id = public.my_member_id(family_id)
    and public.valid_challenge_vote(post_id, family_id, week, voter_id)
  );
create policy "members change their vote" on public.challenge_votes
  for delete to authenticated using (voter_id = public.my_member_id(family_id));
revoke update on public.challenge_votes from authenticated;

-- Track game activity for the admin dashboard.
create function public.log_challenge_entry()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.challenge_week is not null then
    perform public.log_event(auth.uid(), new.family_id, 'challenge_entry', jsonb_build_object('week', new.challenge_week));
  end if;
  return new;
end;
$$;
create function public.log_challenge_vote()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.log_event(auth.uid(), new.family_id, 'challenge_vote', jsonb_build_object('week', new.week));
  return new;
end;
$$;
create trigger log_challenge_entries after insert on public.posts
  for each row execute function public.log_challenge_entry();
create trigger log_challenge_votes after insert on public.challenge_votes
  for each row execute function public.log_challenge_vote();

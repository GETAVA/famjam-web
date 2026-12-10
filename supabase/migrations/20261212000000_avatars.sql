-- =====================================================================
-- FamJam: profile photos and icon avatars.
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Run it once, after the family limits file.
--
-- Photos are stored privately in each family's own folder
-- (<family_id>/avatars/...), so only that family can see them.
-- =====================================================================

alter table public.family_members
  add column avatar_path text,
  add column avatar_icon text;

alter table public.family_members
  add constraint avatar_path_in_family_folder
    check (avatar_path is null or avatar_path like family_id::text || '/avatars/%'),
  add constraint avatar_icon_known
    check (avatar_icon is null or avatar_icon in
      ('sun', 'star', 'heart', 'flower', 'leaf', 'paw', 'music', 'book', 'coffee', 'fish', 'moon', 'home'));

-- People (and parents for their kids) can change these on their own profiles.
grant update (display_name, relationship, avatar_color, avatar_path, avatar_icon)
  on public.family_members to authenticated;

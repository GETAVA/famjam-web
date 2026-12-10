-- =====================================================================
-- FamJam: free families can have up to 15 members (was 10).
-- Kid profiles count toward the limit.
--
-- How to run: Supabase → SQL Editor → New query → paste this whole file →
-- Run. Safe to run more than once.
-- =====================================================================

-- New families start with room for 15.
alter table public.families alter column member_limit set default 15;

-- Existing free families get the new limit too.
update public.families
   set member_limit = 15
 where plan = 'free' and member_limit < 15;

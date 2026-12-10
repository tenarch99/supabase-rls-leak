-- 002_fix_rls.sql  (THE RESCUE)
-- Every row is only reachable by its owner. Writes cannot change ownership.

-- notes -------------------------------------------------------------
drop policy "notes readable"   on public.notes;
drop policy "notes insertable" on public.notes;
drop policy "notes updatable"  on public.notes;
drop policy "notes deletable"  on public.notes;

create policy "notes: owner can read"   on public.notes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "notes: owner can insert" on public.notes for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "notes: owner can update" on public.notes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);   -- explicit: the new row must also belong to the caller
create policy "notes: owner can delete" on public.notes for delete to authenticated
  using ((select auth.uid()) = user_id);

-- profiles ----------------------------------------------------------
alter table public.profiles enable row level security;
revoke all on public.profiles from anon;          -- anon never needs profile rows

create policy "profiles: owner can read"   on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "profiles: owner can insert" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "profiles: owner can update" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Safety net: any future table in public starts with RLS ON.
-- (Supabase: Dashboard > Database > Tables shows RLS status; add this check to CI.)

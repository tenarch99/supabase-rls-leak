-- 001_init.sql  (AS SHIPPED BY THE FOUNDER / AI BUILDER)
create table public.profiles (
  id uuid primary key,
  email text not null,
  full_name text
);

create table public.notes (
  id bigserial primary key,
  user_id uuid not null,
  title text not null,
  body text
);

-- "Make it work" policies generated while debugging a 403.
alter table public.notes enable row level security;

create policy "notes readable"  on public.notes for select to authenticated using (true);
create policy "notes insertable" on public.notes for insert to authenticated with check (true);
create policy "notes updatable" on public.notes for update to authenticated using (auth.uid() = user_id);  -- this one is actually fine
create policy "notes deletable" on public.notes for delete to authenticated using (true);

-- profiles: RLS was never enabled, table is granted to anon for the signup form.
grant select, insert, update on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant usage, select on sequence public.notes_id_seq to authenticated;

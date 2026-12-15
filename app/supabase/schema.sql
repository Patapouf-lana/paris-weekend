-- Run once in Supabase → SQL Editor for the Paris à deux project.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.shared_trips (
  id uuid primary key default gen_random_uuid(),
  invite_hash text not null unique,
  data jsonb not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shared_trip_members (
  trip_id uuid not null references public.shared_trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

revoke all on public.shared_trips from anon, authenticated;
revoke all on public.shared_trip_members from anon, authenticated;
grant select, update (data, updated_by) on public.shared_trips to authenticated;
grant select on public.shared_trip_members to authenticated;

alter table public.shared_trips enable row level security;
alter table public.shared_trip_members enable row level security;
alter table public.shared_trips replica identity full;

create or replace function public.is_shared_trip_member(p_trip_id uuid)
returns boolean
language sql stable security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.shared_trip_members
    where trip_id = p_trip_id and user_id = auth.uid()
  );
$$;

revoke all on function public.is_shared_trip_member(uuid) from public;
grant execute on function public.is_shared_trip_member(uuid) to authenticated;

create policy "Members can read their trip"
  on public.shared_trips for select to authenticated
  using (public.is_shared_trip_member(id));

create policy "Members can update their trip"
  on public.shared_trips for update to authenticated
  using (public.is_shared_trip_member(id))
  with check (public.is_shared_trip_member(id));

create policy "Members can see their membership"
  on public.shared_trip_members for select to authenticated
  using (user_id = auth.uid() or public.is_shared_trip_member(trip_id));

create or replace function public.create_shared_trip(p_code text, p_data jsonb)
returns uuid
language plpgsql security definer
set search_path = public, auth, extensions
as $$
declare
  v_trip_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if length(trim(p_code)) < 8 then raise exception 'Invite code too short'; end if;

  insert into public.shared_trips (invite_hash, data, created_by, updated_by)
  values (encode(extensions.digest(upper(trim(p_code)), 'sha256'), 'hex'), p_data, auth.uid(), auth.uid())
  returning id into v_trip_id;

  insert into public.shared_trip_members (trip_id, user_id)
  values (v_trip_id, auth.uid());

  return v_trip_id;
end;
$$;

create or replace function public.join_shared_trip(p_code text)
returns uuid
language plpgsql security definer
set search_path = public, auth, extensions
as $$
declare
  v_trip_id uuid;
  v_member_count integer;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select id into v_trip_id from public.shared_trips
  where invite_hash = encode(extensions.digest(upper(trim(p_code)), 'sha256'), 'hex');
  if v_trip_id is null then raise exception 'Invalid invite code'; end if;

  select count(*) into v_member_count from public.shared_trip_members where trip_id = v_trip_id;
  if v_member_count >= 2 and not public.is_shared_trip_member(v_trip_id) then
    raise exception 'This trip already has two members';
  end if;

  insert into public.shared_trip_members (trip_id, user_id)
  values (v_trip_id, auth.uid())
  on conflict (trip_id, user_id) do nothing;

  return v_trip_id;
end;
$$;

revoke all on function public.create_shared_trip(text, jsonb) from public;
revoke all on function public.join_shared_trip(text) from public;
grant execute on function public.create_shared_trip(text, jsonb) to authenticated;
grant execute on function public.join_shared_trip(text) to authenticated;

create or replace function public.touch_shared_trip_updated_at()
returns trigger language plpgsql set search_path = public
as $$ begin new.updated_at = now(); return new; end; $$;

drop trigger if exists shared_trips_updated_at on public.shared_trips;
create trigger shared_trips_updated_at before update on public.shared_trips
for each row execute function public.touch_shared_trip_updated_at();

do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shared_trips'
  ) then
    execute 'alter publication supabase_realtime add table public.shared_trips';
  end if;
end $$;

-- Shared public carnet for every visitor to the published app.
-- Anyone who can open the site can read and modify this single row.
create table if not exists public.paris_shared_state (
  id integer primary key default 1 check (id = 1),
  data jsonb not null
);

alter table public.paris_shared_state enable row level security;
alter table public.paris_shared_state replica identity full;
grant select, insert, update on public.paris_shared_state to anon, authenticated;

drop policy if exists "Anyone can read the shared carnet" on public.paris_shared_state;
create policy "Anyone can read the shared carnet"
  on public.paris_shared_state for select to anon, authenticated
  using (true);

drop policy if exists "Anyone can create the shared carnet" on public.paris_shared_state;
create policy "Anyone can create the shared carnet"
  on public.paris_shared_state for insert to anon, authenticated
  with check (id = 1);

drop policy if exists "Anyone can update the shared carnet" on public.paris_shared_state;
create policy "Anyone can update the shared carnet"
  on public.paris_shared_state for update to anon, authenticated
  using (true)
  with check (id = 1);

do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'paris_shared_state'
  ) then
    execute 'alter publication supabase_realtime add table public.paris_shared_state';
  end if;
end $$;

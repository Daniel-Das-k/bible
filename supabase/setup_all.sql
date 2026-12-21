-- Everything in one file for the Supabase SQL editor: paste all of it and press Run.
-- (Same as the two files in supabase/migrations, in order.)

-- Bible Reels: initial schema
-- Run this in the Supabase dashboard (SQL Editor) or with `supabase db push`.

-- ─── Reels (public, read-only for app users) ─────────────────────────────────
create table public.reels (
  id            text primary key,            -- slug, e.g. 'david-goliath'
  title         text not null,
  story         text not null,               -- one-line caption
  book          smallint not null check (book between 1 and 66),
  chapter       smallint not null check (chapter > 0),
  verse_start   smallint not null check (verse_start > 0),
  verse_end     smallint,
  video_url     text not null,               -- public URL (Supabase Storage 'reels' bucket)
  thumbnail_url text,
  color         text,                        -- hex card color, e.g. '#3B6E8F'
  sort_order    integer not null default 0,
  published     boolean not null default true,
  created_at    timestamptz not null default now()
);

alter table public.reels enable row level security;
create policy "Reels are public" on public.reels
  for select using (published);

-- ─── Profiles ────────────────────────────────────────────────────────────────
create table public.profiles (
  id           uuid primary key references auth.users on delete cascade,
  display_name text,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;
create policy "Read own profile"   on public.profiles for select using (auth.uid() = id);
create policy "Update own profile" on public.profiles for update using (auth.uid() = id);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Likes ───────────────────────────────────────────────────────────────────
-- reel_id is not a foreign key so likes on placeholder reels don't fail.
create table public.likes (
  user_id    uuid not null references auth.users on delete cascade,
  reel_id    text not null,                  -- card key, e.g. 'story:noah' or 'verse:john-3-16'
  created_at timestamptz not null default now(),
  primary key (user_id, reel_id)
);

alter table public.likes enable row level security;
create policy "Own likes" on public.likes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── Saves (reels and verses) ────────────────────────────────────────────────
create table public.saves (
  user_id    uuid not null references auth.users on delete cascade,
  kind       text not null default 'card' check (kind in ('card', 'reel', 'verse')),
  item_id    text not null,                  -- card key: 'verse:ps-23', 'prayer:lords-prayer', 'story:noah', 'ref:43:3:16'
  created_at timestamptz not null default now(),
  primary key (user_id, kind, item_id)
);

alter table public.saves enable row level security;
create policy "Own saves" on public.saves
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Public like counts per reel (for showing "1.2K" later without exposing who liked).
create view public.reel_like_counts with (security_invoker = false) as
  select reel_id, count(*)::int as likes from public.likes group by reel_id;
grant select on public.reel_like_counts to anon, authenticated;

-- ─── Account deletion (required by App Store guideline 5.1.1(v)) ─────────────
create function public.delete_user() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_user() from public, anon;
grant execute on function public.delete_user() to authenticated;

-- ─── Storage bucket for cartoon videos + thumbnails ──────────────────────────
insert into storage.buckets (id, name, public) values ('reels', 'reels', true)
  on conflict (id) do nothing;

-- Sync for everything personal (notes, highlights, prayer journal, progress)
-- and "Read together" rooms.

-- ─── Notes on cards and verses ───────────────────────────────────────────────
create table public.notes (
  user_id    uuid not null references auth.users on delete cascade,
  key        text not null,                   -- same card key as likes/saves
  text       text not null check (char_length(text) <= 4000),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.notes enable row level security;
create policy "Own notes" on public.notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── Verse highlights ────────────────────────────────────────────────────────
create table public.highlights (
  user_id    uuid not null references auth.users on delete cascade,
  ref        text not null,                   -- 'book:chapter:verse', e.g. '43:3:16'
  color      text not null check (color in ('gold', 'green', 'blue', 'rose')),
  updated_at timestamptz not null default now(),
  primary key (user_id, ref)
);
alter table public.highlights enable row level security;
create policy "Own highlights" on public.highlights
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── Prayer journal ──────────────────────────────────────────────────────────
create table public.journal (
  user_id     uuid not null references auth.users on delete cascade,
  id          text not null,                  -- generated on the device
  text        text not null check (char_length(text) <= 4000),
  ref         text,                           -- optional 'book:chapter:verse'
  answered_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.journal enable row level security;
create policy "Own journal" on public.journal
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ─── Progress (streak, totals, last read) as one small document ─────────────
create table public.progress (
  user_id    uuid primary key references auth.users on delete cascade,
  data       jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
create policy "Own progress" on public.progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Profiles: allow users to insert their own row (if the trigger missed it).
create policy "Insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- ─── Read together ───────────────────────────────────────────────────────────
create table public.rooms (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  host_id    uuid not null references auth.users on delete cascade,
  book       smallint not null default 43 check (book between 1 and 66),
  chapter    smallint not null default 1 check (chapter > 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create table public.room_members (
  room_id   uuid not null references public.rooms on delete cascade,
  user_id   uuid not null references auth.users on delete cascade,
  name      text,
  banned    boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table public.reports (
  id          bigint generated always as identity primary key,
  reporter_id uuid not null references auth.users on delete cascade,
  reported_id uuid not null,
  room_code   text,
  reason      text,
  created_at  timestamptz not null default now()
);

alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.reports enable row level security;

create function public.is_room_member(r uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_members m
                 where m.room_id = r and m.user_id = auth.uid() and not m.banned);
$$;

create policy "Members see their rooms" on public.rooms
  for select using (host_id = auth.uid() or public.is_room_member(id));
create policy "Host updates room" on public.rooms
  for update using (host_id = auth.uid());
create policy "Host deletes room" on public.rooms
  for delete using (host_id = auth.uid());

create policy "Members see members" on public.room_members
  for select using (public.is_room_member(room_id)
    or exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid()));
create policy "Host bans members" on public.room_members
  for update using (exists (select 1 from public.rooms r where r.id = room_id and r.host_id = auth.uid()));
create policy "Leave room" on public.room_members
  for delete using (user_id = auth.uid());

create policy "File a report" on public.reports
  for insert with check (reporter_id = auth.uid());

-- Joining goes through this function so codes can't be listed or guessed via selects.
create function public.join_room(p_code text, p_name text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
begin
  if auth.uid() is null then raise exception 'Sign in to read together'; end if;
  select * into r from public.rooms where code = upper(p_code) and expires_at > now();
  if r.id is null then raise exception 'That code has expired or does not exist'; end if;
  if exists (select 1 from public.room_members where room_id = r.id and user_id = auth.uid() and banned) then
    raise exception 'You can''t join this room';
  end if;
  insert into public.room_members (room_id, user_id, name) values (r.id, auth.uid(), left(p_name, 40))
    on conflict (room_id, user_id) do update set name = excluded.name;
  return r;
end $$;
revoke execute on function public.join_room(text, text) from public, anon;
grant execute on function public.join_room(text, text) to authenticated;

create function public.create_room(p_book smallint, p_chapter smallint, p_name text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  r public.rooms;
  c text;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  -- no 0/O/1/I
begin
  if auth.uid() is null then raise exception 'Sign in to read together'; end if;
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.rooms where code = c);
  end loop;
  insert into public.rooms (code, host_id, book, chapter) values (c, auth.uid(), p_book, p_chapter)
    returning * into r;
  insert into public.room_members (room_id, user_id, name) values (r.id, auth.uid(), left(p_name, 40));
  return r;
end $$;
revoke execute on function public.create_room(smallint, smallint, text) from public, anon;
grant execute on function public.create_room(smallint, smallint, text) to authenticated;

-- Realtime: only room members may use the private channel 'room:<CODE>'.
create policy "Room members use the room channel" on realtime.messages
  for all to authenticated
  using (exists (select 1 from public.rooms r
                 where 'room:' || r.code = (select realtime.topic())
                   and public.is_room_member(r.id)))
  with check (exists (select 1 from public.rooms r
                      where 'room:' || r.code = (select realtime.topic())
                        and public.is_room_member(r.id)));

-- Scarlet Thread: each reel links an Old Testament moment to its New Testament echo,
-- sits in a season/episode order, and carries feed topics.
alter table public.reels
  add column if not exists season           smallint,
  add column if not exists episode          smallint,
  add column if not exists echo_book        smallint check (echo_book between 1 and 66),
  add column if not exists echo_chapter     smallint check (echo_chapter > 0),
  add column if not exists echo_verse_start smallint check (echo_verse_start > 0),
  add column if not exists echo_verse_end   smallint,
  add column if not exists topics           text[] not null default '{}';

create index if not exists reels_order on public.reels (season, episode);

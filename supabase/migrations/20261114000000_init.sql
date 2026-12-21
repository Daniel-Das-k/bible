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

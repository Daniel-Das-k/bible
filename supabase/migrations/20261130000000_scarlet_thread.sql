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

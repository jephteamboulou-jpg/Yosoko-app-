create table public.catalog_works (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) > 0),
  japanese_title text not null default '',
  format text not null check (format in ('Anime', 'Manga', 'Webtoon', 'Light Novel')),
  creator text not null default '',
  genres text not null default '',
  rating numeric(2, 1) check (rating is null or rating between 0 and 5),
  total_units integer not null default 0 check (total_units >= 0),
  unit_name text not null check (unit_name in ('ép.', 'ch.', 'vol.')),
  synopsis text not null default '',
  cover_image_url text,
  cover_palette text not null default 'violet'
    check (cover_palette in ('violet', 'blue', 'rose')),
  created_at timestamptz not null default now()
);

create index catalog_works_title_idx on public.catalog_works (title);

alter table public.catalog_works enable row level security;
revoke insert, update, delete, truncate, references, trigger
  on public.catalog_works from anon, authenticated;
grant select on public.catalog_works to authenticated;
grant all on public.catalog_works to service_role;

create policy catalog_works_read_authenticated
  on public.catalog_works
  for select
  to authenticated
  using (true);

create table public.user_work_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  work_id uuid not null references public.catalog_works (id) on delete cascade,
  current_units integer not null default 0 check (current_units >= 0),
  in_watchlist boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, work_id)
);

alter table public.user_work_progress enable row level security;
revoke all on public.user_work_progress from anon;
grant select, insert, update, delete on public.user_work_progress to authenticated;

create policy user_work_progress_read_own
  on public.user_work_progress
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy user_work_progress_insert_own
  on public.user_work_progress
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy user_work_progress_update_own
  on public.user_work_progress
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy user_work_progress_delete_own
  on public.user_work_progress
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

create table public.post_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('Publication', 'Critique', 'Extrait LN', 'Fanart', 'Vidéo')),
  format text not null check (format in ('Anime', 'Manga', 'Webtoon', 'Light Novel')),
  work_title text not null default '',
  content text not null,
  portal_id uuid,
  rating integer check (rating is null or rating between 1 and 5),
  has_spoiler boolean not null default false,
  quote_excerpt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index post_drafts_user_updated_idx
  on public.post_drafts (user_id, updated_at desc);

alter table public.post_drafts enable row level security;
revoke all on public.post_drafts from anon;
grant select, insert, update, delete on public.post_drafts to authenticated;

create policy post_drafts_read_own
  on public.post_drafts
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy post_drafts_insert_own
  on public.post_drafts
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy post_drafts_update_own
  on public.post_drafts
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy post_drafts_delete_own
  on public.post_drafts
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

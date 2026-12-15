create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique,
  display_name text not null,
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portals (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users (id) on delete restrict,
  name text not null,
  work_title text not null,
  format text not null check (format in ('Anime', 'Manga', 'Webtoon', 'Light Novel')),
  description text not null,
  banner_url text,
  accent text not null default 'violet' check (accent in ('violet', 'blue', 'rose')),
  level integer not null default 1 check (level > 0),
  xp integer not null default 0 check (xp >= 0),
  next_level_xp integer not null default 500 check (next_level_xp > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.portal_members (
  portal_id uuid not null references public.portals (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('creator', 'admin', 'moderator', 'member')),
  joined_at timestamptz not null default now(),
  primary key (portal_id, user_id)
);

create table if not exists public.portal_rules (
  id uuid primary key default gen_random_uuid(),
  portal_id uuid not null references public.portals (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  unique (portal_id, body)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  portal_id uuid references public.portals (id) on delete set null,
  kind text not null check (kind in ('Publication', 'Critique', 'Extrait LN', 'Fanart', 'Vidéo')),
  format text not null check (format in ('Anime', 'Manga', 'Webtoon', 'Light Novel')),
  work_title text,
  content text not null default '',
  rating integer check (rating between 1 and 5),
  has_spoiler boolean not null default false,
  image_url text,
  video_url text,
  quote_excerpt text,
  created_at timestamptz not null default now(),
  constraint posts_have_content check (
    length(trim(content)) > 0 or image_url is not null or video_url is not null or quote_excerpt is not null
  )
);

create table if not exists public.post_reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reaction_id text not null,
  label text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, reaction_id)
);

create table if not exists public.post_favorites (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  parent_comment_id uuid references public.comments (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.comment_reactions (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists public.post_polls (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null unique references public.posts (id) on delete cascade,
  question text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.post_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.post_polls (id) on delete cascade,
  label text not null,
  position integer not null,
  unique (poll_id, position),
  unique (poll_id, id)
);

create table if not exists public.post_poll_votes (
  poll_id uuid not null references public.post_polls (id) on delete cascade,
  option_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id),
  foreign key (poll_id, option_id) references public.post_poll_options (poll_id, id) on delete cascade
);

create table if not exists public.portal_events (
  id uuid primary key default gen_random_uuid(),
  portal_id uuid not null references public.portals (id) on delete cascade,
  title text not null,
  date_label text not null,
  description text not null,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.portal_event_participations (
  event_id uuid not null references public.portal_events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table if not exists public.portal_polls (
  id uuid primary key default gen_random_uuid(),
  portal_id uuid not null references public.portals (id) on delete cascade,
  question text not null,
  ends_at timestamptz,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.portal_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.portal_polls (id) on delete cascade,
  label text not null,
  position integer not null,
  unique (poll_id, position),
  unique (poll_id, id)
);

create table if not exists public.portal_poll_votes (
  poll_id uuid not null references public.portal_polls (id) on delete cascade,
  option_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id),
  foreign key (poll_id, option_id) references public.portal_poll_options (poll_id, id) on delete cascade
);

create table if not exists public.portal_xp_events (
  id bigint generated always as identity primary key,
  portal_id uuid not null references public.portals (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  source_key text not null,
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (portal_id, user_id, source_key)
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_portal_created_idx on public.posts (portal_id, created_at desc);
create index if not exists comments_post_created_idx on public.comments (post_id, created_at);
create index if not exists portal_events_portal_idx on public.portal_events (portal_id);
create index if not exists portal_polls_portal_idx on public.portal_polls (portal_id);

create or replace function public.is_portal_manager(p_portal_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.portals p
    where p.id = p_portal_id
      and (
        p.creator_id = auth.uid()
        or exists (
          select 1
          from public.portal_members m
          where m.portal_id = p.id
            and m.user_id = auth.uid()
            and m.role in ('admin', 'moderator')
        )
      )
  );
$$;

create or replace function public.can_delete_portal_member(
  p_portal_id uuid,
  p_target_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.portals p
    join public.portal_members target
      on target.portal_id = p.id
     and target.user_id = p_target_user_id
    where p.id = p_portal_id
      and p_target_user_id <> p.creator_id
      and target.role <> 'creator'
      and (
        p.creator_id = auth.uid()
        or p_target_user_id = auth.uid()
        or (
          target.role = 'member'
          and exists (
            select 1
            from public.portal_members actor
            where actor.portal_id = p.id
              and actor.user_id = auth.uid()
              and actor.role in ('admin', 'moderator')
          )
        )
      )
  );
$$;

create or replace function public.award_portal_xp(
  p_portal_id uuid,
  p_user_id uuid,
  p_source_key text,
  p_amount integer
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  inserted_id bigint;
  remaining_xp integer;
  current_level integer;
  threshold integer;
begin
  if auth.uid() is null or auth.uid() <> p_user_id or p_amount <= 0 or length(p_source_key) > 200 then
    raise exception 'Invalid XP award request' using errcode = '42501';
  end if;

  insert into public.portal_xp_events (portal_id, user_id, source_key, amount)
  values (p_portal_id, p_user_id, p_source_key, p_amount)
  on conflict (portal_id, user_id, source_key) do nothing
  returning id into inserted_id;

  if inserted_id is null then
    return false;
  end if;

  update public.portals
  set xp = xp + p_amount
  where id = p_portal_id
  returning xp, level, next_level_xp into remaining_xp, current_level, threshold;

  if not found then
    raise exception 'Portal not found';
  end if;

  while remaining_xp >= threshold loop
    remaining_xp := remaining_xp - threshold;
    current_level := current_level + 1;
    threshold := round(threshold * 1.25);
  end loop;

  update public.portals
  set xp = remaining_xp, level = current_level, next_level_xp = threshold
  where id = p_portal_id;
  return true;
end;
$$;

create or replace function public.set_portal_member_role(p_portal_id uuid, p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  portal_creator_id uuid;
  actor_role text;
  target_role text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('admin', 'moderator', 'member') then
    raise exception 'Invalid member role';
  end if;

  select p.creator_id, actor.role
  into portal_creator_id, actor_role
  from public.portals p
  left join public.portal_members actor
    on actor.portal_id = p.id and actor.user_id = auth.uid()
  where p.id = p_portal_id;
  if not found then raise exception 'Portal not found'; end if;
  if auth.uid() <> portal_creator_id
     and coalesce(actor_role, '') not in ('admin', 'moderator') then
    raise exception 'Portal manager required' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id = portal_creator_id then
    raise exception 'The portal creator role cannot be changed' using errcode = '42501';
  end if;

  select role into target_role
  from public.portal_members
  where portal_id = p_portal_id and user_id = p_user_id
  for update;
  if not found then raise exception 'Portal member not found'; end if;
  if target_role = 'creator' then
    raise exception 'The portal creator role cannot be changed' using errcode = '42501';
  end if;
  if p_user_id = auth.uid()
     and p_role in ('admin', 'moderator')
     and auth.uid() <> portal_creator_id then
    raise exception 'Users cannot assign themselves a privileged role' using errcode = '42501';
  end if;
  if auth.uid() <> portal_creator_id
     and (target_role <> 'member' or p_role <> 'member') then
    raise exception 'Only the portal creator can manage privileged roles' using errcode = '42501';
  end if;

  update public.portal_members set role = p_role
  where portal_id = p_portal_id and user_id = p_user_id;
end;
$$;

create or replace function public.create_portal(
  p_name text,
  p_work_title text,
  p_format text,
  p_description text,
  p_banner_url text,
  p_accent text,
  p_first_rule text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  new_portal_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  insert into public.portals (creator_id, name, work_title, format, description, banner_url, accent)
  values (auth.uid(), trim(p_name), trim(p_work_title), p_format, trim(p_description), p_banner_url, p_accent)
  returning id into new_portal_id;
  insert into public.portal_members (portal_id, user_id, role)
  values (new_portal_id, auth.uid(), 'creator');
  if nullif(trim(p_first_rule), '') is not null then
    insert into public.portal_rules (portal_id, body) values (new_portal_id, trim(p_first_rule));
  end if;
  perform public.award_portal_xp(new_portal_id, auth.uid(), 'portal:create', 120);
  return new_portal_id;
end;
$$;

create or replace function public.create_post(
  p_kind text,
  p_format text,
  p_work_title text,
  p_content text,
  p_portal_id uuid default null,
  p_rating integer default null,
  p_has_spoiler boolean default false,
  p_image_url text default null,
  p_video_url text default null,
  p_quote_excerpt text default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  new_post_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_portal_id is not null and not exists (
    select 1 from public.portal_members where portal_id = p_portal_id and user_id = auth.uid()
  ) then raise exception 'Join the portal before posting' using errcode = '42501'; end if;
  insert into public.posts (author_id, portal_id, kind, format, work_title, content, rating, has_spoiler, image_url, video_url, quote_excerpt)
  values (auth.uid(), p_portal_id, p_kind, p_format, p_work_title, trim(p_content), p_rating, p_has_spoiler, p_image_url, p_video_url, p_quote_excerpt)
  returning id into new_post_id;
  if p_portal_id is not null then
    perform public.award_portal_xp(p_portal_id, auth.uid(), 'post:' || new_post_id::text, 35);
  end if;
  return new_post_id;
end;
$$;

create or replace function public.toggle_post_reaction(p_post_id uuid, p_reaction_id text, p_label text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  reaction_removed boolean;
  target_portal uuid;
  target_author uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_reaction_id not in ('like', 'r-sugoi', 'r-emu', 'r-hype') then
    raise exception 'Unsupported reaction';
  end if;
  p_label := case p_reaction_id
    when 'like' then 'J’aime'
    when 'r-sugoi' then '最高'
    when 'r-emu' then 'Ému'
    when 'r-hype' then 'Hypé'
  end;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':' || p_post_id::text || ':' || p_reaction_id, 0));
  select portal_id, author_id into target_portal, target_author from public.posts where id = p_post_id;
  if not found then raise exception 'Post not found'; end if;
  delete from public.post_reactions where post_id = p_post_id and user_id = auth.uid() and reaction_id = p_reaction_id;
  reaction_removed := found;
  if reaction_removed then return false; end if;
  insert into public.post_reactions (post_id, user_id, reaction_id, label)
  values (p_post_id, auth.uid(), p_reaction_id, p_label);
  if target_portal is not null and target_author <> auth.uid() then
    perform public.award_portal_xp(target_portal, auth.uid(), 'engagement:' || p_post_id::text, 10);
  end if;
  return true;
end;
$$;

create or replace function public.toggle_comment_reaction(p_comment_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':' || p_comment_id::text, 0));
  delete from public.comment_reactions where comment_id = p_comment_id and user_id = auth.uid();
  if found then return false; end if;
  insert into public.comment_reactions (comment_id, user_id) values (p_comment_id, auth.uid());
  return true;
end;
$$;

create or replace function public.create_comment(p_post_id uuid, p_parent_comment_id uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  new_comment_id uuid;
  target_portal uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  select portal_id into target_portal from public.posts where id = p_post_id;
  if not found then raise exception 'Post not found'; end if;
  if p_parent_comment_id is not null and not exists (
    select 1 from public.comments where id = p_parent_comment_id and post_id = p_post_id and parent_comment_id is null
  ) then raise exception 'Invalid reply target'; end if;
  insert into public.comments (post_id, parent_comment_id, author_id, body)
  values (p_post_id, p_parent_comment_id, auth.uid(), trim(p_body))
  returning id into new_comment_id;
  if target_portal is not null then
    perform public.award_portal_xp(
      target_portal, auth.uid(),
      case when p_parent_comment_id is null then 'comment:' else 'reply:' end || p_post_id::text,
      case when p_parent_comment_id is null then 15 else 12 end
    );
  end if;
  return new_comment_id;
end;
$$;

create or replace function public.vote_post_poll(p_poll_id uuid, p_option_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':' || p_poll_id::text, 0));
  if not exists (select 1 from public.post_poll_options where poll_id = p_poll_id and id = p_option_id) then
    raise exception 'Invalid poll option';
  end if;
  insert into public.post_poll_votes (poll_id, option_id, user_id)
  values (p_poll_id, p_option_id, auth.uid())
  on conflict (poll_id, user_id) do update set option_id = excluded.option_id, created_at = now();
end;
$$;

create or replace function public.toggle_portal_membership(p_portal_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  portal_creator_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':' || p_portal_id::text || ':membership', 0));
  select creator_id into portal_creator_id
  from public.portals
  where id = p_portal_id;
  if not found then raise exception 'Portal not found'; end if;
  if portal_creator_id = auth.uid() then
    raise exception 'Portal creator cannot leave' using errcode = '42501';
  end if;
  if exists (select 1 from public.portal_members where portal_id = p_portal_id and user_id = auth.uid()) then
    delete from public.portal_members where portal_id = p_portal_id and user_id = auth.uid();
    return false;
  end if;
  insert into public.portal_members (portal_id, user_id) values (p_portal_id, auth.uid());
  return true;
end;
$$;

create or replace function public.toggle_event_participation(p_event_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  target_portal uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':' || p_event_id::text, 0));
  select portal_id into target_portal from public.portal_events where id = p_event_id;
  if not found then raise exception 'Event not found'; end if;
  if exists (select 1 from public.portal_event_participations where event_id = p_event_id and user_id = auth.uid()) then
    delete from public.portal_event_participations where event_id = p_event_id and user_id = auth.uid();
    return false;
  end if;
  insert into public.portal_event_participations (event_id, user_id) values (p_event_id, auth.uid());
  perform public.award_portal_xp(target_portal, auth.uid(), 'event:' || p_event_id::text, 20);
  return true;
end;
$$;

create or replace function public.vote_portal_poll(p_poll_id uuid, p_option_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  target_portal uuid;
  is_new_vote boolean;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || ':' || p_poll_id::text, 0));
  select portal_id into target_portal from public.portal_polls where id = p_poll_id;
  if not found or not exists (select 1 from public.portal_poll_options where poll_id = p_poll_id and id = p_option_id) then
    raise exception 'Invalid portal poll option';
  end if;
  is_new_vote := not exists (select 1 from public.portal_poll_votes where poll_id = p_poll_id and user_id = auth.uid());
  insert into public.portal_poll_votes (poll_id, option_id, user_id)
  values (p_poll_id, p_option_id, auth.uid())
  on conflict (poll_id, user_id) do update set option_id = excluded.option_id, created_at = now();
  if is_new_vote then
    perform public.award_portal_xp(target_portal, auth.uid(), 'portal-poll:' || p_poll_id::text, 15);
  end if;
  return is_new_vote;
end;
$$;

create or replace function public.create_portal_event(
  p_portal_id uuid, p_title text, p_date_label text, p_description text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare new_event_id uuid;
begin
  if auth.uid() is null or not public.is_portal_manager(p_portal_id) then
    raise exception 'Portal manager required' using errcode = '42501';
  end if;
  insert into public.portal_events (portal_id, title, date_label, description, created_by)
  values (p_portal_id, trim(p_title), trim(p_date_label), trim(p_description), auth.uid())
  returning id into new_event_id;
  insert into public.portal_event_participations (event_id, user_id) values (new_event_id, auth.uid());
  perform public.award_portal_xp(p_portal_id, auth.uid(), 'event-created:' || new_event_id::text, 25);
  return new_event_id;
end;
$$;

create or replace function public.create_portal_poll(
  p_portal_id uuid, p_question text, p_option_a text, p_option_b text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare new_poll_id uuid;
begin
  if auth.uid() is null or not public.is_portal_manager(p_portal_id) then
    raise exception 'Portal manager required' using errcode = '42501';
  end if;
  insert into public.portal_polls (portal_id, question, created_by)
  values (p_portal_id, trim(p_question), auth.uid())
  returning id into new_poll_id;
  insert into public.portal_poll_options (poll_id, label, position)
  values (new_poll_id, trim(p_option_a), 1), (new_poll_id, trim(p_option_b), 2);
  perform public.award_portal_xp(p_portal_id, auth.uid(), 'portal-poll-created:' || new_poll_id::text, 20);
  return new_poll_id;
end;
$$;

create or replace function public.update_portal_info(p_portal_id uuid, p_name text, p_description text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null or not public.is_portal_manager(p_portal_id) then
    raise exception 'Portal manager required' using errcode = '42501';
  end if;
  update public.portals set name = trim(p_name), description = trim(p_description)
  where id = p_portal_id;
  if not found then raise exception 'Portal not found'; end if;
end;
$$;

alter table public.profiles enable row level security;
alter table public.portals enable row level security;
alter table public.portal_members enable row level security;
alter table public.portal_rules enable row level security;
alter table public.posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.post_favorites enable row level security;
alter table public.comments enable row level security;
alter table public.comment_reactions enable row level security;
alter table public.post_polls enable row level security;
alter table public.post_poll_options enable row level security;
alter table public.post_poll_votes enable row level security;
alter table public.portal_events enable row level security;
alter table public.portal_event_participations enable row level security;
alter table public.portal_polls enable row level security;
alter table public.portal_poll_options enable row level security;
alter table public.portal_poll_votes enable row level security;
alter table public.portal_xp_events enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select to authenticated using (true);
create policy "Users manage their own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users update their own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Portals are publicly readable" on public.portals for select to authenticated using (true);
create policy "Members are publicly readable" on public.portal_members for select to authenticated using (true);
create policy "Managers delete portal members" on public.portal_members for delete to authenticated
using (public.can_delete_portal_member(portal_id, user_id));
create policy "Rules are publicly readable" on public.portal_rules for select to authenticated using (true);
create policy "Managers manage portal rules" on public.portal_rules for all to authenticated using (public.is_portal_manager(portal_id)) with check (public.is_portal_manager(portal_id));

create policy "Posts are publicly readable" on public.posts for select to authenticated using (true);
create policy "Authors update own posts" on public.posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "Authors delete own posts" on public.posts for delete to authenticated using (author_id = auth.uid());
create policy "Reactions are publicly readable" on public.post_reactions for select to authenticated using (true);
create policy "Users read own favorites" on public.post_favorites for select to authenticated using (user_id = auth.uid());
create policy "Users add own favorites" on public.post_favorites for insert to authenticated with check (user_id = auth.uid());
create policy "Users remove own favorites" on public.post_favorites for delete to authenticated using (user_id = auth.uid());
create policy "Comments are publicly readable" on public.comments for select to authenticated using (true);
create policy "Authors update own comments" on public.comments for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "Authors delete own comments" on public.comments for delete to authenticated using (author_id = auth.uid());
create policy "Comment reactions are publicly readable" on public.comment_reactions for select to authenticated using (true);
create policy "Post polls are publicly readable" on public.post_polls for select to authenticated using (true);
create policy "Post poll options are publicly readable" on public.post_poll_options for select to authenticated using (true);
create policy "Post poll votes are publicly readable" on public.post_poll_votes for select to authenticated using (true);
create policy "Portal events are publicly readable" on public.portal_events for select to authenticated using (true);
create policy "Managers update portal events" on public.portal_events for update to authenticated using (public.is_portal_manager(portal_id)) with check (public.is_portal_manager(portal_id));
create policy "Managers delete portal events" on public.portal_events for delete to authenticated using (public.is_portal_manager(portal_id));
create policy "Event participations are publicly readable" on public.portal_event_participations for select to authenticated using (true);
create policy "Portal polls are publicly readable" on public.portal_polls for select to authenticated using (true);
create policy "Portal poll options are publicly readable" on public.portal_poll_options for select to authenticated using (true);
create policy "Portal poll votes are publicly readable" on public.portal_poll_votes for select to authenticated using (true);
create policy "XP history is visible to its member" on public.portal_xp_events for select to authenticated using (user_id = auth.uid());

revoke all on function public.award_portal_xp(uuid, uuid, text, integer) from public, anon, authenticated;
revoke all on function public.is_portal_manager(uuid) from public, anon;
revoke all on function public.can_delete_portal_member(uuid, uuid) from public, anon;
revoke all on function public.create_portal(text, text, text, text, text, text, text) from public, anon;
revoke all on function public.create_post(text, text, text, text, uuid, integer, boolean, text, text, text) from public, anon;
revoke all on function public.toggle_post_reaction(uuid, text, text) from public, anon;
revoke all on function public.toggle_comment_reaction(uuid) from public, anon;
revoke all on function public.create_comment(uuid, uuid, text) from public, anon;
revoke all on function public.vote_post_poll(uuid, uuid) from public, anon;
revoke all on function public.toggle_portal_membership(uuid) from public, anon;
revoke all on function public.toggle_event_participation(uuid) from public, anon;
revoke all on function public.vote_portal_poll(uuid, uuid) from public, anon;
revoke all on function public.create_portal_event(uuid, text, text, text) from public, anon;
revoke all on function public.create_portal_poll(uuid, text, text, text) from public, anon;
revoke all on function public.update_portal_info(uuid, text, text) from public, anon;
revoke all on function public.set_portal_member_role(uuid, uuid, text) from public, anon;
grant execute on function public.create_portal(text, text, text, text, text, text, text) to authenticated;
grant execute on function public.create_post(text, text, text, text, uuid, integer, boolean, text, text, text) to authenticated;
grant execute on function public.toggle_post_reaction(uuid, text, text) to authenticated;
grant execute on function public.toggle_comment_reaction(uuid) to authenticated;
grant execute on function public.create_comment(uuid, uuid, text) to authenticated;
grant execute on function public.vote_post_poll(uuid, uuid) to authenticated;
grant execute on function public.toggle_portal_membership(uuid) to authenticated;
grant execute on function public.toggle_event_participation(uuid) to authenticated;
grant execute on function public.vote_portal_poll(uuid, uuid) to authenticated;
grant execute on function public.create_portal_event(uuid, text, text, text) to authenticated;
grant execute on function public.create_portal_poll(uuid, text, text, text) to authenticated;
grant execute on function public.update_portal_info(uuid, text, text) to authenticated;
grant execute on function public.set_portal_member_role(uuid, uuid, text) to authenticated;
grant execute on function public.is_portal_manager(uuid) to authenticated;
grant execute on function public.can_delete_portal_member(uuid, uuid) to authenticated;

grant select on public.profiles, public.portals, public.portal_members, public.portal_rules,
  public.posts, public.post_reactions, public.post_favorites, public.comments,
  public.comment_reactions, public.post_polls, public.post_poll_options, public.post_poll_votes,
  public.portal_events, public.portal_event_participations, public.portal_polls,
  public.portal_poll_options, public.portal_poll_votes, public.portal_xp_events
to authenticated;
grant delete on public.portal_members to authenticated;
grant insert, update, delete on public.profiles,
  public.portal_rules, public.posts, public.post_favorites, public.comments,
  public.portal_events
to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-media', 'post-media', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

create policy "Signed-in users can read post media" on storage.objects for select to authenticated using (bucket_id = 'post-media');
create policy "Users upload their own post media" on storage.objects for insert to authenticated with check (
  bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "Users update their own post media" on storage.objects for update to authenticated using (
  bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text
) with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete their own post media" on storage.objects for delete to authenticated using (
  bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text
);

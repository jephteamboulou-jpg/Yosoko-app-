begin;
select plan(5);

insert into auth.users (id, email) values
  ('31000000-0000-0000-0000-000000000001', 'post-creator@security-test.invalid'),
  ('31000000-0000-0000-0000-000000000002', 'post-moderator@security-test.invalid'),
  ('31000000-0000-0000-0000-000000000003', 'post-author@security-test.invalid'),
  ('31000000-0000-0000-0000-000000000004', 'other-author@security-test.invalid'),
  ('31000000-0000-0000-0000-000000000005', 'post-outsider@security-test.invalid');

insert into public.portals (id, creator_id, name, work_title, format, description)
values
  ('32000000-0000-0000-0000-000000000001',
   '31000000-0000-0000-0000-000000000001',
   'Source portal', 'YŌKOSO', 'Anime', 'RLS test'),
  ('32000000-0000-0000-0000-000000000002',
   '31000000-0000-0000-0000-000000000004',
   'Target portal', 'YŌKOSO', 'Anime', 'RLS test');

insert into public.portal_members (portal_id, user_id, role) values
  ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000001', 'creator'),
  ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000002', 'moderator'),
  ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000003', 'member'),
  ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000004', 'member'),
  ('32000000-0000-0000-0000-000000000002', '31000000-0000-0000-0000-000000000004', 'creator');

insert into public.posts (id, author_id, portal_id, kind, format, content)
values
  ('33000000-0000-0000-0000-000000000001',
   '31000000-0000-0000-0000-000000000003',
   '32000000-0000-0000-0000-000000000001',
   'Publication', 'Anime', 'Original author post'),
  ('33000000-0000-0000-0000-000000000002',
   '31000000-0000-0000-0000-000000000004',
   '32000000-0000-0000-0000-000000000001',
   'Publication', 'Anime', 'Other member post'),
  ('33000000-0000-0000-0000-000000000003',
   '31000000-0000-0000-0000-000000000001',
   '32000000-0000-0000-0000-000000000001',
   'Publication', 'Anime', 'Creator own post'),
  ('33000000-0000-0000-0000-000000000004',
   '31000000-0000-0000-0000-000000000002',
   '32000000-0000-0000-0000-000000000001',
   'Publication', 'Anime', 'Moderator own post');

insert into public.portal_events (id, portal_id, title, date_label, description, created_by)
values (
  '34000000-0000-0000-0000-000000000001',
  '32000000-0000-0000-0000-000000000001',
  'Original event', 'Today', 'RLS manager regression test',
  '31000000-0000-0000-0000-000000000001'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '31000000-0000-0000-0000-000000000003', true);

do $$
begin
  update public.posts
  set content = 'Member update'
  where id = '33000000-0000-0000-0000-000000000001';
  if not found or (select content from public.posts where id = '33000000-0000-0000-0000-000000000001') <> 'Member update' then
    raise exception 'A portal member could not update their own post';
  end if;
end;
$$;
select pass('A member can update their own post in its portal');

do $$
declare
  denied boolean := false;
begin
  begin
    update public.posts
    set portal_id = '32000000-0000-0000-0000-000000000002'
    where id = '33000000-0000-0000-0000-000000000001';
  exception when insufficient_privilege then
    denied := true;
  end;
  if not denied then
    raise exception 'A non-member moved a post into another portal with direct UPDATE';
  end if;
  if (select portal_id from public.posts where id = '33000000-0000-0000-0000-000000000001')
     <> '32000000-0000-0000-0000-000000000001'::uuid then
    raise exception 'The rejected portal move changed the post';
  end if;
end;
$$;
select pass('A non-member cannot move their post into another portal');

select set_config('request.jwt.claim.sub', '31000000-0000-0000-0000-000000000005', true);
do $$
begin
  update public.posts
  set content = 'Unauthorized edit'
  where id = '33000000-0000-0000-0000-000000000001';
  if found then
    raise exception 'A user updated another member’s post';
  end if;
  if (select content from public.posts where id = '33000000-0000-0000-0000-000000000001')
     <> 'Member update' then
    raise exception 'An unauthorized edit changed another member’s post';
  end if;
end;
$$;
select pass('A user cannot modify another member’s post');

select set_config('request.jwt.claim.sub', '31000000-0000-0000-0000-000000000001', true);
update public.posts
set content = 'Creator own post updated'
where id = '33000000-0000-0000-0000-000000000003';
update public.portal_events
set title = 'Creator update'
where id = '34000000-0000-0000-0000-000000000001';
select set_config('request.jwt.claim.sub', '31000000-0000-0000-0000-000000000002', true);
update public.posts
set content = 'Moderator own post updated'
where id = '33000000-0000-0000-0000-000000000004';
update public.portal_events
set title = 'Moderator update'
where id = '34000000-0000-0000-0000-000000000001';
do $$
begin
  if (select title from public.portal_events where id = '34000000-0000-0000-0000-000000000001')
     <> 'Moderator update'
     or (select content from public.posts where id = '33000000-0000-0000-0000-000000000003')
        <> 'Creator own post updated'
     or (select content from public.posts where id = '33000000-0000-0000-0000-000000000004')
        <> 'Moderator own post updated' then
    raise exception 'Existing portal moderator update rights were changed';
  end if;
end;
$$;
select pass('Portal creator and moderator retain their existing post and event permissions');

do $$
declare
  update_policy_count integer;
  update_check text;
begin
  select count(*), max(with_check)
  into update_policy_count, update_check
  from pg_policies
  where schemaname = 'public'
    and tablename = 'posts'
    and cmd = 'UPDATE'
    and roles @> array['authenticated']::name[];

  if update_policy_count <> 1
     or update_check not like '%portal_members%'
     or update_check not like '%auth.uid()%'
     or not has_table_privilege('authenticated', 'public.posts', 'UPDATE') then
    raise exception 'Direct UPDATE is not constrained by the expected post membership policy';
  end if;
end;
$$;
select pass('Direct UPDATE remains subject to author and target-portal membership checks');

reset role;
select * from finish();
rollback;

begin;
select plan(5);

insert into auth.users (id, email) values
  ('51000000-0000-0000-0000-000000000001', 'collections-a@security-test.invalid'),
  ('51000000-0000-0000-0000-000000000002', 'collections-b@security-test.invalid');

insert into public.catalog_works (
  id, title, format, unit_name, total_units
) values (
  '52000000-0000-0000-0000-000000000001', 'RLS test work', 'Manga', 'ch.', 12
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '51000000-0000-0000-0000-000000000001', true);

insert into public.user_work_progress (user_id, work_id, current_units, in_watchlist)
values (
  '51000000-0000-0000-0000-000000000001',
  '52000000-0000-0000-0000-000000000001',
  3,
  true
);

insert into public.post_drafts (user_id, kind, format, content)
values (
  '51000000-0000-0000-0000-000000000001',
  'Publication',
  'Manga',
  'Private draft test'
);

select is(
  (select count(*)::integer from public.catalog_works),
  1,
  'Authenticated users can read the catalogue'
);
select is(
  (select count(*)::integer from public.user_work_progress),
  1,
  'Users can read their own library progress'
);
select is(
  (select count(*)::integer from public.post_drafts),
  1,
  'Users can read their own drafts'
);

select set_config('request.jwt.claim.sub', '51000000-0000-0000-0000-000000000002', true);
select is(
  (select count(*)::integer from public.user_work_progress),
  0,
  'Users cannot read another account’s library progress'
);

do $$
begin
  begin
    insert into public.post_drafts (user_id, kind, format, content)
    values (
      '51000000-0000-0000-0000-000000000001',
      'Publication',
      'Manga',
      'Spoofed draft'
    );
    raise exception 'A user inserted a draft for another account';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;
select pass('Users cannot create drafts for another account');

reset role;
select * from finish();
rollback;

begin;

insert into auth.users (id, email) values
  ('10000000-0000-0000-0000-000000000001', 'creator@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000002', 'admin@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000003', 'moderator@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000004', 'other-moderator@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000005', 'member@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000006', 'other-member@security-test.invalid');

insert into public.portals (
  id, owner_id, name, work_title, format, description
) values (
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  'Security test', 'YŌKOSO', 'Anime', 'Portal permission regression tests'
);

insert into public.posts (
  id, author_id, portal_id, kind, format, content
) values (
  '30000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000001',
  'Publication', 'Anime', 'Reaction XP regression test'
);

insert into public.portal_members (portal_id, user_id, role) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Créateur'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Administrateur'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'Modérateur'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004', 'Modérateur'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'Membre'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000006', 'Membre');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000005', true);

do $$
begin
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000005',
      'Administrateur'
    );
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'A member was able to assign themselves administrator';
end;
$$;

do $$
declare
  xp_before integer;
  xp_after integer;
begin
  select xp into xp_before from public.portals
  where id = '20000000-0000-0000-0000-000000000001';

  perform public.toggle_post_reaction(
    '30000000-0000-0000-0000-000000000001', 'like', 'ignored'
  );
  perform public.toggle_post_reaction(
    '30000000-0000-0000-0000-000000000001', 'r-sugoi', 'ignored'
  );
  perform public.toggle_post_reaction(
    '30000000-0000-0000-0000-000000000001', 'like', 'ignored'
  );
  perform public.toggle_post_reaction(
    '30000000-0000-0000-0000-000000000001', 'r-hype', 'ignored'
  );

  select xp into xp_after from public.portals
  where id = '20000000-0000-0000-0000-000000000001';
  if xp_after <> xp_before + 10 then
    raise exception 'Alternating post reactions awarded XP more than once';
  end if;
end;
$$;

do $$
begin
  begin
    update public.portals set xp = xp + 1
    where id = '20000000-0000-0000-0000-000000000001';
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'A member was able to update portal XP directly';
end;
$$;

do $$
begin
  begin
    perform public.award_portal_xp(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000005',
      'test:direct-xp',
      100
    );
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'A member was able to call the XP award function directly';
end;
$$;

do $$
begin
  begin
    perform public.create_portal_event(
      '20000000-0000-0000-0000-000000000001', 'Unauthorized', 'Today', ''
    );
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'A member was able to create a portal event';
end;
$$;

do $$
begin
  begin
    perform public.create_portal_poll(
      '20000000-0000-0000-0000-000000000001', 'Unauthorized', 'A', 'B'
    );
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'A member was able to create a portal poll';
end;
$$;

do $$
begin
  begin
    perform public.update_portal_info(
      '20000000-0000-0000-0000-000000000001', 'Unauthorized', 'Unauthorized'
    );
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'A member was able to update portal information';
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);

do $$
begin
  if not public.is_portal_manager('20000000-0000-0000-0000-000000000001') then
    raise exception 'A moderator was not recognized as a portal manager';
  end if;

  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'Administrateur'
    );
  exception when insufficient_privilege then
    null;
  end;
  if (select role from public.portal_members
      where portal_id = '20000000-0000-0000-0000-000000000001'
        and user_id = '10000000-0000-0000-0000-000000000006') <> 'Membre' then
    raise exception 'A moderator was able to promote a member to administrator';
  end if;

  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'Modérateur'
    );
  exception when others then
    null;
  end;
  if (select role from public.portal_members
      where portal_id = '20000000-0000-0000-0000-000000000001'
        and user_id = '10000000-0000-0000-0000-000000000006') <> 'Membre' then
    raise exception 'A moderator was able to promote a member to moderator';
  end if;

  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000004',
      'Membre'
    );
  exception when insufficient_privilege then
    null;
  end;
  if (select role from public.portal_members
      where portal_id = '20000000-0000-0000-0000-000000000001'
        and user_id = '10000000-0000-0000-0000-000000000004') <> 'Modérateur' then
    raise exception 'A moderator was able to change another moderator role';
  end if;

  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000001',
      'Membre'
    );
  exception when insufficient_privilege then
    null;
  end;
  if (select role from public.portal_members
      where portal_id = '20000000-0000-0000-0000-000000000001'
        and user_id = '10000000-0000-0000-0000-000000000001') <> 'Créateur' then
    raise exception 'A moderator was able to change the creator role';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000004';
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000004'
      and role = 'Modérateur'
  ) then
    raise exception 'A moderator was able to remove another moderator';
  end if;

  perform public.create_portal_event(
    '20000000-0000-0000-0000-000000000001', 'Authorized', 'Today', ''
  );
  perform public.create_portal_poll(
    '20000000-0000-0000-0000-000000000001', 'Authorized', 'A', 'B'
  );
  perform public.update_portal_info(
    '20000000-0000-0000-0000-000000000001', 'Authorized', 'Authorized'
  );

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000005';
  if exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000005'
  ) then
    raise exception 'A moderator could not remove a regular member';
  end if;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);

do $$
begin
  perform public.set_portal_member_role(
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000006',
    'Administrateur'
  );
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);

do $$
begin
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'Administrateur'
    );
  exception when insufficient_privilege then
    return;
  end;
  raise exception 'An administrator was able to appoint another administrator';
end;
$$;

do $$
begin
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'Modérateur'
    );
  exception when insufficient_privilege then
    null;
  end;
  if (select role from public.portal_members
      where portal_id = '20000000-0000-0000-0000-000000000001'
        and user_id = '10000000-0000-0000-0000-000000000006') <> 'Administrateur' then
    raise exception 'An administrator was able to change a role while attempting to appoint a moderator';
  end if;
end;
$$;

do $$
begin
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000003',
      'Membre'
    );
  exception when insufficient_privilege then
    null;
  end;
  if (select role from public.portal_members
      where portal_id = '20000000-0000-0000-0000-000000000001'
        and user_id = '10000000-0000-0000-0000-000000000003') <> 'Modérateur' then
    raise exception 'An administrator was able to change a moderator';
  end if;
end;
$$;

do $$
begin
  begin
    delete from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000006';
  exception when insufficient_privilege then
    return;
  end;
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000006'
      and role = 'Administrateur'
  ) then
    raise exception 'An administrator was able to remove another administrator';
  end if;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);

do $$
begin
  perform public.set_portal_member_role(
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000006',
    'Membre'
  );
  if (select role from public.portal_members
      where portal_id = '20000000-0000-0000-0000-000000000001'
        and user_id = '10000000-0000-0000-0000-000000000006') <> 'Membre' then
    raise exception 'The creator could not remove administrator privileges';
  end if;

  perform public.set_portal_member_role(
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000006',
    'Administrateur'
  );
  if (select role from public.portal_members
      where portal_id = '20000000-0000-0000-0000-000000000001'
        and user_id = '10000000-0000-0000-0000-000000000006') <> 'Administrateur' then
    raise exception 'The creator could not appoint an administrator';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000002';
  if exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000002'
  ) then
    raise exception 'The creator could not remove an administrator';
  end if;
end;
$$;

rollback;

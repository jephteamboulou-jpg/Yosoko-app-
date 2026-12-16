begin;
select plan(5);

insert into auth.users (id, email) values
  ('10000000-0000-0000-0000-000000000001', 'creator@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000002', 'admin@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000003', 'moderator@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000004', 'other-moderator@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000005', 'member@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000006', 'other-member@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000007', 'leaving-member@security-test.invalid'),
  ('10000000-0000-0000-0000-000000000008', 'other-admin@security-test.invalid');

insert into public.portals (id, creator_id, name, work_title, format, description)
values (
  '20000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  'Security test', 'YŌKOSO', 'Anime', 'Portal permission regression tests'
);

insert into public.portal_members (portal_id, user_id, role) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'creator'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'admin'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'moderator'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004', 'moderator'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000005', 'member'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000006', 'member'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000007', 'member'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000008', 'admin');

do $$
begin
  if has_table_privilege('authenticated', 'public.portal_members', 'UPDATE') then
    raise exception 'Authenticated users retain direct UPDATE privilege on portal_members';
  end if;
  if has_function_privilege('anon', 'public.set_portal_member_role(uuid, uuid, text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.can_delete_portal_member(uuid, uuid)', 'EXECUTE') then
    raise exception 'Anonymous users can execute a privileged portal-members function';
  end if;
  if (select prosecdef from pg_proc where oid = 'public.is_portal_manager(uuid)'::regprocedure) then
    raise exception 'is_portal_manager should run as SECURITY INVOKER';
  end if;
  if not (select prosecdef from pg_proc where oid = 'public.can_delete_portal_member(uuid, uuid)'::regprocedure)
     or not (select prosecdef from pg_proc where oid = 'public.set_portal_member_role(uuid, uuid, text)'::regprocedure) then
    raise exception 'Required SECURITY DEFINER functions are not configured as expected';
  end if;
  if exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_members'
      and policyname in ('portal_members_role_manage', 'portal_members_leave_self')
  ) then
    raise exception 'A legacy portal_members policy remains active';
  end if;
  if exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'portal_members'
      and cmd = 'UPDATE'
  ) then
    raise exception 'An UPDATE policy remains on portal_members';
  end if;
end;
$$;
select pass('RLS policies and function privileges are hardened');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000005', true);

do $$
declare
  denied boolean;
begin
  if public.is_portal_manager('20000000-0000-0000-0000-000000000001') then
    raise exception 'A regular member was recognized as a portal manager';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000005',
      'admin'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'A member was able to promote themselves';
  end if;

  denied := false;
  begin
    update public.portal_members set role = 'admin'
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000005';
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'A member was able to update portal_members directly';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000002';
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000002'
      and role = 'admin'
  ) then
    raise exception 'A member was able to remove an administrator';
  end if;

  perform set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000007', true);
  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000007';
  if exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000007'
  ) then
    raise exception 'A member could not leave the portal themselves';
  end if;
end;
$$;
select pass('Members cannot promote themselves or remove privileged roles, but can leave');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);

do $$
declare
  denied boolean;
begin
  if not public.is_portal_manager('20000000-0000-0000-0000-000000000001') then
    raise exception 'A moderator was not recognized as a portal manager';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'admin'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'A moderator was able to promote a member to administrator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'moderator'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'A moderator was able to promote a member to moderator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000004',
      'member'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'A moderator was able to demote another moderator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000002',
      'member'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'A moderator was able to demote an administrator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000001',
      'member'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'A moderator was able to change the creator role';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000001';
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000001'
      and role = 'creator'
  ) then
    raise exception 'A moderator was able to remove the creator';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000004';
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000004'
      and role = 'moderator'
  ) then
    raise exception 'A moderator was able to remove another moderator';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000007';
  if exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000007'
  ) then
    raise exception 'A moderator could not remove a regular member';
  end if;
end;
$$;
select pass('Moderators cannot modify privileged roles or remove privileged members');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);

do $$
declare
  denied boolean;
begin
  if not public.is_portal_manager('20000000-0000-0000-0000-000000000001') then
    raise exception 'An administrator was not recognized as a portal manager';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'admin'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'An administrator was able to promote a member to administrator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'moderator'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'An administrator was able to promote a member to moderator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000003',
      'member'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'An administrator was able to demote a moderator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000002',
      'member'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'An administrator was able to demote themselves';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000008',
      'member'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'An administrator was able to demote another administrator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000001',
      'member'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'An administrator was able to change the creator role';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000003';
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000003'
      and role = 'moderator'
  ) then
    raise exception 'An administrator was able to remove a moderator';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000001';
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000001'
      and role = 'creator'
  ) then
    raise exception 'An administrator was able to remove the creator';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000008';
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000008'
      and role = 'admin'
  ) then
    raise exception 'An administrator was able to remove another administrator';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000006';
  if exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000006'
  ) then
    raise exception 'An administrator could not remove a regular member';
  end if;
end;
$$;
select pass('Administrators cannot modify privileged roles or remove privileged members');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);

do $$
declare
  denied boolean;
begin
  if not public.is_portal_manager('20000000-0000-0000-0000-000000000001') then
    raise exception 'The creator was not recognized as a portal manager';
  end if;

  perform public.set_portal_member_role(
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000002',
    'member'
  );
  if (select role from public.portal_members where portal_id = '20000000-0000-0000-0000-000000000001' and user_id = '10000000-0000-0000-0000-000000000002') <> 'member' then
    raise exception 'The creator could not demote an administrator';
  end if;

  perform public.set_portal_member_role(
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000003',
    'member'
  );
  if (select role from public.portal_members where portal_id = '20000000-0000-0000-0000-000000000001' and user_id = '10000000-0000-0000-0000-000000000003') <> 'member' then
    raise exception 'The creator could not demote a moderator';
  end if;

  perform public.set_portal_member_role(
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000005',
    'moderator'
  );
  if (select role from public.portal_members where portal_id = '20000000-0000-0000-0000-000000000001' and user_id = '10000000-0000-0000-0000-000000000005') <> 'moderator' then
    raise exception 'The creator could not promote a member to moderator';
  end if;

  perform public.set_portal_member_role(
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000005',
    'admin'
  );
  if (select role from public.portal_members where portal_id = '20000000-0000-0000-0000-000000000001' and user_id = '10000000-0000-0000-0000-000000000005') <> 'admin' then
    raise exception 'The creator could not promote a member to administrator';
  end if;

  denied := false;
  begin
    perform public.set_portal_member_role(
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000001',
      'member'
    );
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'The creator role could be changed through the role function';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id in (
      '10000000-0000-0000-0000-000000000002',
      '10000000-0000-0000-0000-000000000003',
      '10000000-0000-0000-0000-000000000008'
    );
  if exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id in (
        '10000000-0000-0000-0000-000000000002',
        '10000000-0000-0000-0000-000000000003',
        '10000000-0000-0000-0000-000000000008'
      )
  ) then
    raise exception 'The creator could not remove administrator or moderator memberships';
  end if;

  delete from public.portal_members
  where portal_id = '20000000-0000-0000-0000-000000000001'
    and user_id = '10000000-0000-0000-0000-000000000001';
  if not exists (
    select 1 from public.portal_members
    where portal_id = '20000000-0000-0000-0000-000000000001'
      and user_id = '10000000-0000-0000-0000-000000000001'
      and role = 'creator'
  ) then
    raise exception 'The creator was able to delete their own creator membership';
  end if;

  denied := false;
  begin
    perform public.toggle_portal_membership('20000000-0000-0000-0000-000000000001');
  exception when sqlstate '42501' then
    denied := true;
  end;
  if not denied then
    raise exception 'The creator was able to leave through toggle_portal_membership';
  end if;
end;
$$;
select pass('Creators can manage member roles but cannot change or remove their own role');

select * from finish();
rollback;

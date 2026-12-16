create or replace function public.is_portal_manager(p_portal_id uuid)
returns boolean
language sql
stable
security invoker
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

-- A definer is required here because this function is used by a DELETE policy
-- on portal_members and must inspect that same RLS-protected table.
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
      and auth.uid() is not null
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

-- A definer is required because authenticated users cannot update portal_members directly.
create or replace function public.set_portal_member_role(
  p_portal_id uuid,
  p_user_id uuid,
  p_role text
)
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
    on actor.portal_id = p.id
   and actor.user_id = auth.uid()
  where p.id = p_portal_id;
  if not found then
    raise exception 'Portal not found';
  end if;
  if auth.uid() <> portal_creator_id
     and coalesce(actor_role, '') not in ('admin', 'moderator') then
    raise exception 'Portal manager required' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id = portal_creator_id then
    raise exception 'The portal creator role cannot be changed' using errcode = '42501';
  end if;

  select role
  into target_role
  from public.portal_members
  where portal_id = p_portal_id
    and user_id = p_user_id
  for update;
  if not found then
    raise exception 'Portal member not found';
  end if;
  if target_role = 'creator' then
    raise exception 'The portal creator role cannot be changed' using errcode = '42501';
  end if;
  if p_user_id = auth.uid()
     and p_role in ('admin', 'moderator')
     and auth.uid() <> portal_creator_id then
    raise exception 'Users cannot assign themselves a privileged role' using errcode = '42501';
  end if;
  if auth.uid() <> portal_creator_id then
    if target_role <> 'member' or p_role <> 'member' then
      raise exception 'Only the portal creator can manage privileged roles' using errcode = '42501';
    end if;
  end if;

  update public.portal_members
  set role = p_role
  where portal_id = p_portal_id
    and user_id = p_user_id;
end;
$$;

drop policy if exists "Managers delete portal members" on public.portal_members;
drop policy if exists "portal_members_role_manage" on public.portal_members;
drop policy if exists "portal_members_leave_self" on public.portal_members;
create policy "Managers delete portal members"
on public.portal_members
for delete
to authenticated
using (public.can_delete_portal_member(portal_id, user_id));

revoke all on function public.is_portal_manager(uuid) from public, anon;
revoke all on function public.can_delete_portal_member(uuid, uuid) from public, anon;
revoke all on function public.set_portal_member_role(uuid, uuid, text) from public, anon;
grant execute on function public.is_portal_manager(uuid) to authenticated;
grant execute on function public.can_delete_portal_member(uuid, uuid) to authenticated;
grant execute on function public.set_portal_member_role(uuid, uuid, text) to authenticated;

revoke all on public.portal_members from public, anon, authenticated;
grant select, delete on public.portal_members to authenticated;

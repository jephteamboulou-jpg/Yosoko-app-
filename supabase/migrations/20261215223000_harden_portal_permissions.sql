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
        p.owner_id = auth.uid()
        or exists (
          select 1
          from public.portal_members m
          where m.portal_id = p.id
            and m.user_id = auth.uid()
            and m.role in ('Administrateur', 'Modérateur')
        )
      )
  );
$$;

create or replace function public.set_portal_member_role(p_portal_id uuid, p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  portal_owner_id uuid;
  actor_role text;
  target_role text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('Administrateur', 'Modérateur', 'Membre') then
    raise exception 'Invalid member role';
  end if;

  select p.owner_id, actor.role
  into portal_owner_id, actor_role
  from public.portals p
  left join public.portal_members actor
    on actor.portal_id = p.id and actor.user_id = auth.uid()
  where p.id = p_portal_id;
  if not found then
    raise exception 'Portal not found';
  end if;
  if auth.uid() <> portal_owner_id and coalesce(actor_role, '') not in ('Administrateur', 'Modérateur') then
    raise exception 'Portal manager required' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id = portal_owner_id then
    raise exception 'The portal creator role cannot be changed' using errcode = '42501';
  end if;

  select role into target_role
  from public.portal_members
  where portal_id = p_portal_id and user_id = p_user_id
  for update;
  if not found then
    raise exception 'Portal member not found';
  end if;
  if target_role = 'Créateur' then
    raise exception 'The portal creator role cannot be changed' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() and p_role in ('Administrateur', 'Modérateur') then
    raise exception 'Users cannot assign themselves a privileged role' using errcode = '42501';
  end if;
  if p_role = 'Administrateur' and auth.uid() <> portal_owner_id then
    raise exception 'Only the portal creator can appoint administrators' using errcode = '42501';
  end if;
  if p_role = 'Modérateur' and auth.uid() <> portal_owner_id then
    raise exception 'Only the portal creator can appoint moderators' using errcode = '42501';
  end if;
  if target_role in ('Administrateur', 'Modérateur') and auth.uid() <> portal_owner_id then
    raise exception 'Only the portal creator can change management roles' using errcode = '42501';
  end if;
  if actor_role = 'Modérateur' and (target_role <> 'Membre' or p_role <> 'Membre') then
    raise exception 'Moderators can only manage members' using errcode = '42501';
  end if;

  update public.portal_members
  set role = p_role
  where portal_id = p_portal_id and user_id = p_user_id;
end;
$$;

drop policy if exists "Managers delete portal members" on public.portal_members;
create policy "Managers delete portal members"
on public.portal_members
for delete
to authenticated
using (
  role <> 'Créateur'
  and not exists (
    select 1
    from public.portals p
    where p.id = portal_members.portal_id
      and p.owner_id = portal_members.user_id
  )
  and (
    user_id = auth.uid()
    or (
      public.is_portal_manager(portal_id)
      and (
        exists (
          select 1
          from public.portals p
          where p.id = portal_members.portal_id and p.owner_id = auth.uid()
        )
        or (
          role = 'Membre'
          and exists (
            select 1
            from public.portal_members actor
            where actor.portal_id = portal_members.portal_id
              and actor.user_id = auth.uid()
              and actor.role = 'Administrateur'
          )
        )
        or (
          role = 'Membre'
          and exists (
            select 1
            from public.portal_members actor
            where actor.portal_id = portal_members.portal_id
              and actor.user_id = auth.uid()
              and actor.role = 'Modérateur'
          )
        )
      )
    )
  )
);

revoke all on function public.is_portal_manager(uuid) from public, anon;
revoke all on function public.set_portal_member_role(uuid, uuid, text) from public, anon;
grant execute on function public.is_portal_manager(uuid) to authenticated;
grant execute on function public.set_portal_member_role(uuid, uuid, text) to authenticated;
grant delete on public.portal_members to authenticated;

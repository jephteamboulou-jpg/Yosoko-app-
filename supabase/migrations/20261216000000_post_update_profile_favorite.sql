alter table public.profiles
  add column if not exists favorite_work text not null default 'À découvrir';

drop policy if exists "Authors update own posts" on public.posts;
create policy "Authors update own posts"
on public.posts
for update
to authenticated
using (author_id = auth.uid())
with check (
  author_id = auth.uid()
  and (
    portal_id is null
    or exists (
      select 1
      from public.portal_members
      where portal_members.portal_id = posts.portal_id
        and portal_members.user_id = auth.uid()
    )
  )
);

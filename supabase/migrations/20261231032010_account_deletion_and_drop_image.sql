-- 1. Stop if any item still has an old in-database image that was never moved to Storage.
--    Fix by re-saving the item, or clear it:  update items set image = null where image_path is null;
do $$ begin
  if exists (select 1 from public.items where image is not null and image_path is null) then
    raise exception 'Some items still have an old image that is not in Storage. Move or clear them first.';
  end if;
end $$;

-- 2. save_item_v2 no longer touches the old column.
create or replace function public.save_item_v2(p_id uuid, p_list uuid, p_title text, p_caption text,
  p_image_path text, p_link text, p_limit int)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_owner boolean; v_id uuid;
begin
  if trim(coalesce(p_title, '')) = '' then raise exception 'Title is required'; end if;
  if p_link is not null and p_link !~* '^https?://' then raise exception 'Link must start with http:// or https://'; end if;
  -- only accept a path inside your own folder for this list
  if p_image_path is not null and p_image_path !~ ('^' || p_list || '/' || auth.uid() || '/[A-Za-z0-9-]+\.(webp|jpg)$') then
    raise exception 'Invalid image path';
  end if;
  v_owner := exists (select 1 from lists where id = p_list and owner_id = auth.uid());
  if not v_owner and not is_member(p_list) then raise exception 'No access to this list'; end if;
  if p_id is null then
    insert into items (list_id, added_by, title, caption, image_path, link, claim_limit)
    values (p_list, auth.uid(), trim(p_title), coalesce(p_caption, ''), p_image_path,
      case when v_owner then p_link end, case when v_owner then p_limit end)
    returning id into v_id;
  else
    update items set title = trim(p_title), caption = coalesce(p_caption, ''),
      image_path = p_image_path,
      link = case when v_owner then p_link end, claim_limit = case when v_owner then p_limit end, updated_at = now()
    where id = p_id and list_id = p_list and added_by = auth.uid()
    returning id into v_id;
    if v_id is null then raise exception 'Not your item'; end if;
  end if;
  return v_id;
end $$;

-- 3. Remove what used the old column, then the column itself.
drop function public.save_item(uuid, uuid, text, text, text, text, int);
alter table public.items drop column image;

-- 4. Account deletion now runs only from the delete-account Edge Function, so files can never be skipped.
drop function public.delete_account();
create function public.delete_user_data(p_user uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  delete from items i where i.added_by = p_user and not exists (select 1 from claims c where c.item_id = i.id and c.user_id <> p_user);
  delete from auth.users where id = p_user;
end $$;
revoke all on function public.delete_user_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_user_data(uuid) to service_role;
-- the function reads these tables with the service key
grant select on public.lists, public.members, public.items, public.claims to service_role;

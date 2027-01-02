-- 1. Friends can no longer claim items other friends added, so remove any such claims that exist.
delete from public.claims c using public.items i, public.lists l
where c.item_id = i.id and l.id = i.list_id and i.added_by is distinct from l.owner_id;

-- 2. claim_item: no limit, and only items the owner added can be claimed.
create or replace function public.claim_item(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare v items%rowtype;
begin
  select * into v from items where id = p_id;
  if not found or not is_member(v.list_id) then raise exception 'Item not found'; end if;
  if v.removed then raise exception 'This item was removed'; end if;
  if v.added_by is distinct from (select owner_id from lists where id = v.list_id) then
    raise exception 'Only items added by the owner can be claimed';
  end if;
  insert into claims (item_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
end $$;

-- 3. save_item_v2 loses its limit argument, so it is replaced rather than edited.
drop function public.save_item_v2(uuid, uuid, text, text, text, text, int);
create function public.save_item_v2(p_id uuid, p_list uuid, p_title text, p_caption text, p_image_path text, p_link text)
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
    insert into items (list_id, added_by, title, caption, image_path, link)
    values (p_list, auth.uid(), trim(p_title), coalesce(p_caption, ''), p_image_path, case when v_owner then p_link end)
    returning id into v_id;
  else
    update items set title = trim(p_title), caption = coalesce(p_caption, ''), image_path = p_image_path,
      link = case when v_owner then p_link end, updated_at = now()
    where id = p_id and list_id = p_list and added_by = auth.uid()
    returning id into v_id;
    if v_id is null then raise exception 'Not your item'; end if;
  end if;
  return v_id;
end $$;
revoke all on function public.save_item_v2(uuid, uuid, text, text, text, text) from public, anon;
grant execute on function public.save_item_v2(uuid, uuid, text, text, text, text) to authenticated;

-- 4. The column is no longer used.
alter table public.items drop column claim_limit;

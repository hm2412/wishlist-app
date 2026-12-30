-- Private bucket for item images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', false, 2097152, array['image/webp', 'image/jpeg']);

-- Where each item's file lives. The old `image` column stays for now.
alter table public.items add column image_path text;

-- Files are stored as list_id/uploader_id/filename

create policy "item images upload" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'item-images'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and (
    public.is_member(((storage.foldername(name))[1])::uuid)
    or exists (
      select 1 from public.lists l
      where l.id = ((storage.foldername(objects.name))[1])::uuid
        and l.owner_id = (select auth.uid())
    )
  )
);

-- Your own files, plus everything on lists you're a member of.
-- Owners are never members, so they can't read friends' files.
create policy "item images read" on storage.objects
for select to authenticated
using (
  bucket_id = 'item-images'
  and (
    (storage.foldername(name))[2] = (select auth.uid())::text
    or public.is_member(((storage.foldername(name))[1])::uuid)
  )
);

create policy "item images delete" on storage.objects
for delete to authenticated
using (
  bucket_id = 'item-images'
  and (storage.foldername(name))[2] = (select auth.uid())::text
);

-- Like save_item, but takes a file path and returns the item's id.
-- A new function, so the current app keeps working until you switch over.
create function public.save_item_v2(p_id uuid, p_list uuid, p_title text, p_caption text,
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
      image = null, image_path = p_image_path,
      link = case when v_owner then p_link end, claim_limit = case when v_owner then p_limit end, updated_at = now()
    where id = p_id and list_id = p_list and added_by = auth.uid()
    returning id into v_id;
    if v_id is null then raise exception 'Not your item'; end if;
  end if;
  return v_id;
end $$;

revoke all on function public.save_item_v2(uuid, uuid, text, text, text, text, int) from public, anon;
grant execute on function public.save_item_v2(uuid, uuid, text, text, text, text, int) to authenticated;
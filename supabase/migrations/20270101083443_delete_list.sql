-- Deleting a list removes its members, items, claims and comments through the existing cascades.
-- Only the delete-list Edge Function calls this, so the image files are always removed too.
create function public.delete_list_data(p_list uuid, p_user uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  delete from lists where id = p_list and owner_id = p_user;
  if not found then raise exception 'Not your list'; end if;
end $$;
revoke all on function public.delete_list_data(uuid, uuid) from public, anon, authenticated;
grant execute on function public.delete_list_data(uuid, uuid) to service_role;

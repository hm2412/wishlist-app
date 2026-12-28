-- Wishlist database. Run once: Supabase dashboard > SQL Editor > New query > paste > Run.
-- All writes go through the functions below. Tables have read-only policies.

create table profiles (id uuid primary key references auth.users on delete cascade, name text not null default 'Friend');
create table lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  caption text not null default '' check (char_length(caption) <= 280),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now());
create table members (
  list_id uuid references lists on delete cascade, user_id uuid references profiles on delete cascade,
  name text not null, primary key (list_id, user_id));
create table items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references lists on delete cascade,
  added_by uuid references profiles on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  caption text not null default '' check (char_length(caption) <= 1000),
  image text, link text,
  claim_limit int check (claim_limit is null or claim_limit >= 1),
  removed boolean not null default false,
  updated_at timestamptz not null default now());
create table claims (
  item_id uuid references items on delete cascade, user_id uuid references profiles on delete cascade,
  created_at timestamptz not null default now(), primary key (item_id, user_id));
create table comments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  text text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now());

create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into profiles (id) values (new.id); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function is_member(p_list uuid) returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from members where list_id = p_list and user_id = auth.uid()) $$;
create function item_visible(p_item uuid) returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from items i join members m on m.list_id = i.list_id where i.id = p_item and m.user_id = auth.uid()) $$;

-- Who can read what. The list owner is never a member, so they never see friend activity.
alter table profiles enable row level security; alter table lists enable row level security;
alter table members enable row level security; alter table items enable row level security;
alter table claims enable row level security; alter table comments enable row level security;
create policy read_profiles on profiles for select to authenticated using (true);
create policy read_lists on lists for select to authenticated using (owner_id = auth.uid() or is_member(id));
create policy read_members on members for select to authenticated using (is_member(list_id));
create policy read_items on items for select to authenticated using (added_by = auth.uid() or is_member(list_id));
create policy read_claims on claims for select to authenticated using (item_visible(item_id));
create policy read_comments on comments for select to authenticated using (item_visible(item_id));

create function list_by_token(p_token text) returns table (id uuid, owner_id uuid, title text, caption text, token text)
language sql security definer stable set search_path = public as $$
  select l.id, l.owner_id, l.title, l.caption, l.token from lists l where l.token = p_token $$;

create function save_list(p_id uuid, p_title text, p_caption text) returns void language plpgsql security definer set search_path = public as $$
begin
  if trim(coalesce(p_title, '')) = '' then raise exception 'Title is required'; end if;
  insert into lists (id, owner_id, title, caption) values (p_id, auth.uid(), trim(p_title), coalesce(p_caption, ''))
  on conflict (id) do update set title = excluded.title, caption = excluded.caption where lists.owner_id = auth.uid();
  if not found then raise exception 'Not your list'; end if;
end $$;

create function replace_token(p_list uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update lists set token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') where id = p_list and owner_id = auth.uid();
  if not found then raise exception 'Not your list'; end if;
end $$;

create function join_list(p_token text, p_name text) returns void language plpgsql security definer set search_path = public as $$
declare v_list uuid; v_owner uuid; base text := trim(coalesce(p_name, '')); candidate text; n int := 1;
begin
  if base = '' then raise exception 'Name is required'; end if;
  select id, owner_id into v_list, v_owner from lists where token = p_token;
  if v_list is null then raise exception 'This link no longer works'; end if;
  if v_owner = auth.uid() then raise exception 'You own this list'; end if;
  base := left(base, 30); candidate := base;
  while exists (select 1 from members where list_id = v_list and name = candidate and user_id <> auth.uid()) loop
    n := n + 1; candidate := base || ' (' || n || ')';
  end loop;
  insert into members (list_id, user_id, name) values (v_list, auth.uid(), candidate)
  on conflict (list_id, user_id) do update set name = excluded.name;
end $$;

create function save_item(p_id uuid, p_list uuid, p_title text, p_caption text, p_image text, p_link text, p_limit int)
returns void language plpgsql security definer set search_path = public as $$
declare v_owner boolean;
begin
  if trim(coalesce(p_title, '')) = '' then raise exception 'Title is required'; end if;
  if p_link is not null and p_link !~* '^https?://' then raise exception 'Link must start with http:// or https://'; end if;
  if length(coalesce(p_image, '')) > 800000 then raise exception 'Image is too large'; end if;
  v_owner := exists (select 1 from lists where id = p_list and owner_id = auth.uid());
  if not v_owner and not is_member(p_list) then raise exception 'No access to this list'; end if;
  if p_id is null then
    insert into items (list_id, added_by, title, caption, image, link, claim_limit)
    values (p_list, auth.uid(), trim(p_title), coalesce(p_caption, ''), p_image, case when v_owner then p_link end, case when v_owner then p_limit end);
  else
    update items set title = trim(p_title), caption = coalesce(p_caption, ''), image = p_image,
      link = case when v_owner then p_link end, claim_limit = case when v_owner then p_limit end, updated_at = now()
    where id = p_id and list_id = p_list and added_by = auth.uid();
    if not found then raise exception 'Not your item'; end if;
  end if;
end $$;

create function remove_item(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update items set removed = true, updated_at = now() where id = p_id and added_by = auth.uid();
  if not found then raise exception 'Not your item'; end if;
end $$;

create function claim_item(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare v items%rowtype;
begin
  select * into v from items where id = p_id for update; -- the lock stops two people taking the last place
  if not found or not is_member(v.list_id) then raise exception 'Item not found'; end if;
  if v.removed then raise exception 'This item was removed'; end if;
  if exists (select 1 from claims where item_id = p_id and user_id = auth.uid()) then return; end if;
  if v.claim_limit is not null and (select count(*) from claims where item_id = p_id) >= v.claim_limit then
    raise exception 'Already claimed'; end if;
  insert into claims (item_id, user_id) values (p_id, auth.uid());
end $$;

create function unclaim_item(p_id uuid) returns void language sql security definer set search_path = public as $$
  delete from claims where item_id = p_id and user_id = auth.uid() $$;

create function save_comment(p_id uuid, p_item uuid, p_text text) returns void language plpgsql security definer set search_path = public as $$
begin
  if trim(coalesce(p_text, '')) = '' then raise exception 'Comment is empty'; end if;
  if not item_visible(p_item) then raise exception 'Item not found'; end if;
  if p_id is null then insert into comments (item_id, user_id, text) values (p_item, auth.uid(), trim(p_text));
  else
    update comments set text = trim(p_text) where id = p_id and item_id = p_item and user_id = auth.uid();
    if not found then raise exception 'Not your comment'; end if;
  end if;
end $$;

create function remove_comment(p_id uuid) returns void language sql security definer set search_path = public as $$
  delete from comments where id = p_id and user_id = auth.uid() $$;

create function set_name(p_name text) returns void language plpgsql security definer set search_path = public as $$
begin
  if trim(coalesce(p_name, '')) = '' then raise exception 'Name is required'; end if;
  update profiles set name = left(trim(p_name), 30) where id = auth.uid();
end $$;

create function delete_account() returns void language plpgsql security definer set search_path = public as $$
begin
  delete from items i where i.added_by = auth.uid() and not exists (select 1 from claims c where c.item_id = i.id and c.user_id <> auth.uid());
  delete from auth.users where id = auth.uid();
end $$;

revoke all on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant select on profiles, lists, members, items, claims, comments to authenticated;
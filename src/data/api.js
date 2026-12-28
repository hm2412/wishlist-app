// Every write the app can make. Rules are enforced in the database (supabase/schema.sql).
// The first argument is the current user, kept so call sites read the same as before.
import { supabase } from './supabase.js';

async function call(fn, args) {
  const { error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
}

export const saveList = (_me, id, f) => call('save_list', { p_id: id, p_title: f.title, p_caption: f.caption ?? '' });
export const replaceToken = (_me, id) => call('replace_token', { p_list: id });
export const join = (_me, _listId, name) => call('join_list', { p_token: location.hash.split('/')[2], p_name: name });
export const saveItem = (_me, listId, itemId, f) => call('save_item', {
  p_id: itemId, p_list: listId, p_title: f.title, p_caption: f.caption ?? '',
  p_image: f.image || null, p_link: f.link || null, p_limit: f.limit ? 1 : null });
export const removeItem = (_me, id) => call('remove_item', { p_id: id });
export const claim = (_me, id) => call('claim_item', { p_id: id });
export const unclaim = (_me, id) => call('unclaim_item', { p_id: id });
export const saveComment = (_me, itemId, commentId, text) => call('save_comment', { p_id: commentId, p_item: itemId, p_text: text });
export const removeComment = (_me, id) => call('remove_comment', { p_id: id });
export const setName = (_me, name) => call('set_name', { p_name: name });

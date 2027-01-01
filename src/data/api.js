// Every write the app can make. Rules are enforced in the database (supabase/schema.sql).
// The first argument is the current user, kept so call sites read the same as before.
import { supabase } from './supabase.js';
import { uploadImage, removeImage } from './images.js';

async function call(fn, args) {
  const { error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
}

export const saveList = (_me, id, f) => call('save_list', { p_id: id, p_title: f.title, p_caption: f.caption ?? '' });
export const replaceToken = (_me, id) => call('replace_token', { p_list: id });
export const join = (_me, _listId, name) => call('join_list', { p_token: location.hash.split('/')[2], p_name: name });
// f.image is a File (new picture), null (remove it) or undefined (keep it). f.imagePath is the current file.
export async function saveItem(me, listId, itemId, f) {
  const oldPath = f.imagePath || null;
  let path = oldPath;
  if (f.image instanceof File) path = await uploadImage(f.image, listId, me);
  else if (f.image === null) path = null;
  const { error } = await supabase.rpc('save_item_v2', {
    p_id: itemId, p_list: listId, p_title: f.title, p_caption: f.caption ?? '',
    p_image_path: path, p_link: f.link || null, p_limit: f.limit ? 1 : null });
  if (error) {
    if (path && path !== oldPath) await removeImage(path); // the save failed, so drop the new upload
    throw new Error(error.message);
  }
  if (oldPath && oldPath !== path) await removeImage(oldPath); // saved, so the old file can go
}
export const removeItem = (_me, id) => call('remove_item', { p_id: id });
export const claim = (_me, id) => call('claim_item', { p_id: id });
export const unclaim = (_me, id) => call('unclaim_item', { p_id: id });
export const saveComment = (_me, itemId, commentId, text) => call('save_comment', { p_id: commentId, p_item: itemId, p_text: text });
export const removeComment = (_me, id) => call('remove_comment', { p_id: id });
export const setName = (_me, name) => call('set_name', { p_name: name });

// Removes the list, everything on it and its image files. Done by an Edge Function because files need the Storage API.
export async function deleteList(_me, id) {
  const { error } = await supabase.functions.invoke('delete-list', { body: { listId: id } });
  if (error) throw new Error('Could not delete the wishlist. Please try again.');
}

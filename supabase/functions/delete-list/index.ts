// Deletes one wishlist the caller owns: its rows (items, claims, comments, members) and every image file on it.
import { admin, cors, reply, rows, userIdFrom, listFiles, removeFiles } from '../_shared/admin.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  const uid = await userIdFrom(req);
  if (!uid) return reply({ error: 'Not signed in' }, 401);

  const body = await req.json().catch(() => ({}));
  const listId: string = body?.listId ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(listId)) return reply({ error: 'Missing list' }, 400);

  try {
    if (!rows(await admin.from('lists').select('id').eq('id', listId).eq('owner_id', uid)).length) {
      return reply({ error: 'Not your list' }, 403);
    }
    // Every file on the list goes, including the ones friends uploaded.
    const paths = await listFiles(listId);
    const { error } = await admin.rpc('delete_list_data', { p_list: listId, p_user: uid });
    if (error) throw new Error(error.message);
    const failed = await removeFiles(paths);
    return reply({ ok: true, filesDeleted: paths.length - failed, filesFailed: failed });
  } catch (e) {
    console.error(e);
    return reply({ error: 'Could not delete the wishlist' }, 500);
  }
});

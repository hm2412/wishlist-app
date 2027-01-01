// Deletes the signed-in user's account, their data and their image files.
// Storage files can only be removed through the Storage API, which is why this is not plain SQL.
import { admin, cors, reply, rows, userIdFrom, listFiles, removeFiles } from '../_shared/admin.ts';
import { filesToRemove, survivingPaths } from './plan.js';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  const uid = await userIdFrom(req);
  if (!uid) return reply({ error: 'Not signed in' }, 401);

  try {
    // 1. Work out which files to delete while the database rows still exist.
    const owned = rows(await admin.from('lists').select('id').eq('owner_id', uid));
    const joined = rows(await admin.from('members').select('list_id').eq('user_id', uid));
    const mine = rows(await admin.from('items').select('id, image_path').eq('added_by', uid));
    const byOthers = mine.length
      ? rows(await admin.from('claims').select('item_id').in('item_id', mine.map((i) => i.id)).neq('user_id', uid))
      : [];
    const ownedFiles = (await Promise.all(owned.map((l) => listFiles(l.id)))).flat();
    const otherFiles = (await Promise.all(joined.map((m) => listFiles(`${m.list_id}/${uid}`)))).flat();
    const paths = filesToRemove(ownedFiles, otherFiles, survivingPaths(mine, byOthers));

    // 2. Delete the account and its rows. If this fails, nothing has been removed yet.
    const { error: dbError } = await admin.rpc('delete_user_data', { p_user: uid });
    if (dbError) throw new Error(dbError.message);

    // 3. Delete the files. The account is already gone, so a failure here only leaves unreachable files behind.
    const failed = await removeFiles(paths);
    return reply({ ok: true, filesDeleted: paths.length - failed, filesFailed: failed });
  } catch (e) {
    console.error(e);
    return reply({ error: 'Could not delete the account' }, 500);
  }
});

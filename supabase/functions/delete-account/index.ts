// Deletes the signed-in user's account, their data and their image files.
// Storage files can only be removed through the Storage API, which is why this is not plain SQL.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { filesToRemove, survivingPaths } from './plan.js';

const BUCKET = 'item-images';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;
const admin = createClient(Deno.env.get('SUPABASE_URL')!, key, { auth: { persistSession: false } });

function rows<T>(r: { data: T[] | null; error: { message: string } | null }): T[] {
  if (r.error) throw new Error(r.error.message);
  return r.data ?? [];
}

// Storage lists one folder level at a time. Entries without an id are folders.
async function listFiles(folder: string): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await admin.storage.from(BUCKET).list(folder, { limit: 100, offset });
    if (error) throw new Error(error.message);
    for (const e of data) {
      const path = `${folder}/${e.name}`;
      if (e.id) out.push(path); else out.push(...await listFiles(path));
    }
    if (data.length < 100) return out;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);

  const token = req.headers.get('Authorization')?.replace(/^Bearer /i, '');
  const { data, error } = token ? await admin.auth.getUser(token) : { data: null, error: true };
  if (error || !data?.user) return reply({ error: 'Not signed in' }, 401);
  const uid = data.user.id;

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
    let failed = 0;
    for (let i = 0; i < paths.length; i += 100) {
      const batch = paths.slice(i, i + 100);
      const { error: rmError } = await admin.storage.from(BUCKET).remove(batch);
      if (rmError) { failed += batch.length; console.error('File delete failed', batch, rmError.message); }
    }
    return reply({ ok: true, filesDeleted: paths.length - failed, filesFailed: failed });
  } catch (e) {
    console.error(e);
    return reply({ error: 'Could not delete the account' }, 500);
  }
});

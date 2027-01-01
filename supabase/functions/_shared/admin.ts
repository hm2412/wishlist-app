// Shared by the Edge Functions that delete data: admin access, caller check and storage helpers.
import { createClient } from 'npm:@supabase/supabase-js@2';

export const BUCKET = 'item-images';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
export const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;
export const admin = createClient(Deno.env.get('SUPABASE_URL')!, key, { auth: { persistSession: false } });

export function rows<T>(r: { data: T[] | null; error: { message: string } | null }): T[] {
  if (r.error) throw new Error(r.error.message);
  return r.data ?? [];
}

// Who is calling? Returns the user's id, or null if the token is missing or invalid.
export async function userIdFrom(req: Request): Promise<string | null> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /i, '');
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data.user ? null : data.user.id;
}

// Storage lists one folder level at a time. Entries without an id are folders.
export async function listFiles(folder: string): Promise<string[]> {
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

// Returns how many files could not be deleted. Failures are logged, not thrown.
export async function removeFiles(paths: string[]): Promise<number> {
  let failed = 0;
  for (let i = 0; i < paths.length; i += 100) {
    const batch = paths.slice(i, i + 100);
    const { error } = await admin.storage.from(BUCKET).remove(batch);
    if (error) { failed += batch.length; console.error('File delete failed', batch, error.message); }
  }
  return failed;
}

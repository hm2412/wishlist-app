// Pure image rules. No browser or Supabase code, so they are easy to test.
export const MAX_EDGE = 1200;
export const MAX_BYTES = 2 * 1024 * 1024; // matches the bucket's file_size_limit

export function scaledSize(width, height, max = MAX_EDGE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export const extFor = (type) => (type === 'image/webp' ? 'webp' : 'jpg');

// Files live at list_id/uploader_id/filename. save_item_v2 and the storage policies depend on this shape.
export const buildPath = (listId, userId, id, type) => `${listId}/${userId}/${id}.${extFor(type)}`;

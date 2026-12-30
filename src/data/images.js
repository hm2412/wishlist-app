// Image storage: shrink and upload, signed links, and deleting old files.
import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { MAX_BYTES, scaledSize, buildPath } from './imageRules.js';

const BUCKET = 'item-images';
const TTL = 3600; // seconds a signed link works
const cache = new Map(); // path -> { url, expires }

const remember = (path, url) => cache.set(path, { url, expires: Date.now() + TTL * 1000 });
const peek = (path) => { const hit = cache.get(path); return hit && hit.expires > Date.now() ? hit.url : ''; };
const fresh = (path) => { const hit = cache.get(path); return !!hit && hit.expires > Date.now() + 60_000; };

// One request for many images. Reusing the same link keeps the browser from downloading an image again.
export async function prefetchUrls(paths) {
  const missing = paths.filter((p) => !fresh(p));
  if (!missing.length) return;
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(missing, TTL);
  (data || []).forEach((r) => { if (r.signedUrl) remember(r.path, r.signedUrl); });
}

async function signedUrl(path) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, TTL);
  if (error) throw error;
  remember(path, data.signedUrl);
  return data.signedUrl;
}

export function useImageUrl(path) {
  const [, bump] = useState(0);
  const url = path ? peek(path) : '';
  useEffect(() => {
    if (path && !peek(path)) signedUrl(path).then(() => bump((n) => n + 1)).catch(() => {});
  }, [path, url]);
  return url;
}

// Make the image smaller before uploading.
async function shrink(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); }
  catch { throw new Error('That image could not be read. Try a JPEG, PNG or WebP.'); }
  const { width, height } = scaledSize(bmp.width, bmp.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const toBlob = (type) => new Promise((r) => canvas.toBlob(r, type, 0.8));
  const webp = await toBlob('image/webp');
  // some browsers can't make WebP, so fall back to JPEG
  const blob = webp?.type === 'image/webp' ? webp : await toBlob('image/jpeg');
  if (blob.size > MAX_BYTES) throw new Error('Image is too large');
  return blob;
}

export async function uploadImage(file, listId, userId) {
  const blob = await shrink(file);
  const path = buildPath(listId, userId, crypto.randomUUID(), blob.type);
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type });
  if (error) throw error;
  return path;
}

export async function removeImage(path) {
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) console.warn('Could not delete image', path, error.message);
}

// Old items kept their image as a data URL in the database. This lets an edit move it into Storage.
export async function dataUrlToFile(dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], 'old-image', { type: blob.type });
}

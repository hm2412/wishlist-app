// Which files to delete with an account. Pure functions, so they can be tested without Supabase.

// Paths of the user's files that must stay because another person has claimed the item (the item survives the account).
export function survivingPaths(items, claimsByOthers) {
  const claimed = new Set(claimsByOthers.map((c) => c.item_id));
  return items.filter((i) => i.image_path && claimed.has(i.id)).map((i) => i.image_path);
}

// ownedFiles: everything under lists the user owns (the lists are deleted, so all of it goes).
// otherFiles: the user's own uploads on other people's lists. Those go too, except the ones to keep.
export function filesToRemove(ownedFiles, otherFiles, keep) {
  const kept = new Set(keep);
  return [...new Set([...ownedFiles, ...otherFiles.filter((p) => !kept.has(p))])];
}

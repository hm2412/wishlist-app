import { useState } from 'react';
import Form, { itemFields, friendFields } from './Form.jsx';
import { run } from '../data/store.js';
import { saveItem, removeItem } from '../data/api.js';

export default function OwnItemActions({ item, me }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return <Form fields={item.addedByFriend ? friendFields : itemFields} initial={item} submit="Save" onCancel={() => setEditing(false)}
      onSubmit={async ({ title, image, caption, link, limit }) => {
        const ok = await run(saveItem, me, item.listId, item.id, { title, image, caption, link, limit, imagePath: item.imagePath, legacyImage: item.image });
        if (ok) setEditing(false);
        return ok;
      }} />;
  }
  return <>
    <button onClick={() => setEditing(true)}>Edit</button>
    <button onClick={() => confirm('Delete this item?') && run(removeItem, me, item.id)}>Delete</button>
  </>;
}

import { useState } from 'react';
import Form, { listFields } from '../components/Form.jsx';
import ItemList from '../components/ItemList.jsx';
import OwnItemActions from '../components/OwnItemActions.jsx';
import SignIn from '../components/SignIn.jsx';
import { run } from '../data/store.js';
import { saveList, saveItem, replaceToken, deleteList } from '../data/api.js';
import { ownerItems, isAccount } from '../domain/rules.js';

export default function Editor({ db, me, list }) {
  const link = `${location.origin}${location.pathname}#/s/${list.token}`;
  const [deleting, setDeleting] = useState(false);
  const remove = async () => {
    const warning = `Delete "${list.title}"? This removes all its items, and everything friends added, claimed or commented. It can't be undone.`;
    if (!confirm(warning)) return;
    setDeleting(true);
    try { if (await run(deleteList, me, list.id)) location.hash = '#/'; }
    finally { setDeleting(false); }
  };
  return (
    <main>
      <ItemList heading={<div><p className="eyebrow">Your wishlist</p><h1>{list.title}</h1></div>} backLabel={list.title} items={ownerItems(db, list)}
        onAdd={(f) => run(saveItem, me, list.id, null, f)}
        actions={(item) => <OwnItemActions item={item} me={me} />} />
      <details className="extra"><summary>Edit wishlist</summary>
        <div className="panel">
          <Form fields={listFields} initial={list} submit="Save"
            onSubmit={({ title, caption }) => run(saveList, me, list.id, { title, caption })} />
          <div className="account"><button className="danger" disabled={deleting} onClick={remove}>Delete wishlist</button></div>
        </div>
      </details>
      {!isAccount(me) ? <div className="extra"><SignIn title="Create an account to share" hint="Sign in to share this wishlist with friends." /></div> : (
        <div className="share extra">
          <h2>Share</h2>
          <input readOnly aria-label="Share link" value={link} />
          <button onClick={() => navigator.clipboard.writeText(link)}>Copy</button>
          <button onClick={() => confirm('The old link will stop working.') && run(replaceToken, me, list.id)}>New link</button>
          <p>Opening this link while logged out can spoil the surprise.</p>
        </div>
      )}
      {deleting && <div className="backdrop"><div className="dialog" role="alertdialog" aria-label="Deleting your wishlist"><div className="spinner" /><h2>Deleting your wishlist…</h2><p>Please wait while we delete your wishlist.</p></div></div>}
    </main>
  );
}
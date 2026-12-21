import Form, { listFields } from '../components/Form.jsx';
import ItemList from '../components/ItemList.jsx';
import OwnItemActions from '../components/OwnItemActions.jsx';
import Activity from '../components/Activity.jsx';
import SignIn from '../components/SignIn.jsx';
import { run } from '../data/store.js';
import { saveList, saveItem, replaceToken } from '../domain/actions.js';
import { ownerItems, isAccount, isUnlocked, todayString } from '../domain/rules.js';

export default function Editor({ db, me, list }) {
  const today = todayString();
  const link = `${location.origin}${location.pathname}#/s/${list.token}`;
  return (
    <main>
      <ItemList heading={<h1>{list.title}</h1>} items={ownerItems(db, list, today)}
        onAdd={(f) => run(saveItem, me, list.id, null, f)}
        actions={(item) => <>
          {!item.addedByFriend && <OwnItemActions item={item} me={me} />}
          {isUnlocked(list, today) && <Activity item={item} me={me} />}
        </>} />
      <details style={{ marginTop: 48 }}><summary>Edit wishlist</summary>
        <div className="panel">
          <Form fields={listFields} initial={list} submit="Save"
            onSubmit={({ title, caption, unlockDate }) => run(saveList, me, list.id, { title, caption, unlockDate }, today)} />
        </div>
      </details>
      {!isAccount(me) ? <SignIn title="Create an account to share" /> : (
        <div className="box">
          <h2>Share</h2>
          <input readOnly aria-label="Share link" value={link} />
          <button onClick={() => navigator.clipboard.writeText(link)}>Copy</button>
          <button onClick={() => confirm('The old link will stop working.') && run(replaceToken, me, list.id)}>New link</button>
          <p>Opening this link while logged out can spoil the surprise.</p>
        </div>
      )}
    </main>
  );
}

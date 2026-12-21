import Form, { listFields } from '../components/Form.jsx';
import { run, deleteAccount } from '../data/store.js';
import { saveList } from '../domain/actions.js';
import { isAccount, todayString } from '../domain/rules.js';

export default function Home({ db, me }) {
  const mine = Object.values(db.lists).filter((l) => l.ownerId === me);
  const create = (fields) => {
    const id = crypto.randomUUID();
    const ok = run(saveList, me, id, fields, todayString());
    if (ok) location.hash = `/list/${id}`;
    return ok;
  };
  return (
    <main className="narrow">
      <h1>New wishlist</h1>
      <Form fields={listFields} submit="Create" onSubmit={create} />
      {mine.length > 0 && <>
        <h2 style={{ marginTop: 64 }}>My wishlists</h2>
        <ul className="lists">{mine.map((l) => <li key={l.id}><a href={`#/list/${l.id}`}>{l.title}</a></li>)}</ul>
      </>}
      {isAccount(me) && <button onClick={() => confirm('Delete your account and lists?') && deleteAccount()}>Delete account</button>}
    </main>
  );
}

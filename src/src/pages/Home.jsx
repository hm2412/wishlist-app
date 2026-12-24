import Form, { listFields } from '../components/Form.jsx';
import { run, deleteAccount } from '../data/store.js';
import { saveList } from '../domain/actions.js';
import { isAccount } from '../domain/rules.js';

export default function Home({ db, me }) {
  const mine = Object.values(db.lists).filter((l) => l.ownerId === me);
  const create = (fields) => {
    const id = crypto.randomUUID();
    const ok = run(saveList, me, id, fields);
    if (ok) location.hash = `/list/${id}`;
    return ok;
  };
  return (
    <main>
      <div className="panel big">
        <h2>New wishlist</h2>
        <Form fields={listFields} submit="Create" flat onSubmit={create} />
      </div>
      {mine.length > 0 && (
        <div className="panel big">
          <h2>My wishlists</h2>
          <ul className="lists">{mine.map((l) => <li key={l.id}><a href={`#/list/${l.id}`}>{l.title}</a></li>)}</ul>
        </div>
      )}
      {isAccount(me) && <button onClick={() => confirm('Delete your account and lists?') && deleteAccount()}>Delete account</button>}
    </main>
  );
}

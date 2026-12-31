import Form, { listFields } from '../components/Form.jsx';
import { run } from '../data/store.js';
import { saveList } from '../data/api.js';

export default function Home({ db, me }) {
  const mine = Object.values(db.lists).filter((l) => l.ownerId === me);
  const create = async (fields) => {
    const id = crypto.randomUUID();
    const ok = await run(saveList, me, id, fields);
    if (ok) location.hash = `/list/${id}`;
    return ok;
  };
  return (
    <main className="narrow home">
      <div className="panel">
        <div className="hero"><div><h1>Good gifts start with a wishlist.</h1><p>Collect your gift ideas in one place, then share your list with friends.</p></div><span aria-hidden="true">🎀</span></div>
        <div className="tinted"><h2>New wishlist</h2>
        <Form fields={listFields} submit="Create" onSubmit={create} />
        </div>
      </div>
      {mine.length > 0 && (
        <div className="panel">
          <h2>My wishlists</h2>
          <ul className="lists">{mine.map((l) => <li key={l.id}><a href={`#/list/${l.id}`}>{l.title}</a></li>)}</ul>
        </div>
      )}
    </main>
  );
}

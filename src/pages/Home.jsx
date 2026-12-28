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
    <main>
      <div className="panel big">
        <h2>New wishlist</h2>
        <Form fields={listFields} submit="Create" onSubmit={create} />
      </div>
      {mine.length > 0 && (
        <div className="panel big">
          <h2>My wishlists</h2>
          <ul className="lists">{mine.map((l) => <li key={l.id}><a href={`#/list/${l.id}`}>{l.title}</a></li>)}</ul>
        </div>
      )}
    </main>
  );
}

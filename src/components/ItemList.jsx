import { useState } from 'react';
import Form, { itemFields } from './Form.jsx';

const Thumb = ({ item }) => item.image
  ? <img className="thumb" src={item.image} alt="" />
  : <span className="thumb">Image</span>;

// Cards, an item panel and the in-line "Add item" panel. Used by owners and friends.
export default function ItemList({ heading, items, actions, onAdd }) {
  const [view, setView] = useState(localStorage.getItem('view') || 'grid');
  const [open, setOpen] = useState(null); // item id, 'new' or null
  const item = items.find((i) => i.id === open);
  const toggle = () => {
    const next = view === 'grid' ? 'list' : 'grid';
    localStorage.setItem('view', next);
    setView(next);
  };

  if (open === 'new') {
    return <>{heading}
      <div className="panel"><h2>Add item</h2>
        <Form fields={itemFields} submit="Add" onCancel={() => setOpen(null)}
          onSubmit={(f) => { const ok = onAdd(f); if (ok) setOpen(null); return ok; }} />
      </div>
    </>;
  }

  if (item) {
    return <>{heading}
      <div className="panel">
        <button onClick={() => setOpen(null)}>← Back</button>
        <h2>{item.title}</h2>
        {item.addedByFriend && <p><strong>Added by {item.addedByName}</strong></p>}
        {item.removed && <p><strong>Removed by owner</strong></p>}
        {item.image && <Thumb item={item} />}
        <p>{item.caption}</p>
        {item.link && <p><a href={item.link} target="_blank" rel="noreferrer">🔗 {item.link.split('/')[2]}</a></p>}
        <div>{actions(item)}</div>
      </div>
    </>;
  }

  return <>
    <div className="bar">{heading}
      <button className="toggle" onClick={toggle} title={`Switch to ${view === 'grid' ? 'list' : 'grid'} view`}>
        {view === 'grid' ? 'Grid view' : 'List view'}
      </button>
    </div>
    <ul className={`items ${view}`}>
      {items.map((i) => (
        <li key={i.id}>
          <button className="card" onClick={() => setOpen(i.id)}>
            <Thumb item={i} />
            <span>{i.title}</span>
            {i.addedByFriend && <small>Added by {i.addedByName}</small>}
            {i.removed && <small>Removed by owner</small>}
            {i.claims.length > 0 && <small>Buying: {i.claims.map((c) => c.name).join(', ')}</small>}
          </button>
        </li>
      ))}
      <li><button className="card add" aria-label="Add item" onClick={() => setOpen('new')}>+</button></li>
    </ul>
  </>;
}

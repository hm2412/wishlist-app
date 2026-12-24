import { useState } from 'react';
import Form, { itemFields } from './Form.jsx';
import ItemDetail from './ItemDetail.jsx';

// Cards, the item page and the in-line "Add item" panel. Used by owners and friends.
export default function ItemList({ heading, detailHeading = heading, items, actions, aside, onAdd }) {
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
    return <>{detailHeading}
      <ItemDetail item={item} onBack={() => setOpen(null)} aside={aside?.(item)}>{actions(item)}</ItemDetail>
    </>;
  }

  return <>
    <div className="bar">{heading}
      <button className="toggle" onClick={toggle} title={`Switch to ${view === 'grid' ? 'list' : 'grid'} view`}>
        {view === 'grid' ? 'List view' : 'Grid view'}
      </button>
    </div>
    <ul className={`items ${view}`}>
      {items.map((i) => (
        <li key={i.id}>
          <button className="card" onClick={() => setOpen(i.id)}>
            {i.image && <img className="thumb" src={i.image} alt="" />}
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

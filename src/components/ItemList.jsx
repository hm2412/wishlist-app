import { useState } from 'react';
import Form, { itemFields, friendFields } from './Form.jsx';
import ItemDetail from './ItemDetail.jsx';
import Avatar from './Avatar.jsx';
import ItemImage from './ItemImage.jsx';

// Cards, the item page and the in-line "Add item" panel. Used by owners and friends.
// With friendView, items added by friends sit in their own box with an "Add your own item" button.
export default function ItemList({ heading, detailHeading = heading, items, actions, aside, onAdd, friendView }) {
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
        <Form fields={friendView ? friendFields : itemFields} submit="Add" flat onCancel={() => setOpen(null)}
          onSubmit={async (f) => { const ok = await onAdd(f); if (ok) setOpen(null); return ok; }} />
      </div>
    </>;
  }

  if (item) {
    return <>{detailHeading}
      <ItemDetail item={item} onBack={() => setOpen(null)} aside={aside?.(item)}>{actions(item)}</ItemDetail>
    </>;
  }

  const card = (i) => (
    <li key={i.id}>
      <button className="card" onClick={() => setOpen(i.id)}>
        <ItemImage item={i} className="thumb" />
        <span>{i.title}</span>
        {i.addedByFriend && <small>Added by {i.addedByName}</small>}
        {i.removed && <small>Removed by owner</small>}
        {i.claims.length > 0 && (
          <span className="buying">
            {i.claims.map((c) => <span key={c.userId} className="buyer"><Avatar name={c.name} size={24} /><span className="badge">Buying</span></span>)}
          </span>
        )}
      </button>
    </li>
  );
  const cards = (list, extra) => <ul className={`items ${view}`}>{list.map(card)}{extra}</ul>;
  const own = items.filter((i) => !i.addedByFriend);
  const byFriends = items.filter((i) => i.addedByFriend);

  return <>
    <div className="bar">{heading}
      <button className="toggle" onClick={toggle} title={`Switch to ${view === 'grid' ? 'list' : 'grid'} view`}>
        {view === 'grid' ? 'List view' : 'Grid view'}
      </button>
    </div>
    {(own.length > 0 || !friendView) && cards(own, !friendView && (
      <li><button className="card add" aria-label="Add item" onClick={() => setOpen('new')}>+</button></li>
    ))}
    {friendView && (
      <section className="friends-box" aria-labelledby="friends-label">
        <h2 id="friends-label">Added by friends</h2>
        {byFriends.length > 0 && cards(byFriends)}
        <div className="tip-wrap">
          <button className="primary plain own" aria-describedby="own-tip" onClick={() => setOpen('new')}>Add your own item</button>
          <span id="own-tip" role="tooltip" className="tip">Add something you plan to give, so other friends know. They can’t claim it, and the wishlist owner won’t see it.</span>
        </div>
      </section>
    )}
  </>;
}

import { useState } from 'react';
import Form, { itemFields, friendFields } from './Form.jsx';
import ItemDetail from './ItemDetail.jsx';
import Avatar from './Avatar.jsx';
import ItemImage from './ItemImage.jsx';

// Cards, the item page and the in-line "Add item" panel. Used by owners and friends.
// With friendView, items added by friends sit in their own box with an "Add your own item" button.
export default function ItemList({ heading, detailHeading = heading, items, actions, aside, onAdd, friendView, backLabel }) {
  const [view, setView] = useState(localStorage.getItem('view') || 'grid');
  const [open, setOpen] = useState(null); // item id, 'new' or null
  const item = items.find((i) => i.id === open);
  const toggle = () => {
    const next = view === 'grid' ? 'list' : 'grid';
    localStorage.setItem('view', next);
    setView(next);
  };

  const back = <button className="back" onClick={() => setOpen(null)}>← {backLabel}</button>;
  if (open === 'new') {
    return <>{back}
      <Form fields={friendView ? friendFields : itemFields} submit="Add" side="Add item" onCancel={() => setOpen(null)}
        onSubmit={async (f) => { const ok = await onAdd(f); if (ok) setOpen(null); return ok; }} />
    </>;
  }

  if (item) {
    return <>{back}<div className="banner">{detailHeading}</div>
      <ItemDetail item={item} aside={aside?.(item)}>{actions(item)}</ItemDetail>
    </>;
  }

  const card = (i) => (
    <li key={i.id}>
      <button className="card" onClick={() => setOpen(i.id)}>
        <span className="thumb"><ItemImage item={i} /></span>
        <span className="name">{i.title}{i.link && <span aria-hidden="true">↗</span>}</span>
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
    <div className="banner">{heading}<div className="actions">
      <button className="toggle" onClick={toggle} title={`Switch to ${view === 'grid' ? 'list' : 'grid'} view`}>
        {view === 'grid' ? 'List view' : 'Grid view'}
      </button>
      {!friendView && <button className="solid" onClick={() => setOpen('new')}>＋ Add item</button>}
    </div></div>
    <div className="section"><h2>Wishlist items</h2><span className="chip">{items.length} {items.length === 1 ? 'item' : 'items'}</span></div>
    {(own.length > 0 || !friendView) && cards(own, !friendView && (
      <li><button className="card add" aria-label="Add item" onClick={() => setOpen('new')}><b>＋</b>Add an item<small>Save another gift idea.</small></button></li>
    ))}
    {friendView && (
      <section className="friends-box" aria-labelledby="friends-label">
        <h2 id="friends-label">Added by friends</h2>
        {byFriends.length > 0 && cards(byFriends)}
        <div className="tip-wrap">
          <button className="solid" aria-describedby="own-tip" onClick={() => setOpen('new')}>Add your own item</button>
          <span id="own-tip" role="tooltip" className="tip">Add something you plan to give, so other friends know. They can’t claim it, and the wishlist owner won’t see it.</span>
        </div>
      </section>
    )}
  </>;
}
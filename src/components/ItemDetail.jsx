import ItemImage from './ItemImage.jsx';

// One item in full: picture, text, buttons (children) and an optional side panel.
export default function ItemDetail({ item, onBack, aside, children }) {
  return (
    <div className="detail">
      <button className="back" onClick={onBack}>← Back</button>
      <div className="detail-body">
        <ItemImage item={item} className="detail-img" />
        <div className="detail-info">
          <h2 className="detail-title">{item.title}</h2>
          {item.addedByFriend && <p><strong>Added by {item.addedByName}</strong></p>}
          {item.removed && <p><strong>Removed by owner</strong></p>}
          {item.caption && <p className="caption">{item.caption}</p>}
          <div className="detail-actions">
            {item.link && <a className="pill" href={item.link} target="_blank" rel="noreferrer">🔗 <u>{item.link.split('/')[2]}</u></a>}
            {children}
          </div>
        </div>
        {aside}
      </div>
    </div>
  );
}

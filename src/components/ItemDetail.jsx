import ItemImage from './ItemImage.jsx';

// One item in full: picture, text, buttons (children) and an optional side panel.
export default function ItemDetail({ item, aside, children }) {
  return (
    <div className="detail">
      <div className="detail-body">
        <div className="item-card">
        <div className="detail-img"><ItemImage item={item} /></div>
        <div className="detail-info">
          <h2 className="detail-title">{item.title}</h2>
          {item.addedByFriend && <p><strong>Added by {item.addedByName}</strong></p>}
          {item.removed && <p><strong>Removed by owner</strong></p>}
          {item.caption && <p className="caption">{item.caption}</p>}
          <div className="detail-actions">
            {item.link && <a className="solid pill" href={item.link} target="_blank" rel="noreferrer">↗ {item.link.split('/')[2]}</a>}
            {children}
          </div>
        </div>
        </div>
        {aside}
      </div>
    </div>
  );
}
